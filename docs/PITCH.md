# MarketMate AI: presentation content

**Problem statement:** an affordable, easy-to-use digital marketing platform that helps small business owners promote their products, understand customers and improve marketing performance.

## 1. Target customers
- **Primary:** owner-run small businesses: local shops, cafes and restaurants, clothing stores, salons, grocery and electronics shops, home-based businesses.
- **Characteristics:** owner does the marketing personally, small or zero ad budget, regional-language audience, posts on Instagram, Facebook and WhatsApp.
- **Secondary:** freelance social media helpers and small agencies serving several such businesses.
- **Beachhead:** Karnataka, with Kannada and Hindi content, then other Indian regions.

## 2. Revenue generation model (freemium subscription)
| | Free | Pro (illustrative ₹499 / month) |
|---|---|---|
| AI generations | Limited monthly quota | Much higher quota |
| Campaign planning | Basic | Advanced recommendations |
| Analytics | Basic | Detailed |
| Extras | | Additional business tools |

- Free plan lowers the barrier and proves value; the quota is the natural upgrade trigger (already built and enforced server-side).
- Later revenue: agency/multi-business plan, regional festival template packs, optional integrations (scheduling, ad platforms) as paid add-ons.
- *Pricing is a hypothesis to validate with real owners; no payment flow exists in the prototype.*

## 3. Benefits to small businesses
- **Time:** content, offers and plans in minutes instead of hours.
- **Cost:** no agency needed; plans include zero-budget organic options.
- **Local language:** English, Hindi and Kannada.
- **Profit-aware:** offer suggestions are checked against the owner's margin.
- **Decisions, not just dashboards:** campaign numbers become specific next actions.
- **Honest:** simulated data and AI hypotheses are always labelled.

## 4. Competitor comparison (qualitative; verify current pricing and features before presenting)
| Alternative | Strength | Gap MarketMate fills |
|---|---|---|
| Canva / design tools | Strong visuals and templates | Not a marketing strategy or planning tool |
| Scheduling tools (Buffer, Hootsuite) | Publishing, social analytics | Aimed at marketers and priced for teams; limited help with *what* to say |
| General AI chatbots | Flexible text generation | No saved business context, products, campaigns or analytics; owner must prompt well each time |
| Marketing agencies / freelancers | Expert human work | Costly for micro-businesses |
| **MarketMate AI** | One workspace combining business profile, products, content, campaign plan, offers, analytics and AI improvement loop, with regional languages | Does not yet publish posts (roadmap) |

## 5. Future scalability
- **Product:** direct publishing to Instagram, Facebook and WhatsApp Business APIs; real analytics import; image generation for posts; festival calendar with auto-suggestions; multi-business and team accounts.
- **Technical:** Flask backend is stateless and deploys to Cloud Run or similar; Supabase Postgres provides relational storage with owner-scoped Row Level Security; AI calls sit behind one service layer so models can be swapped or tiered by plan; per-user quotas already limit cost.
- **Market:** more Indian languages, vertical-specific templates (restaurants, salons, kirana), reseller partnerships with local business associations.
- **Data moat (with consent):** anonymised, aggregated learnings on what offers and content work by category and region.

## Mapping to the problem statement
| Requirement | Module |
|---|---|
| Promote products | AI Content Studio, Smart Offers |
| Understand customers | Customer Insights |
| Improve marketing performance | Analytics, AI Recommendations |
| Affordable and easy to use | Freemium, guided onboarding, light UI |
