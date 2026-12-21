# Security and cost checklist

Five ways a small site gets an unexpected bill or a lawsuit, and what protects RAGX (and every client site we build) from each.

## 1. Traffic flood (DDoS) turning into a hosting bill

- In code: `/api/contact` (5 per minute per IP) and `/api/checkout` (20 per minute per IP) are rate limited in `netlify.toml`. Netlify answers floods with HTTP 429 before any function runs.
- In the Netlify dashboard (owner does this): Team settings > Billing should show the **Free (credit-based)** plan. Free teams are paused when credits run out instead of billed. Leave **auto recharge off**. If you ever upgrade, set a usage cap before you do.
- Client sites: same rule. Each client's Netlify team stays on Free or has a cap, and only the form endpoint gets a rate limit.

## 2. Accessibility (ADA Title III)

- Every page has `lang`, a skip link, a `<main id="main">` landmark, a visible keyboard focus ring, alt text on every image, a label on every form field and a pause button on the hero video.
- `tests/a11y.test.js` checks this on every built page, including the client templates in `demo/`. Run `npm test` after any page change.
- Before a client launch, also tab through the page with only the keyboard and run Lighthouse > Accessibility.

## 3. Database exposed by a public key

- This site has no database. RAGX Edge uses Supabase with row level security on and read-only policies for signed-in users only.
- For any new Supabase table: `alter table ... enable row level security;` in the same migration that creates it, and never put the `service_role` key in front-end code or a `NEXT_PUBLIC_` variable.

## 4. Texting without consent (TCPA)

- The missed-call text-back sends at most one text per caller per 12 hours, only to someone who just called, and always ends with "Reply STOP to opt out" (even if `TEXTBACK_MESSAGE` is edited).
- The owner's "+1XXXXXXXXXX message" command only texts numbers that texted or called the line first. For a web lead who checked the SMS consent box, send `C +1XXXXXXXXXX message` to confirm you have their written consent.
- Never text a list (waitlist, old customers, bought leads) without written consent from each person. This is general guidance, not legal advice.

## 5. A function that triggers itself

- The Twilio functions refuse to forward calls or texts to the business number itself, so a wrong `FORWARD_TO` can't start a billed loop.
- No function here calls another function or writes to a database that triggers one.
- Budget alerts only email you; they don't stop spending. Twilio: set a low balance and turn **auto-recharge off** (or a low cap) in Billing. Google Cloud / Gemini: use free tier keys with no billing account attached, or set hard quotas per API.
