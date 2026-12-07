# Hackathon demo guide

## Before the demo (15 min, do it once)
1. Follow README setup; confirm `/api/health` shows `gemini_configured: true`.
2. Sign up with a demo account, finish onboarding.
3. Use a realistic demo business (example: *Brew & Bite Cafe, Bidar*, students + families, Instagram + WhatsApp).
4. Add 3 products (e.g. Filter Coffee ₹60, Paneer Sandwich ₹120, Cold Coffee ₹110).
5. Run one generation in each module so you know the API works and history has data.
6. Keep a second browser tab open on the landing page.

## 5-minute script
| Min | Show | Say |
|---|---|---|
| 0:00 | Landing page | Problem: small owners have no time, money or marketing skills. MarketMate is an affordable AI marketing assistant. |
| 0:30 | Sign up → onboarding | Two minutes of setup; this profile powers every AI output. |
| 1:00 | Products | Real prices and benefits make AI output specific, not generic. |
| 1:30 | **Content Studio** | Pick a product, Instagram, Friendly, **Kannada**. Edit one caption, copy, save. Show history. |
| 2:30 | **Campaign Planner** | ₹2,000, 14 days. Show budget split (amounts calculated by the server), timeline, metrics. Save as Draft, change status to Active. Note: we never claim it's posted. |
| 3:15 | **Customer Insights + Smart Offers** | Segments are labelled hypotheses. Enter a 25% margin and show the offer flagged when a discount exceeds it. |
| 4:00 | **Analytics** | Add simulated data (labelled), show charts, then **Analyse and improve** and show specific weak areas and actions. Save to Recommendations. |
| 4:45 | Settings / usage meter | Freemium: free quota vs Pro. Close with the revenue model. |

## If something fails live
- AI error banner has a Retry button; try once.
- If quota text appears, update that user's `profiles.plan` to `pro` in the Supabase SQL Editor.
- Keep screenshots of each module as backup.

## Likely judge questions
- *Is the AI real?* Yes: every output comes from Gemini through the Flask backend; the API key never reaches the browser.
- *Is the data real?* Only what the owner enters. Simulated numbers and AI hypotheses are labelled.
- *Is user data safe?* Supabase Row Level Security enforces owner-only access; the backend verifies Supabase access tokens.
- *Does it post to social media?* No, by design in this prototype. Planned as a future integration.
