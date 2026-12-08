"""MarketMate AI - Flask backend. Holds the Gemini key, verifies Supabase tokens, enforces AI quotas."""
import datetime
import functools
import os

from dotenv import load_dotenv
from flask import Flask, g, jsonify, request
from flask_cors import CORS

load_dotenv()

from supabase import Client, create_client  # noqa: E402

from services import gemini_service as ai  # noqa: E402
from services.gemini_service import AIServiceError  # noqa: E402

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
    raise RuntimeError("Supabase credentials missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = int(os.getenv("MAX_REQUEST_BYTES", 1_048_576))
CORS(app, origins=[o.strip() for o in os.getenv("FRONTEND_ORIGINS", "http://localhost:5173").split(",")],
     allow_headers=["Authorization", "Content-Type"])


@app.errorhandler(413)
def request_too_large(_error):
    return jsonify(error="Request body is too large.", code="request_too_large"), 413

PLATFORMS = ["Instagram", "Facebook", "WhatsApp", "LinkedIn"]
CONTENT_TYPES = ["Promotional captions", "Product descriptions", "Advertisement copy", "Festival promotions",
                 "Offers", "Product launch announcements", "Short promotional messages"]
TONES = ["Professional", "Friendly", "Creative", "Persuasive", "Casual", "Premium"]
LANGUAGES = ["English", "Hindi", "Kannada"]
OBJECTIVES = ["Increase sales", "Increase brand awareness", "Promote new products", "Attract new customers",
              "Retain existing customers"]

BUSINESS_KEYS = ["name", "category", "description", "location", "targetAudience", "language", "platforms"]
PRODUCT_KEYS = ["name", "category", "description", "price", "targetCustomer", "benefits"]
CAMPAIGN_KEYS = ["name", "objective", "platform", "budget", "audience", "strategy", "status"]
METRIC_KEYS = ["reach", "impressions", "engagement", "clicks", "conversions", "sales", "expenses", "source", "date"]


class BadRequest(Exception):
    pass


def clean(obj, keys, maxlen=1500):
    if not isinstance(obj, dict):
        raise BadRequest("Missing or invalid data.")
    out = {}
    for k in keys:
        v = obj.get(k)
        if isinstance(v, str):
            v = v[:maxlen]
        elif isinstance(v, list):
            v = [str(x)[:100] for x in v[:10]]
        out[k] = v
    return out


def need_str(body, key, allowed=None):
    v = body.get(key)
    if not isinstance(v, str) or not v.strip():
        raise BadRequest(f"'{key}' is required.")
    if allowed and v not in allowed:
        raise BadRequest(f"'{key}' must be one of: {', '.join(allowed)}.")
    return v.strip()[:1000]


def need_num(body, key, lo=0, hi=1e9, required=True):
    v = body.get(key)
    if v in (None, ""):
        if required:
            raise BadRequest(f"'{key}' is required.")
        return None
    try:
        v = float(v)
    except (TypeError, ValueError):
        raise BadRequest(f"'{key}' must be a number.")
    if not lo <= v <= hi:
        raise BadRequest(f"'{key}' must be between {lo} and {hi}.")
    return v


def need_list(body, key, limit):
    value = body.get(key, [])
    if value is None:
        return []
    if not isinstance(value, list):
        raise BadRequest(f"'{key}' must be a list.")
    return value[:limit]


def require_auth(fn):
    @functools.wraps(fn)
    def wrapper(*a, **kw):
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return jsonify(error="Please sign in again.", code="unauthenticated"), 401
        try:
            user_response = supabase.auth.get_user(header[7:])
            g.uid = user_response.user.id
        except Exception:
            return jsonify(error="Your session has expired. Please sign in again.", code="unauthenticated"), 401
        return fn(*a, **kw)
    return wrapper


def _month():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m")


def _limit(uid):
    profile = supabase.table("profiles").select("plan").eq("id", uid).limit(1).execute().data
    plan = profile[0]["plan"] if profile else "free"
    lim = int(os.getenv("PRO_MONTHLY_LIMIT", 500)) if plan == "pro" else int(os.getenv("FREE_MONTHLY_LIMIT", 30))
    return plan, lim


def _used(uid):
    rows = (supabase.table("ai_usage").select("count").eq("owner_id", uid)
            .eq("month", _month()).limit(1).execute().data)
    return int(rows[0]["count"]) if rows else 0


def _increment_usage(uid, limit, month):
    result = supabase.rpc("increment_ai_usage", {
        "p_owner_id": uid, "p_month": month, "p_limit": limit,
    }).execute()
    return result.data is True


def _reserve_ai_rate_limit(uid):
    limit = max(1, int(os.getenv("AI_REQUESTS_PER_MINUTE", 10)))
    result = supabase.rpc("reserve_ai_rate_limit", {
        "p_owner_id": uid, "p_limit": limit,
    }).execute()
    return result.data is True


def _release_usage(uid, month):
    result = supabase.rpc("release_ai_usage", {
        "p_owner_id": uid, "p_month": month,
    }).execute()
    if result.data is not True:
        raise RuntimeError("Could not release the reserved AI generation quota.")


def ai_route(path, handler):
    @app.route(path, methods=["POST"], endpoint=path)
    @require_auth
    def view():
        if not _reserve_ai_rate_limit(g.uid):
            return jsonify(error="Too many AI requests. Please wait a minute and try again.",
                           code="rate_limited", retryable=True), 429
        body = request.get_json(silent=True) or {}
        plan, lim = _limit(g.uid)
        month = _month()
        if not _increment_usage(g.uid, lim, month):
            return jsonify(error=f"You've used all {lim} AI generations for this month on the {plan.title()} plan.",
                           code="quota_exceeded"), 429
        try:
            result = handler(body)
        except BadRequest as e:
            _release_usage(g.uid, month)
            return jsonify(error=str(e), code="invalid_input"), 400
        except AIServiceError as e:
            _release_usage(g.uid, month)
            return jsonify(error=e.message, code="ai_error", retryable=e.retryable), e.status
        except Exception:
            _release_usage(g.uid, month)
            raise
        return jsonify(result)
    return view


# ---------- handlers ----------

def h_content(b):
    return ai.generate_content(clean(b.get("business"), BUSINESS_KEYS), clean(b.get("product"), PRODUCT_KEYS),
                               need_str(b, "platform", PLATFORMS), need_str(b, "content_type", CONTENT_TYPES),
                               need_str(b, "tone", TONES), need_str(b, "language", LANGUAGES),
                               str(b.get("instructions", ""))[:800])


def h_campaign(b):
    return ai.generate_campaign(clean(b.get("business"), BUSINESS_KEYS), clean(b.get("product"), PRODUCT_KEYS),
                                need_str(b, "objective", OBJECTIVES), str(b.get("audience", ""))[:500],
                                need_str(b, "platform", PLATFORMS), need_num(b, "budget"),
                                int(need_num(b, "duration_days", 1, 365)), need_str(b, "location"))


def h_segments(b):
    products = [clean(p, PRODUCT_KEYS, 300) for p in need_list(b, "products", 20)]
    return ai.generate_customer_segments(clean(b.get("business"), BUSINESS_KEYS), products,
                                         str(b.get("customer_notes", ""))[:1500])


def h_offers(b):
    return ai.generate_offers(clean(b.get("business"), BUSINESS_KEYS), clean(b.get("product"), PRODUCT_KEYS),
                              need_str(b, "objective", OBJECTIVES), need_num(b, "budget", required=False),
                              need_num(b, "margin_percent", 0, 100, required=False))


def h_analyze(b):
    rows = [clean(r, METRIC_KEYS, 50) for r in need_list(b, "metrics", 366)]
    if not rows:
        raise BadRequest("Add some campaign metrics before running an analysis.")
    return ai.analyze_campaign(clean(b.get("business"), BUSINESS_KEYS), clean(b.get("campaign"), CAMPAIGN_KEYS), rows)


def h_improve(b):
    camp = clean(b["campaign"], CAMPAIGN_KEYS) if b.get("campaign") else None
    analysis = b.get("analysis")
    if analysis is not None and not isinstance(analysis, dict):
        raise BadRequest("'analysis' must be an object.")
    campaigns_summary = b.get("campaigns_summary")
    if campaigns_summary is not None and not isinstance(campaigns_summary, list):
        raise BadRequest("'campaigns_summary' must be a list.")
    products = [clean(p, PRODUCT_KEYS, 200) for p in need_list(b, "products", 15)]
    return ai.generate_improvements(clean(b.get("business"), BUSINESS_KEYS), camp, analysis,
                                    campaigns_summary[:10] if campaigns_summary else None, products)


ai_route("/api/ai/content", h_content)
ai_route("/api/ai/campaign", h_campaign)
ai_route("/api/ai/segments", h_segments)
ai_route("/api/ai/offers", h_offers)
ai_route("/api/ai/analyze-campaign", h_analyze)
ai_route("/api/ai/improvements", h_improve)


@app.get("/api/health")
def health():
    return jsonify(status="ok", model=os.getenv("GEMINI_MODEL", "gemini-2.5-flash"),
                   gemini_configured=bool(os.getenv("GEMINI_API_KEY")))


@app.get("/api/usage")
@require_auth
def usage():
    plan, lim = _limit(g.uid)
    return jsonify(plan=plan, used=_used(g.uid), limit=lim, month=_month())


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5000)), debug=os.getenv("FLASK_DEBUG") == "1")
