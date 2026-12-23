// Builds the RAGX Solutions marketing site from site-src/pages/*.html into the repo root.
// Usage: node site-src/build.mjs
// Each page file starts with one HTML comment holding JSON: {"title","description","path"}.
// Shared header, footer, schema and sticky mobile bar come from this file, so edit contact details here only.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import checkout from "../lib/stripe-checkout.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

export const SITE = {
  name: "RAGX Solutions",
  url: "https://ragxsolutions.com",
  email: "ragxsolutions@gmail.com",
  // Set the business phone before launch, e.g. { display: "(469) 555-0100", e164: "+14695550100" }.
  // While null, every call button falls back to the quote form.
  phone: { display: "(469) 314-9514", e164: "+14693149514" },
  // Owner of record. RAGX is a sole proprietorship (assumed name "RAGX Solutions") until it forms its own LLC.
  // Shown in the footer, About, Terms and Privacy; Stripe and A2P review check that it matches.
  legalName: "Raghav Prabhune",
  city: "McKinney",
  region: "TX",
  areas: ["McKinney", "Allen", "Frisco", "Prosper", "Plano", "Melissa", "Celina", "Fairview"],
  foundingSpotsLeft: 5,
  // Shows the pay buttons. Controlled by settings.paused in lib/stripe-checkout.js.
  checkoutLive: !checkout.settings.paused,
  // Plans a visitor can start and pay for without talking to us first. Remove an id to send that plan's
  // button to the call form instead; its /checkout?plan=<id> link still works for clients you send it to.
  payOnline: ["website"]
};

const canPay = (id) => SITE.checkoutLive && SITE.payOnline.includes(id);

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const phoneIcon =
  '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>';

function callButton(cls, label) {
  return SITE.phone
    ? `<a class="${cls}" href="tel:${SITE.phone.e164}">${phoneIcon}<span>${esc(label || SITE.phone.display)}</span></a>`
    : `<a class="${cls}" href="/#contact">${phoneIcon}<span>${esc(label ? "Book a call" : "Book a 15-min call")}</span></a>`;
}

function faqSchema(body) {
  const strip = (h) => h.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  const qa = [...body.matchAll(/<details[^>]*><summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p><\/details>/g)].filter(
    ([, q]) => q.trim().endsWith("?")
  );
  if (!qa.length) return "";
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: qa.map(([, q, a]) => ({ "@type": "Question", name: strip(q), acceptedAnswer: { "@type": "Answer", text: strip(a) } }))
  });
}

function schema() {
  const s = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: SITE.name,
    url: SITE.url,
    email: SITE.email,
    description:
      "Websites, missed-call text-back, follow-up and Google review systems that get local service businesses more calls and booked jobs.",
    address: { "@type": "PostalAddress", addressLocality: SITE.city, addressRegion: SITE.region, addressCountry: "US" },
    areaServed: SITE.areas.map((a) => ({ "@type": "City", name: `${a}, ${SITE.region}` })),
    logo: `${SITE.url}/assets/favicon.png`,
    image: `${SITE.url}/assets/og.jpg`,
    priceRange: "$$",
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Plans",
      itemListElement: PLANS.map((p) => ({
        "@type": "Offer",
        name: `${p.name} plan`,
        description: p.for,
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: p.monthly,
          priceCurrency: "USD",
          unitText: "MONTH"
        }
      }))
    }
  };
  if (SITE.phone) s.telephone = SITE.phone.e164;
  return JSON.stringify(s);
}

// Adds data-label="<column header>" to every table cell so tables can stack into cards on phones.
function labelTables(html) {
  return html.replace(/<table[\s\S]*?<\/table>/g, (table) => {
    const heads = [...table.matchAll(/<th>([\s\S]*?)<\/th>/g)].map((m) => m[1].replace(/<[^>]+>/g, ""));
    return table.replace(/<tr([^>]*)>([\s\S]*?)<\/tr>/g, (row, attrs, cells) => {
      let i = 0;
      return `<tr${attrs}>${cells.replace(/<td>/g, () => `<td data-label="${heads[i++] || ""}">`)}</tr>`;
    });
  });
}

// Plans: the single source of truth for package prices on every page.
// Founding prices are what clients pay now; standard prices (after 5 founding clients) are shown small.
// Never show standard prices as crossed-out "was" prices: nobody has paid them yet (FTC 16 CFR 233.1).
export const PLANS = [
  {
    id: "starter",
    name: "Starter",
    for: "Look professional online and collect more 5-star reviews.",
    monthly: 119, regMonthly: 199,
    setup: 750, regSetup: 1500,
    lead: "Includes",
    items: [
      "Custom website, up to 6 pages",
      "Hosting, security and monthly edits",
      "Automatic Google review requests",
      "Google profile setup and monthly posts"
    ]
  },
  {
    id: "growth",
    name: "Growth",
    pop: true,
    for: "Stop losing jobs to missed calls and slow replies.",
    monthly: 209, regMonthly: 349,
    setup: 500, regSetup: 1000,
    lead: "Everything in Starter, plus",
    items: [
      "Missed-call text-back within seconds",
      "Instant replies to new quote requests",
      "Follow-up on quotes that went quiet"
    ]
  },
  {
    id: "pro",
    name: "Pro",
    for: "Bring in new customers with ads, on top of Growth.",
    monthly: 479, regMonthly: 799,
    setup: 250, regSetup: 500,
    lead: "Everything in Growth, plus",
    items: [
      "Facebook and Instagram ads run for you",
      "Google Local Services Ads setup",
      "Monthly report: calls, leads and reviews"
    ],
    note: "Ad spend is paid by you directly to Meta or Google (from $600/mo). 2 founding spots."
  }
];

const money = (n) => "$" + n.toLocaleString("en-US");

// Website on its own (pricing page "Single services"): founding build price and the required hosting.
const WEBSITE_ONLY = { name: "Website only", monthly: 49, setup: 750 };

// Prices shown next to the embedded checkout. What Stripe actually charges comes from lib/stripe-checkout.js.
function checkoutPlans() {
  const out = {};
  for (const p of PLANS) out[p.id] = { name: p.name, monthly: p.monthly, setup: p.setup, monthlyLabel: `${p.name} plan`, listed: canPay(p.id) };
  out.website = { ...WEBSITE_ONLY, monthlyLabel: "Hosting, security and edits", listed: canPay("website") };
  return JSON.stringify(out).replace(/</g, "\\u003c");
}

// Plan picker on /checkout: one radio row per plan, website-only first because it is the simplest thing to buy.
function renderPicker() {
  const rows = [
    { id: "website", name: WEBSITE_ONLY.name, setup: WEBSITE_ONLY.setup, monthly: WEBSITE_ONLY.monthly, what: "Custom website plus hosting and edits" },
    ...PLANS.map((p) => ({ ...p, what: { starter: "Website, Google reviews and profile", growth: "Starter plus missed-call text-back", pro: "Growth plus ads run for you" }[p.id] }))
  ];
  return rows
    .map(
      (r) => `<label class="co-opt"${canPay(r.id) ? "" : " hidden"}><input type="radio" name="plan" value="${r.id}">
        <span class="co-opt-t"><b>${esc(r.name)}</b><small>${esc(r.what)}</small></span>
        <span class="co-opt-p"><b>${money(r.setup / 2)} today</b><small>${money(r.monthly)}/mo after launch</small></span></label>`
    )
    .join("\n      ");
}

function renderPlans() {
  const how = `<div class="how">
  <div><b>1</b><p><strong>One flat monthly price.</strong> Hosting, edits and support included. No surprise bills.</p></div>
  <div><b>2</b><p><strong>A one-time website build.</strong> ${SITE.checkoutLive ? "Pay 50% online to start" : "Paid 50% to start"}, 50% at launch.</p></div>
  <div><b>3</b><p><strong>Bigger plan, smaller build fee.</strong> The monthly covers more, so the build costs less up front.</p></div>
</div>`;
  const cards = PLANS.map(
    (p) => `<article class="plan${p.pop ? " plan-pop" : ""}" id="plan-${p.id}">
  ${p.pop ? '<p class="badge">Most popular</p>' : ""}
  <h3>${p.name}</h3>
  <p class="plan-for">${esc(p.for)}</p>
  <p class="price"><b>${money(p.monthly)}</b><small>/month</small></p>
  <p class="setup">+ ${money(p.setup)} one-time website build</p>
  <p class="reg">Founding rate, locked 12 months. Standard price after the 5 founding spots: ${money(p.regMonthly)}/mo and ${money(p.regSetup)} build.</p>
  <hr>
  <p class="inc">${esc(p.lead)}:</p>
  <ul>${p.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
  ${p.note ? `<p class="note">${esc(p.note)}</p>` : ""}
  ${
    canPay(p.id)
      ? `<a class="btn ${p.pop ? "btn-accent" : "btn-ink"} btn-block" href="/checkout?plan=${p.id}">Start for ${money(p.setup / 2)}</a>
  <p class="plan-then">Half the build today, half at launch. Monthly starts at launch. <a href="/?plan=${p.name}#contact">Questions? Book a call</a></p>`
      : `<a class="btn ${p.pop ? "btn-accent" : "btn-line"} btn-block" href="/?plan=${p.name}#contact">Start with ${p.name}</a>`
  }
</article>`
  ).join("\n");
  return `${how}\n<div class="plans">\n${cards}\n</div>
<p class="price-foot"><span>3-month minimum, then month to month</span><span>You own your domain, site and customer list</span><span>One-page agreement, every cost in writing</span></p>`;
}

function renderFounding() {
  const left = SITE.foundingSpotsLeft;
  const dots = Array.from({ length: 5 }, (_, i) => `<i${i < 5 - left ? ' class="taken"' : ""}></i>`).join("");
  return `<div class="founding"><p><strong>Founding-client pricing:</strong> the first 5 businesses get the prices below, locked for 12 months, in exchange for a testimonial.</p><p>${left} of 5 open <span class="dots" aria-hidden="true">${dots}</span></p></div>`;
}

const logoMark = `<svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#fff"/><path d="M9 23V9h7.2a4.6 4.6 0 0 1 1.2 9L23 23" fill="none" stroke="#070b14" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="23" cy="9.5" r="2.6" fill="#ff6b5b"/></svg>`;

function layout(meta, body) {
  const url = SITE.url + meta.path;
  const nav = [
    ["/websites", "Websites"],
    ["/never-miss-a-lead", "Never Miss a Lead"],
    ["/reviews", "Reviews"],
    ["/#work", "Work"],
    ["/pricing", "Pricing"],
    ["/about", "About"]
  ]
    .map(([h, t]) => `<a href="${h}"${h === meta.path ? ' aria-current="page"' : ""}>${t}</a>`)
    .join("\n      ");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(meta.title)}</title>
  <meta name="description" content="${esc(meta.description)}">
  <link rel="canonical" href="${url}">${meta.noindex ? '\n  <meta name="robots" content="noindex">' : ""}
  <meta property="og:title" content="${esc(meta.title)}">
  <meta property="og:description" content="${esc(meta.description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${SITE.name}">
  <meta property="og:image" content="${SITE.url}/assets/og.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#070b14">
  <link rel="icon" type="image/png" href="/assets/favicon.png">
  <link rel="apple-touch-icon" href="/assets/favicon.png">
  <link rel="preload" href="/assets/fonts/hanken-grotesk-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/style.css">
  <script>document.documentElement.classList.add("js")</script>
  ${meta.path === "/" ? `<script type="application/ld+json">${schema()}</script>` : ""}
  ${faqSchema(body) ? `<script type="application/ld+json">${faqSchema(body)}</script>` : ""}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="nav">
  <div class="wrap nav-row">
    <a class="logo" href="/">${logoMark}RAGX<span>Solutions</span></a>
    <nav class="nav-links" aria-label="Main">
      ${nav}
    </nav>
    <div class="nav-cta">
      ${SITE.phone ? `<a class="btn btn-ghost nav-phone" href="tel:${SITE.phone.e164}">${phoneIcon}<span>${esc(SITE.phone.display)}</span></a>` : ""}
      <a class="btn ${SITE.checkoutLive ? "btn-ghost nav-call" : "btn-light"}" href="/#contact">Book a call</a>
      ${SITE.checkoutLive ? '<a class="btn btn-accent" href="/checkout">Get started</a>' : ""}
    </div>
  </div>
</header>
<main id="main">
${body.trim()}
</main>
<footer class="footer">
  <div class="wrap footer-grid">
    <div>
      <p class="logo">${logoMark}RAGX<span>Solutions</span></p>
      <p>Websites and automation that turn calls into booked jobs, for service businesses in ${esc(SITE.city)} and across DFW.</p>
    </div>
    <div>
      <p class="footer-h">Services</p>
      <p><a href="/websites">Websites</a></p>
      <p><a href="/never-miss-a-lead">Never Miss a Lead</a></p>
      <p><a href="/reviews">Reviews &amp; Google profile</a></p>
      <p><a href="/pricing">Pricing</a></p>
      ${SITE.checkoutLive ? '<p><a href="/checkout">Get started &amp; pay online</a></p>' : ""}
      <p><a href="/about">About</a></p>
    </div>
    <div>
      <p class="footer-h">Demo sites</p>
      <p><a href="/demo/landscaping/">Landscaping</a></p>
      <p><a href="/demo/hvac/">HVAC</a></p>
      <p><a href="/demo/plumbing/">Plumbing</a></p>
    </div>
    <div>
      <p class="footer-h">Contact</p>
      ${SITE.phone ? `<p><a href="tel:${SITE.phone.e164}">${esc(SITE.phone.display)}</a></p>` : ""}
      <p><a href="mailto:${SITE.email}">${SITE.email}</a></p>
      <p>${esc(SITE.city)}, ${esc(SITE.region)}</p>
    </div>
  </div>
  <div class="wrap copyright">
    <p>© <span data-year>2026</span> RAGX Solutions${SITE.legalName ? ` · owned and operated by ${esc(SITE.legalName)}` : ""}</p>
    <p><a href="/privacy">Privacy &amp; SMS terms</a> · <a href="/terms">Terms &amp; refunds</a></p>
  </div>
</footer>
<div class="mobile-bar">
  ${callButton("btn btn-ghost", "Call")}
  <a class="btn btn-accent" href="/#contact">Book a call</a>
</div>
<script src="/script.js" defer></script>
</body>
</html>
`;
}

const pagesDir = join(here, "pages");
const built = [];
for (const file of readdirSync(pagesDir).filter((f) => f.endsWith(".html")).sort()) {
  const src = readFileSync(join(pagesDir, file), "utf8");
  const m = src.match(/^<!--([\s\S]*?)-->/);
  if (!m) throw new Error(`${file}: missing meta comment`);
  const meta = JSON.parse(m[1]);
  // <!--if:pay-->...<!--else-->...<!--end--> picks a version by whether the site is taking payments.
  const body = src
    .slice(m[0].length)
    .replace(/<!--if:pay-->([\s\S]*?)<!--else-->([\s\S]*?)<!--end-->/g, (_, on, off) => (SITE.checkoutLive ? on : off))
    .replaceAll("{{spots}}", String(SITE.foundingSpotsLeft))
    .replaceAll("{{plans}}", renderPlans())
    .replaceAll("{{founding}}", renderFounding())
    .replaceAll("{{checkout_plans}}", checkoutPlans())
    .replaceAll("{{checkout_picker}}", renderPicker())
    .replaceAll("{{website_pay}}", canPay("website") ? ` <a class="pay-chip" href="/checkout?plan=website">Start for ${money(WEBSITE_ONLY.setup / 2)}</a>` : "")
    .replaceAll("{{website_btn}}", canPay("website") ? `<a class="btn btn-accent btn-block" href="/checkout?plan=website">Start my website for ${money(WEBSITE_ONLY.setup / 2)}</a>` : "")
    .replaceAll("{{phone}}", SITE.phone ? esc(SITE.phone.display) : "")
    .replaceAll("{{legal}}", esc(SITE.legalName || "its owner"))
    .replaceAll("{{tel}}", SITE.phone ? SITE.phone.e164 : "")
    .replaceAll(
      "{{phone_li}}",
      SITE.phone ? `<li><span>Call or text</span><a href="tel:${SITE.phone.e164}">${esc(SITE.phone.display)}</a></li>` : ""
    )
    .replaceAll("{{email}}", SITE.email)
    .replaceAll("{{areas}}", SITE.areas.map(esc).join(", "));
  writeFileSync(join(root, file), layout(meta, labelTables(body)));
  if (!meta.noindex) built.push(meta.path);
  console.log(`built ${file}`);
}

const today = new Date().toISOString().slice(0, 10);
const urls = built;
writeFileSync(
  join(root, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((p) => `  <url><loc>${SITE.url}${p}</loc><lastmod>${today}</lastmod></url>`)
    .join("\n")}\n</urlset>\n`
);
writeFileSync(join(root, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE.url}/sitemap.xml\n`);
console.log("built sitemap.xml, robots.txt");
