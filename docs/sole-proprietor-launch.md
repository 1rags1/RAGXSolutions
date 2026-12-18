# Sole proprietor launch: RAGX Solutions (Dec 18, 2026)

RAGX Solutions is run by **Raghav Prabhune as a sole proprietor**, using the assumed name "RAGX Solutions".
No EIN or LLC is needed to start. RAGX forms its own LLC after the first clients; `docs/llc-plug-in-kit.md`
covers that step.

**What a sole proprietorship means:** there's no separate company, so RAGX's contracts and debts are Raghav's
personally. The one-page agreement's liability cap (3 months of fees) and a general liability policy are the
main protections until the LLC exists. The lawyer/CPA questions in the legal risk doc still apply.

**Never put your SSN, ID or bank numbers in this repo, in chat or in a screenshot.** You type them straight into
Stripe, Twilio or the bank yourself.

## Order of steps

1. **Assumed name certificate (DBA) for "RAGX Solutions"** with the **Collin County Clerk**. Sole proprietors file
   with the county, not the Secretary of State. Start the online application on the county's Assumed Names page, then finish
   it in person within 10 days at the McKinney office (2300 Bloomdale Rd, Suite 2106) or the Plano office.
   Call (972) 548-4185 to confirm the fee (usually about $25) and whether a notary is needed. Keep the stamped copy, because
   the bank needs it.
2. **Optional, free: EIN as a sole proprietor** (irs.gov, online, a few minutes). It isn't required without employees,
   but it keeps your SSN off client W-9s and some banks ask for it. Stripe and A2P work either way.
3. **Business checking account** in "Raghav Prabhune DBA RAGX Solutions" (bring the assumed name certificate and your ID).
   This keeps RAGX money separate from personal money, which makes taxes and the later LLC switch easier.
4. **Stripe: Activate payments** in the RagxSolutions account. You fill this in yourself:
   - Business type: **Individual / Sole proprietorship**
   - Your legal name, date of birth, home address, last 4 or full SSN (or your EIN if you got one), phone
   - Business name / doing business as: **RAGX Solutions**. Website: ragxsolutions.com. Product description: "Websites,
     hosting and lead-follow-up automation for local service businesses."
   - Statement descriptor: **RAGXSOLUTIONS**. Payout account: the business checking account from step 3.
   - Then Claude recreates the 7 products in live mode and switches the site's keys (see the Stripe checkout doc).
5. **Twilio A2P 10DLC: Sole Proprietor brand** (Trust Hub, then A2P brand, then Sole Proprietor). No EIN needed. It asks for your
   name, email, address and a **US mobile number that gets a one-time code** (your own cell, not the Twilio number).
   Sole proprietor brands get one campaign and low daily limits, which is plenty for RAGX's own texting. When the LLC
   exists, Twilio has a path to move up to a Standard brand. The site's privacy/SMS terms are already live.
6. **Taxes:** RAGX income goes on Schedule C of your personal return, plus self-employment tax. Set aside about 25-30%
   of profit. Ask the CPA about Texas sales tax on website/hosting services (the open question in the legal doc).
7. **Agreement:** the template now reads "Raghav Prabhune d/b/a RAGX Solutions" and you sign it yourself.

## What changed on the site and in the templates
- The footer now says "owned and operated by Raghav Prabhune" (`legalName` in `SITE`, `site-src/build.mjs`).
- Terms, Privacy and the About FAQ name you as the sole proprietor. RSR Entertainment is no longer mentioned.
- The service agreement, invoice and proposal templates use "Raghav Prabhune d/b/a RAGX Solutions".
