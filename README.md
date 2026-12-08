# MarketMate AI
**Your Business. Smarter Marketing.**

An affordable AI marketing assistant for small businesses: content generation, campaign planning, customer insights, smart offers, analytics and AI recommendations, powered by Google Gemini.

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Lucide icons, Recharts |
| Backend | Python, Flask (REST), `google-genai`, Supabase Python client |
| Data, Auth & Storage | Supabase Auth, Postgres, Row Level Security, Supabase Storage |

```
React (Vite) ── Supabase Auth / PostgREST / Storage (owner-scoped RLS)
     │
     └─ Bearer Supabase access token ─► Flask ─► Gemini API (key stays server-side)
                                         └─ verifies token and enforces monthly quota
```

## Project structure
```
marketmate-ai/
├── frontend/            React app (src/pages, src/components, src/lib, src/context)
├── backend/             Flask API (app.py, services/gemini_service.py)
├── supabase/            Postgres schema, RLS, quota RPC and Storage policies
└── docs/                DEMO.md and PITCH.md
```

## 1. Prerequisites
Node.js 20+, Python 3.10+, a Supabase account and a Gemini API key.

## 2. Supabase setup
1. Create a project at <https://supabase.com/dashboard> and choose a nearby region.
2. In **Project Settings → API**, copy the Project URL, anon/public key, and service_role key. The service_role key is server-only; never put it in frontend variables or commit it.
3. Open **SQL Editor** and run every SQL file in [`supabase/migrations/`](./supabase/migrations/) in filename order. These migrations create the profile/data/usage tables, ownership policies, indexes, quota RPCs, and media bucket/policies.
4. In **Authentication → Providers**, enable Email. For immediate signup without email confirmation in this prototype, turn off **Confirm email**; otherwise confirm the signup link before logging in.
5. Add your local and deployed frontend URLs under **Authentication → URL Configuration** (site URL and redirect URLs).
6. Put the project URL and anon key in `frontend/.env`; put the project URL and service_role key in `backend/.env`.

### Database tables and access
- `profiles`: auth-linked name, email and plan; new profiles are created by an Auth trigger. Users can read/update their own profile, but only a privileged server can change `plan`.
- `businesses`: one business per account.
- `products`, `content`, `campaigns`, `customer_segments`, `offers`, `analytics`, `recommendations`: owner/business-scoped records. App-specific flexible fields are stored in JSONB `data`; row IDs, owner IDs, business IDs and timestamps are relational columns.
- `ai_usage`: per-owner monthly generation counters. Clients may read their own counters but cannot write them.
- RLS policies enforce ownership on every client query. Server-only RPCs enforce atomic monthly quotas and per-minute AI request limits.
- Flexible JSONB records are limited to 1 MiB per row, and Flask AI requests default to a 1 MiB body limit.
- `marketmate-media` is a private bucket for images (maximum 2 MB, image MIME types only). Read, upload, update and delete require an authenticated user and a `users/{auth.uid()}/...` path; the client uses one-hour signed URLs.

## 3. Gemini API key
Create a key at <https://aistudio.google.com/apikey> and put it in `backend/.env`.

## 4. Run the backend
```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # Windows PowerShell: Copy-Item .env.example .env
# Set GEMINI_API_KEY, SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
python app.py                     # http://localhost:5000
```
Check <http://localhost:5000/api/health>.

## 5. Run the frontend
```bash
cd frontend
npm install
cp .env.example .env              # Windows PowerShell: Copy-Item .env.example .env
# Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev                       # http://localhost:5173
```

## Features
- **Auth**: sign up, log in, log out, password reset, persistent Supabase sessions, protected routes.
- **Onboarding + My Business**: 3-step setup, editable later, logo upload.
- **Products**: add / edit / delete / search, image upload, stock status.
- **AI Content Studio**: generated captions, headlines, hashtags, CTAs and promotional messages; edit, copy, regenerate, save and filter history.
- **Campaign Planner**: AI strategy, audience, content, offers, budget split, timeline and success metrics; save, edit, change status and delete.
- **Customer Insights**: AI segment hypotheses, clearly labelled, with optional customer notes.
- **Smart Offers**: profit-aware offers that flag discounts at or above the stated margin.
- **Analytics**: manual metrics, optional clearly-labelled simulated data, charts, history and computed CTR / conversion rate / ROI.
- **AI Recommendations**: analyse campaign results or generate business-wide recommendations; track completion.
- **Freemium quota**: free plan 30 AI generations / month, Pro 500 (configurable). No payment processing.

## API
All AI and usage requests require `Authorization: Bearer <Supabase access token>`.

| Route | Function |
|---|---|
| `/api/ai/content` | `generate_content()` |
| `/api/ai/campaign` | `generate_campaign()` |
| `/api/ai/segments` | `generate_customer_segments()` |
| `/api/ai/offers` | `generate_offers()` |
| `/api/ai/analyze-campaign` | `analyze_campaign()` |
| `/api/ai/improvements` | `generate_improvements()` |
| `GET /api/usage`, `GET /api/health` | quota, status |

## Deployment
- Frontend: build with `npm run build`, host `dist/` on Netlify, Vercel or another static host; set the `VITE_*` variables.
- Backend: run `gunicorn app:app` on Render / Railway / Cloud Run; set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, and `FRONTEND_ORIGINS`.

## Tests
- Backend: from `backend/`, run `python -m unittest discover -s tests -v`.
- Frontend: from `frontend/`, run `npm test` and `npm run build`.

## Known limits
- One business per account.
- Analytics are manual/simulated; there is no social-platform integration.
