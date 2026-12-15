# Trade site template

One static, mobile-first website template for local service businesses. Every trade-specific word lives in a
data file, so a new client site or a new trade is a new JSON file plus photos.

## Build

```sh
node templates/trade-site/build.mjs            # builds every file in data/
node templates/trade-site/build.mjs hvac       # builds one
```

Output goes to `demo/<slug>/` (`index.html` and `privacy.html`), with shared `demo/assets/site.css` and
`site.js`. No dependencies, no build step on Netlify: commit the generated files.

## Swap to a new trade or client

1. Copy `data/landscaping.json` (or `data/hvac.json`) to `data/<slug>.json`.
2. Change `business` (name, phone, city, hours, license line), `theme` colors, `seo`, `hero`, `promo`,
   `services` (icons: mower, leaf, drop, grid, broom, tree, snow, flame, box, check, fan, gauge), `steps`,
   `reviews`, `areas`, `faqs` and `quote.serviceOptions`.
3. Set `"demo": false` for a real client. That removes the demo banner and `noindex`, publishes the Google
   rating in the LocalBusiness schema, and makes the quote form POST to `/api/lead` (endpoint still to build).
4. Run the build and check the page at 375 px wide and on desktop.

## Built in

- Click-to-call in the header and a sticky call / quote bar on phones.
- Quote form with an optional, unchecked SMS consent checkbox and the wording carriers look for in A2P 10DLC
  review (frequency, rates, STOP/HELP, link to terms).
- Privacy policy and SMS terms page per site, with the "never shared for marketing" line carriers require.
- LocalBusiness schema, Open Graph tags, meta description, no external fonts or scripts.

## Real reviews only

Client sites show real reviews copied with permission from the client's Google profile. Demo sites label
every review "Sample review" and never publish a rating in the schema.
