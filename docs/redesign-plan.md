# RAGX Solutions: premium redesign plan (Dec 17, 2026, overnight)

Goal from Raghav: the RAGX homepage and brand pages should look like a premium, professional
AI and web agency built by someone who knows what he is doing, clearly different from the demo
client sites, with pricing a stranger understands at a glance. Demo sites stay as they are.

## 1. What the research showed

Sources read tonight (summaries, not copies):

- Velox Themes, "How to design an AI automation agency website that converts" and "12 best AI
  automation agency templates" (2026).
- Omakase, "9 best AI automation agency Framer templates" (2026).
- Live sites reviewed: CHIIRP (chiirp.com, follow-up automation for the trades), Morningside AI
  (morningside.ai, AI consultancy), a small Google-profile agency for landscapers and pool companies
  (barbexus.pages.dev).
- Viget, "Best practices for background videos"; Fungies, "SaaS pricing page best practices 2026";
  Lovable, "Website design trends 2026".

### What premium agency sites have in common

1. **One sentence of outcome in the hero, then one primary button.** Outcome first, then who it is
   for, then one next step ("Book a call", "Get a free audit"). Competing buttons dilute it.
2. **Proof directly under the hero.** Logos or numbers. With no clients yet, the honest substitute is
   the stack you build on and what you can show working (demos), not invented numbers.
3. **Services shown, not described.** CHIIRP gives every service a small working illustration (a
   missed-call text, a star rating, an estimate status list) labelled "Demonstration". This is the
   single strongest pattern for a systems agency, and it is cheap to build in HTML and CSS.
4. **A "pick your problem" moment.** CHIIRP's "Where is your business leaking money?" lets a visitor
   click their problem and see the matching fix. It turns a list of services into a conversation.
5. **Process in 3 to 5 steps**, timeline-style, with how long each step takes.
6. **Case studies / work shown as framed screenshots**, not coloured swatches: browser or phone
   frames, a one-line problem, what was built, the result.
7. **Founder or team presence** with a real face, short and specific.
8. **FAQ that handles objections**, then a closing CTA band that repeats the offer.
9. **Motion is restrained and purposeful**: slow background video or gradient, text that is already
   readable on load, small hover states. The "AI look" (purple glow, glitch effects) is a cliché
   that reads as a template.

### Background video rules (Viget and others)

- 8 to 15 seconds, looping, no audio, slow movement that never competes with the headline.
- 720p H.264 MP4 (and WebM), about 1 Mb/s; a smaller file or a still poster on phones.
- Dark overlay so text keeps contrast; pause button; honour prefers-reduced-motion.

### Pricing page rules

- Three tiers, simple names, a one-line "who it's for" under each.
- One headline number per plan. Secondary numbers small and plainly labelled.
- Highlight the middle plan; show what each plan *adds* over the one before.
- A short compare grid with checkmarks and dashes, then an FAQ of real objections.
- Trust line under the buttons ("No long contracts", "You own everything").

### What the demos showed

Agencies that sell to local trades (CHIIRP, the Google-profile agency) show demos as *illustrated
working pieces*: a sample conversation, a before/after map grid, a sample audit table, each labelled
as an illustration with made-up data. That is the honest way to show capability before having
clients, and it is what RAGX should do.

## 2. Why the current RAGX site needs to change

- It uses the same visual system as the client demos (navy + gold, rounded cards, system font),
  so a prospect who clicks a demo sees "the same site again". That reads as one template.
- The hero speaks like a trade site, not like the agency that builds them.
- Pricing shows three numbers per plan (crossed-out monthly, founding monthly, crossed-out setup,
  founding setup) and the setup fee goes *down* as plans go up, which is why Pro feels confusing.
- Demos are shown as coloured swatches instead of the actual work.

## 3. The new RAGX look (agency brand, not a trade brand)

- **Ground:** deep night blue-black hero and closing band; clean white working sections.
- **Accent:** one sharp signal colour for the primary action, used sparingly. Sky blue for small
  highlights and diagrams.
- **Type:** Hanken Grotesk (self-hosted, variable weight): very light, very large headlines; regular
  body. No navy-and-gold, no rounded pill-and-card trade look.
- **Hero:** full-bleed slow background video (self-made, so licensing is clean) under a dark
  overlay, outcome headline, one primary button, one quiet secondary link, and a live "system feed"
  panel that shows the automation working (call missed, text sent, job booked).
- **Layout:** wide editorial grid, thin rules instead of boxed cards, large numerals and figures.
- The demo sites keep their own look. That contrast becomes the selling point: "every client site is
  designed for their trade".

## 4. Homepage structure (new)

1. Nav: logo, Services, Work, Pricing, About, primary "Book a call" button.
2. Hero with background video + system feed panel.
3. Stack strip: "Built on" the real tools (Netlify, Twilio, Google Business Profile, Meta, etc.).
4. "Where are you losing jobs?" problem picker: three tabs (No one finds me / I miss calls /
   Not enough reviews) each showing the fix and the matching service.
5. What we build: three services, each with a working mini-illustration.
6. Work: the three demo sites in real browser + phone frames (screenshots), with "Open live demo".
7. Process: 4 steps with timing.
8. Pricing at a glance: the three plans, one big monthly number each, what each adds.
9. About Raghav, with a clean placeholder for the headshot.
10. FAQ.
11. Contact band with the existing form (same fields, same /api/contact endpoint, SMS consent kept).

## 5. Pricing, clarified (same approved prices)

Each plan card shows:
- Name + one-line "for": Starter "Look professional, get more reviews"; Growth "Stop losing jobs to
  missed calls"; Pro "Bring in new customers with ads".
- **One big number:** founding monthly ($119 / $209 / $479). Small line: "Regular $199/mo, founding
  rate locked 12 months."
- **One setup line:** "+ $750 one-time website build" / "+ $500" / "+ $250" (founding), with the
  rule explained once: "The bigger the plan, the less the website costs up front."
- "Adds" list: only what is new versus the plan before, so differences are obvious.
- Pro card states ad spend plainly: "Ad spend goes to Meta/Google directly (from $600/mo)."
- Compare grid with checks below, then the single-service price list for people who want one thing.

## 6. Work order tonight

1. Self-hosted fonts and the new design system (style.css), shared layout in build.mjs.
2. Self-made background video (rendered from code, 720p + mobile 480p + poster), hero.
3. Homepage sections 2 to 11.
4. Screenshots of the three demo sites for the Work section.
5. Pricing page, then Websites / Never Miss a Lead / Reviews pages restyled to the new system.
6. Legal pages and 404 restyled (content unchanged).
7. Checks: build, tests, mobile screenshots at 390px, Lighthouse-style weight check, links.
8. Draft PR + Netlify deploy preview. Nothing merges to main without Raghav.
9. "No LLC needed" task list and the plug-in kit for when the EIN letter arrives.
10. Morning report.
