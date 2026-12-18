# LLC plug-in kit (on hold)

> **Dec 18, 2026: plan changed.** RAGX launches as Raghav's sole proprietorship (see `docs/sole-proprietor-launch.md`)
> and will not run under RSR Entertainment. This kit stays for reference when RAGX forms its own LLC after the
> first clients. At that point the steps are the same, with the new LLC's name and EIN instead of RSR Entertainment's.

RAGX Solutions operates as a trade name (DBA) of **RSR Entertainment** (Raghav's dad's LLC) until RAGX is
profitable. This page lists what is already done, what can keep moving without the paperwork, and the exact
order to plug the details in once the EIN letter (IRS CP 575 or 147C) is in hand.

**Never put the EIN in this repo, in chat, or in a screenshot.** It only goes into Stripe, Twilio Trust Hub
and the bank, typed directly by Raghav or his dad.

## 1. What you need from the PDF

| Item | Where it is | Used for |
| --- | --- | --- |
| Exact legal name, including the suffix ("LLC", "L.L.C.") | Top of the EIN letter | Site footer, A2P brand, Stripe, agreement, bank |
| EIN (9 digits) | EIN letter | A2P brand, Stripe, bank. Not in the repo |
| Business address on file with the IRS | EIN letter | A2P brand must match it exactly |
| Texas SOS file number | Certificate of Formation (not the EIN letter) | Assumed name filing (Form 503) |
| Who can sign for the LLC (managers/members) | Company agreement or SOS record | Who signs Form 503, contracts, and is the A2P "authorized representative" |

Ask your dad for the Certificate of Formation (or the SOS file number) at the same time as the EIN letter;
the assumed-name filing needs it.

## 2. Plug-in order (about 1 to 2 hours of your time, spread over a few days)

1. **Check the legal name on the site.** The footer says "a trade name of RSR Entertainment". If the letter
   says "RSR Entertainment LLC" (or anything different), change `legalName` in `SITE` in
   `site-src/build.mjs`, run `node site-src/build.mjs`, open a PR. A2P reviewers compare this text.
   Same name goes in `docs/legal/service-agreement-template.md` (two places marked "confirm").
2. **File the assumed name "RAGX Solutions" for the LLC** with the Texas Secretary of State: Form 503,
   $25, filed with the SOS only (county filing for LLCs ended Sept 1, 2019). Mail, in person, or online
   through SOSDirect. A manager/member of the LLC signs it. Lasts up to 10 years.
   Source: https://www.sos.texas.gov/corp/instructions/503.shtml
3. **Merge the site to main** (if not already) so ragxsolutions.com shows the privacy policy, SMS terms and
   the legal-name footer. A2P needs this live.
4. **Twilio A2P 10DLC, Standard brand** (Trust Hub): business type LLC, EIN, legal name exactly as on the
   IRS letter, the IRS address, website ragxsolutions.com, and the closest industry option (e.g. professional services or technology). The
   authorized representative must hold a title such as Director, GM or CEO, so either your dad is the rep
   or the LLC names you to a role first. Then the campaign (customer care / mixed): description, sample
   messages and opt-in text are already drafted in the A2P checklist doc. Brand review is usually days;
   campaign review 1 to 3 weeks.
5. **Switch the Twilio number's webhooks** (docs/phone-setup.md, section 2). This works before A2P is
   approved; only texts wait. When the campaign is approved: `SMS_ENABLED=true` in Netlify.
6. **Stripe:** verify the account as the LLC (EIN, legal name), set the public business name to
   "RAGX Solutions", statement descriptor `RAGX SOLUTIONS`, support email and phone. Then create the
   products in section 4 below and archive the old $299 / $29 / $199 prices from the previous site.
7. **Business bank account** in the LLC's name with the DBA added (most banks ask for the EIN letter,
   the Form 503 receipt and the formation certificate). Connect it as the Stripe payout account.

## 3. Moving now, no LLC needed

Done tonight:
- Premium agency redesign of the RAGX pages (PR 3), demo sites untouched, pricing clarified.
- Service agreement updated to the current plan names and what each plan includes.
- This kit.

You can do these any time, free, before the letter arrives:
- **Stripe sandbox:** create the products and prices in section 4 in test mode and make a test Payment
  Link for the 50% website deposit. When the account is verified, copy them to live mode in one click
  ("Copy to live mode" on each product).
- **Google Business Profile for RAGX Solutions** as a service-area business (McKinney and nearby, no
  public address). Verification is by video or postcard; it does not need an EIN.
- **Owner talks (Dec 28 to Jan 3):** use the Prospect Sheet for 3 to 5 conversations about the offer and
  prices. Talking is not outreach at scale and needs no LLC.
- **Headshot** for the About section (portrait, plain background, natural light; a phone is fine). Send it
  and it goes into the spot on the homepage.
- **First real testimonial plan:** the founding-client offer trades price for a testimonial; the
  agreement already covers it.

Needs money, so waiting for your OK (not done): a professional email on the domain
(e.g. raghav@ragxsolutions.com, about $6/mo), paid Twilio/A2P fees (registration fees apply), Form 503 fee.

## 4. Stripe products to create (founding prices; regular in brackets)

| Product | One-time | Monthly |
| --- | --- | --- |
| Starter plan | $750 website build [$1,500] | $119 [$199] |
| Growth plan | $500 website build [$1,000] | $209 [$349] |
| Pro plan | $250 website build [$500] | $479 [$799] |
| Website (single) | $750 [$1,500] | |
| Hosting, security and edits | | $49 [$79] |
| Never Miss a Lead | $149 setup [$299] | $119 [$197] |
| Never Miss a Lead Plus | $249 setup [$499] | $179 [$297] |
| Be the Obvious Choice | $149 setup [$299] | $89 [$149] |
| Google LSA setup | $149 [$299] | |
| Facebook & Instagram ads (pilot) | $249 setup [$497] | $299 [$497] |

Website builds are paid 50% at signing and 50% at launch, so create each build fee as two Payment Links
(deposit and final), or send invoices.

## 5. Plain warnings

- Under a DBA, RAGX's contracts, debts and disputes belong to your dad's LLC. He should know that and be
  comfortable with it before the first client signs.
- The person who signs Form 503, client contracts and the A2P form has to be authorized by the LLC.
- A2P rejects brands whose name, EIN and address don't match IRS records exactly, and sites without a
  visible privacy policy and SMS terms. Both are handled if you follow the order above.
