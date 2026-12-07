"""Reusable Gemini services for MarketMate AI.

Every public function builds a prompt from real business data, asks Gemini for
strict JSON, validates / normalises the response and retries on malformed
output or transient API failures. Nothing here is hardcoded or mocked.
"""
import json
import os
import re
import time

from google import genai
from google.genai import errors, types


class AIServiceError(Exception):
    def __init__(self, message, status=502, retryable=True):
        super().__init__(message)
        self.message = message
        self.status = status
        self.retryable = retryable


SYSTEM = (
    "You are MarketMate AI, an experienced marketing strategist for small businesses in India "
    "(local shops, cafes, restaurants, clothing stores, salons, home businesses). "
    "Be specific to the business and product given. Avoid generic filler and motivational language. "
    "Never invent customer data, statistics, testimonials or results. Never claim anything has been "
    "published or posted. Keep suggestions affordable and realistic for a small budget. "
    "Respond with a single valid JSON object only - no markdown, no commentary."
)

_client = None


def _model():
    return os.getenv("GEMINI_MODEL", "gemini-2.5-flash")


def _get_client():
    global _client
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise AIServiceError("The AI service is not configured on the server (missing API key).", 500, False)
    if _client is None:
        _client = genai.Client(api_key=key)
    return _client


# ---------- parsing / validation helpers ----------

def _parse_json(text):
    if not text:
        raise ValueError("empty response")
    t = text.strip()
    t = re.sub(r"^```(?:json)?\s*|\s*```$", "", t, flags=re.IGNORECASE)
    try:
        data = json.loads(t)
    except json.JSONDecodeError:
        m = re.search(r"\{.*\}", t, flags=re.DOTALL)
        if not m:
            raise ValueError("no JSON object found")
        data = json.loads(m.group(0))
    if not isinstance(data, dict):
        raise ValueError("expected a JSON object")
    return data


def _s(v, default=""):
    return v.strip() if isinstance(v, str) else default


def _strs(v, limit=12):
    if isinstance(v, str):
        v = [v]
    if not isinstance(v, list):
        return []
    out = []
    for item in v:
        if isinstance(item, dict):
            item = " - ".join(str(x) for x in item.values() if x)
        if isinstance(item, (str, int, float)) and str(item).strip():
            out.append(str(item).strip())
    return out[:limit]


def _num(v, default=None):
    try:
        return float(v)
    except (TypeError, ValueError):
        return default


def _objs(v, limit=12):
    return [x for x in v if isinstance(x, dict)][:limit] if isinstance(v, list) else []


def _generate_json(prompt, normalize, retries=2, temperature=0.8):
    for attempt in range(retries + 1):
        try:
            resp = _get_client().models.generate_content(
                model=_model(),
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM,
                    response_mime_type="application/json",
                    temperature=temperature,
                ),
            )
            return normalize(_parse_json(resp.text))
        except (ValueError, json.JSONDecodeError):
            continue  # malformed output - retry
        except errors.APIError as e:
            code = getattr(e, "code", 0)
            if code == 429:
                raise AIServiceError("The AI service is busy right now (rate limit). Please retry in a minute.", 429)
            if code in (401, 403):
                raise AIServiceError("The AI service rejected the server credentials. Check the Gemini API key.", 500, False)
            if code in (500, 503, 504) and attempt < retries:
                time.sleep(1.5 * (attempt + 1))
                continue
            raise AIServiceError("The AI service is temporarily unavailable. Please try again.", 502)
        except AIServiceError:
            raise
        except Exception:
            if attempt < retries:
                time.sleep(1)
                continue
            raise AIServiceError("Could not reach the AI service. Please try again.", 502)
    raise AIServiceError("The AI returned an unusable response. Please try again.", 502)


def _biz(b):
    return (
        f"BUSINESS\nName: {b.get('name', '')}\nCategory: {b.get('category', '')}\n"
        f"Description: {b.get('description', '')}\nLocation: {b.get('location', '')}\n"
        f"Target audience: {b.get('targetAudience', '')}\nPreferred language: {b.get('language', '')}\n"
        f"Social platforms used: {', '.join(b.get('platforms', []) or [])}"
    )


def _prod(p):
    return (
        f"PRODUCT / SERVICE\nName: {p.get('name', '')}\nCategory: {p.get('category', '')}\n"
        f"Description: {p.get('description', '')}\nPrice (INR): {p.get('price', '')}\n"
        f"Target customer: {p.get('targetCustomer', '')}\nBenefits: {p.get('benefits', '')}"
    )


# ---------- 1. content ----------

def generate_content(business, product, platform, content_type, tone, language, instructions=""):
    prompt = f"""{_biz(business)}

{_prod(product)}

TASK: Write {content_type} for {platform}.
Tone: {tone}. Output language: {language} (use native script for Hindi/Kannada; hashtags may be English or mixed).
Platform rules: respect {platform} conventions (length, emoji use, line breaks). WhatsApp: short, direct, no hashtag spam.
Extra instructions from owner: {instructions or 'none'}

Mention concrete details of this product (benefits, price if helpful, location if relevant). No generic text.

Return JSON:
{{"captions": [3 distinct ready-to-post strings],
 "headlines": [3 short headlines],
 "hashtags": [8-12 relevant hashtags each starting with #],
 "ctas": [3 call-to-action lines],
 "promo_message": "one short promotional message"}}"""

    def norm(d):
        captions = _strs(d.get("captions"), 5)
        if not captions:
            raise ValueError("no captions")
        tags = [("#" + t.lstrip("#").replace(" ", "")) for t in _strs(d.get("hashtags"), 15)]
        return {
            "captions": captions,
            "headlines": _strs(d.get("headlines"), 5),
            "hashtags": tags,
            "ctas": _strs(d.get("ctas"), 5),
            "promo_message": _s(d.get("promo_message")),
        }

    return _generate_json(prompt, norm)


# ---------- 2. campaign ----------

def generate_campaign(business, product, objective, audience, platform, budget, duration_days, location):
    prompt = f"""{_biz(business)}

{_prod(product)}

CAMPAIGN BRIEF
Objective: {objective}
Target audience: {audience or 'not specified - recommend one'}
Platform: {platform}
Budget (INR): {budget}
Duration (days): {duration_days}
Campaign location: {location}

Create a practical campaign plan a small business owner can run themselves.
Budget allocation percentages must sum to 100. If budget is 0, focus on organic/zero-cost actions.

Return JSON:
{{"campaign_name": "string",
 "strategy": "3-5 sentence strategy",
 "target_audience": ["audience recommendation", ...],
 "promotional_content": ["3 sample post/message texts"],
 "recommended_offers": ["offer ideas"],
 "budget_allocation": [{{"item": "string", "percent": number, "reason": "string"}}],
 "timeline": [{{"phase": "string", "days": "e.g. Day 1-3", "activities": "string"}}],
 "success_metrics": [{{"metric": "string", "how_to_measure": "string"}}]}}"""

    def norm(d):
        name, strategy = _s(d.get("campaign_name")), _s(d.get("strategy"))
        if not name or not strategy:
            raise ValueError("missing name/strategy")
        alloc = []
        for a in _objs(d.get("budget_allocation"), 8):
            pct = _num(a.get("percent"))
            if pct is not None and pct >= 0 and _s(a.get("item")):
                alloc.append({"item": _s(a["item"]), "percent": pct, "reason": _s(a.get("reason"))})
        total = sum(a["percent"] for a in alloc)
        if alloc and total > 0 and abs(total - 100) > 0.5:
            for a in alloc:
                a["percent"] = round(a["percent"] * 100 / total, 1)
        for a in alloc:  # amounts computed server-side, not by the model
            a["amount"] = round(float(budget or 0) * a["percent"] / 100)
        timeline = [{"phase": _s(t.get("phase")), "days": _s(t.get("days")), "activities": _s(t.get("activities"))}
                    for t in _objs(d.get("timeline"), 8) if _s(t.get("phase"))]
        metrics = [{"metric": _s(m.get("metric")), "how_to_measure": _s(m.get("how_to_measure"))}
                   for m in _objs(d.get("success_metrics"), 8) if _s(m.get("metric"))]
        if not timeline:
            raise ValueError("no timeline")
        return {
            "campaign_name": name, "strategy": strategy,
            "target_audience": _strs(d.get("target_audience"), 6),
            "promotional_content": _strs(d.get("promotional_content"), 6),
            "recommended_offers": _strs(d.get("recommended_offers"), 6),
            "budget_allocation": alloc, "timeline": timeline, "success_metrics": metrics,
        }

    return _generate_json(prompt, norm)


# ---------- 3. customer segments ----------

def generate_customer_segments(business, products, customer_notes=""):
    plist = "\n".join(f"- {p.get('name')} (INR {p.get('price', '?')}): {p.get('description', '')[:150]}" for p in products) or "- none added yet"
    prompt = f"""{_biz(business)}

PRODUCTS
{plist}

VERIFIED CUSTOMER INFO PROVIDED BY OWNER (may be empty):
{customer_notes or 'none'}

Identify 4-6 potential customer segments (e.g. students, working professionals, families, young adults,
budget-conscious, premium, local customers) that fit THIS business. These are hypotheses, not facts.
Do not invent numbers or demographics.

Return JSON:
{{"segments": [{{"name": "string", "why_relevant": "string", "interested_products": ["product names from the list or product types"],
 "marketing_message": "string", "suitable_platform": "string", "confidence": "low|medium|high"}}]}}"""

    def norm(d):
        segs = []
        for s in _objs(d.get("segments"), 8):
            if not _s(s.get("name")):
                continue
            conf = _s(s.get("confidence"), "medium").lower()
            segs.append({
                "name": _s(s["name"]), "why_relevant": _s(s.get("why_relevant")),
                "interested_products": _strs(s.get("interested_products"), 6),
                "marketing_message": _s(s.get("marketing_message")),
                "suitable_platform": _s(s.get("suitable_platform")),
                "confidence": conf if conf in ("low", "medium", "high") else "medium",
            })
        if len(segs) < 2:
            raise ValueError("too few segments")
        return {"segments": segs}

    return _generate_json(prompt, norm)


# ---------- 4. offers ----------

def generate_offers(business, product, objective, budget=None, margin_percent=None):
    prompt = f"""{_biz(business)}

{_prod(product)}

Campaign objective: {objective}
Offer budget (INR): {budget if budget not in (None, '') else 'not specified'}
Gross profit margin on this product (%): {margin_percent if margin_percent not in (None, '') else 'unknown - be conservative and say so'}

Suggest 4-6 promotional offers from: percentage discount, buy-one-get-one, bundle, festival promotion,
limited-time offer, loyalty reward, first-time customer offer. Protect profitability: never suggest a
discount at or above the margin; explain the impact on profit.

Return JSON:
{{"offers": [{{"type": "string", "title": "string", "details": "how it works", "why_it_works": "string",
 "profit_note": "impact on profitability", "discount_percent": number or null, "risk": "low|medium|high"}}]}}"""

    margin = _num(margin_percent)

    def norm(d):
        offers = []
        for o in _objs(d.get("offers"), 8):
            if not _s(o.get("title")):
                continue
            disc = _num(o.get("discount_percent"))
            risk = _s(o.get("risk"), "medium").lower()
            offers.append({
                "type": _s(o.get("type")), "title": _s(o["title"]), "details": _s(o.get("details")),
                "why_it_works": _s(o.get("why_it_works")), "profit_note": _s(o.get("profit_note")),
                "discount_percent": disc, "risk": risk if risk in ("low", "medium", "high") else "medium",
                "exceeds_margin": bool(margin is not None and disc is not None and disc >= margin),
            })
        if len(offers) < 2:
            raise ValueError("too few offers")
        return {"offers": offers}

    return _generate_json(prompt, norm)


# ---------- 5. campaign analysis ----------

def compute_metrics(rows):
    keys = ["reach", "impressions", "engagement", "clicks", "conversions", "sales", "expenses"]
    t = {k: sum(_num(r.get(k), 0) or 0 for r in rows) for k in keys}
    t["ctr_percent"] = round(t["clicks"] / t["impressions"] * 100, 2) if t["impressions"] else None
    t["engagement_rate_percent"] = round(t["engagement"] / t["reach"] * 100, 2) if t["reach"] else None
    t["conversion_rate_percent"] = round(t["conversions"] / t["clicks"] * 100, 2) if t["clicks"] else None
    t["cost_per_click"] = round(t["expenses"] / t["clicks"], 2) if t["clicks"] else None
    t["cost_per_conversion"] = round(t["expenses"] / t["conversions"], 2) if t["conversions"] else None
    t["roi_percent"] = round((t["sales"] - t["expenses"]) / t["expenses"] * 100, 1) if t["expenses"] else None
    return t


def analyze_campaign(business, campaign, metrics_rows):
    totals = compute_metrics(metrics_rows)
    sources = sorted({r.get("source", "manual") for r in metrics_rows})
    prompt = f"""{_biz(business)}

CAMPAIGN
Name: {campaign.get('name')}
Objective: {campaign.get('objective')}
Platform: {campaign.get('platform')}
Budget (INR): {campaign.get('budget')}
Audience: {campaign.get('audience')}
Strategy: {str(campaign.get('strategy', ''))[:600]}

ACTUAL TOTALS (computed from {len(metrics_rows)} entries; data source: {', '.join(sources)}):
{json.dumps(totals)}

Analyse using ONLY these numbers. If the data is simulated, say the conclusions are illustrative.
Point to specific metrics as evidence. If data is too thin to conclude something, say so.

Return JSON:
{{"summary": "2-3 sentences", "strengths": ["string"],
 "weak_areas": [{{"area": "string", "evidence": "metric-based", "possible_cause": "string"}}]}}"""

    def norm(d):
        weak = [{"area": _s(w.get("area")), "evidence": _s(w.get("evidence")), "possible_cause": _s(w.get("possible_cause"))}
                for w in _objs(d.get("weak_areas"), 6) if _s(w.get("area"))]
        if not _s(d.get("summary")):
            raise ValueError("no summary")
        return {"summary": _s(d["summary"]), "strengths": _strs(d.get("strengths"), 5), "weak_areas": weak,
                "computed": totals, "data_sources": sources}

    return _generate_json(prompt, norm, temperature=0.5)


# ---------- 6. improvements / recommendations ----------

def generate_improvements(business, campaign=None, analysis=None, campaigns_summary=None, products=None):
    ctx = ""
    if campaign:
        ctx += f"FOCUS CAMPAIGN: {json.dumps({k: campaign.get(k) for k in ('name', 'objective', 'platform', 'budget', 'audience', 'status')})}\n"
    if analysis:
        ctx += f"ANALYSIS: {json.dumps({k: analysis.get(k) for k in ('summary', 'weak_areas', 'computed')})}\n"
    if campaigns_summary:
        ctx += f"ALL CAMPAIGNS (with metric totals where available): {json.dumps(campaigns_summary)[:3500]}\n"
    if products:
        ctx += "PRODUCTS: " + "; ".join(f"{p.get('name')} (INR {p.get('price')})" for p in products[:15]) + "\n"
    if not ctx:
        ctx = "No campaign data yet - focus on getting started with the profile and products given.\n"
    prompt = f"""{_biz(business)}

{ctx}
Give concrete, actionable recommendations the owner can do this week. Each must reference the data above or the
business profile. No generic advice such as "post consistently" without specifics.

Return JSON:
{{"recommendations": [{{"title": "string", "category": "content|audience|budget|offer|timing|platform|other", "priority": "high|medium|low",
 "action": "specific steps", "expected_impact": "what to watch for (no invented numbers)", "rationale": "why, based on data"}}],
 "content_improvements": ["string"], "audience_changes": ["string"], "budget_adjustments": ["string"], "future_strategies": ["string"]}}"""

    def norm(d):
        recs = []
        for r in _objs(d.get("recommendations"), 10):
            if not _s(r.get("title")) or not _s(r.get("action")):
                continue
            pr = _s(r.get("priority"), "medium").lower()
            recs.append({"title": _s(r["title"]), "category": _s(r.get("category"), "other").lower(),
                         "priority": pr if pr in ("high", "medium", "low") else "medium",
                         "action": _s(r["action"]), "expected_impact": _s(r.get("expected_impact")),
                         "rationale": _s(r.get("rationale"))})
        if not recs:
            raise ValueError("no recommendations")
        return {"recommendations": recs,
                "content_improvements": _strs(d.get("content_improvements"), 6),
                "audience_changes": _strs(d.get("audience_changes"), 6),
                "budget_adjustments": _strs(d.get("budget_adjustments"), 6),
                "future_strategies": _strs(d.get("future_strategies"), 6)}

    return _generate_json(prompt, norm, temperature=0.6)
