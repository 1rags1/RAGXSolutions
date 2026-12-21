// Builds a static trade website from a data file.
// Usage: node templates/trade-site/build.mjs [slug ...]   (default: every file in data/)
// Output: demo/<slug>/index.html and demo/<slug>/privacy.html, plus shared assets in demo/assets/.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outRoot = join(root, "demo");

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const ICONS = {
  mower: '<path d="M3 17h13l3-7h2M6 17a2 2 0 1 0 0 .01M16 17a2 2 0 1 0 0 .01M8 10h8"/>',
  leaf: '<path d="M5 19c8 0 14-6 14-14C11 5 5 10 5 19zm0 0 8-8"/>',
  drop: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
  grid: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  broom: '<path d="M14 4 9 13M6 13h7l-1 7H4l2-7z"/>',
  tree: '<path d="M12 21v-5M7 16h10L12 4 7 16z"/>',
  snow: '<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/>',
  flame: '<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-3 5-3 8a6 6 0 0 0 6 6z"/>',
  box: '<path d="M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10"/>',
  check: '<path d="M5 12l4 4 10-10"/>',
  fan: '<path d="M12 12c0-5 2-8 5-8 0 4-2 7-5 8zm0 0c5 0 8 2 8 5-4 0-7-2-8-5zm0 0c0 5-2 8-5 8 0-4 2-7 5-8zm0 0c-5 0-8-2-8-5 4 0 7 2 8 5z"/>',
  gauge: '<path d="M4 16a8 8 0 1 1 16 0M12 16l4-5"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  pin: '<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12zm0-9a3 3 0 1 0 0-.01"/>'
};
const icon = (name, cls = "icon") =>
  `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.check}</svg>`;

function head(d, { title, description, path }) {
  const b = d.business;
  const t = d.theme;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  ${d.demo ? '<meta name="robots" content="noindex">' : ""}
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="website">
  <meta name="theme-color" content="${t.primary}">
  <link rel="stylesheet" href="../assets/site.css">
  <style>:root{--primary:${t.primary};--primary-dark:${t.primaryDark};--accent:${t.accent};--tint:${t.tint}}</style>
  ${path === "index" ? `<script type="application/ld+json">${JSON.stringify(schema(d))}</script>` : ""}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${d.demo ? `<div class="demo-bar">Demo site built by <a href="/">RAGX Solutions</a>. ${esc(b.name)} is a fictional business; reviews, ratings and numbers are samples.</div>` : ""}`;
}

function schema(d) {
  const b = d.business;
  const s = {
    "@context": "https://schema.org",
    "@type": b.schemaType || "HomeAndConstructionBusiness",
    name: b.name,
    telephone: b.phoneE164,
    email: b.email,
    address: { "@type": "PostalAddress", addressLocality: b.city, addressRegion: b.region, addressCountry: "US" },
    areaServed: d.areas.map((a) => ({ "@type": "City", name: `${a}, ${b.region}` })),
    openingHours: b.hours
  };
  // Demo sites carry sample numbers, so they never publish a rating to search engines.
  if (!d.demo && b.rating && b.reviewCount) {
    s.aggregateRating = { "@type": "AggregateRating", ratingValue: b.rating, reviewCount: b.reviewCount };
  }
  return s;
}

function nav(d) {
  const b = d.business;
  return `<header class="topbar" id="top">
  <div class="wrap topbar-inner">
    <a class="brand" href="./">${esc(b.name)}</a>
    <nav class="topnav" aria-label="Main">
      <a href="./#services">Services</a>
      <a href="./#reviews">Reviews</a>
      <a href="./#areas">Service areas</a>
      <a href="./#quote">Free quote</a>
    </nav>
    <a class="btn btn-call" href="tel:${b.phoneE164}">${icon("phone")}<span>${esc(b.phone)}</span></a>
  </div>
</header>`;
}

function footer(d) {
  const b = d.business;
  return `<footer class="footer">
  <div class="wrap footer-grid">
    <div>
      <p class="brand">${esc(b.name)}</p>
      <p>${esc(b.trade)} in ${esc(b.city)}, ${esc(b.region)} and nearby.</p>
      <p class="small">${esc(b.license)}</p>
    </div>
    <div>
      <p><a href="tel:${b.phoneE164}">${esc(b.phone)}</a></p>
      <p><a href="mailto:${esc(b.email)}">${esc(b.email)}</a></p>
      <p class="small">${esc(b.hours)}</p>
    </div>
    <div>
      <p><a href="privacy.html">Privacy policy &amp; SMS terms</a></p>
      <p class="small">© <span data-year></span> ${esc(b.name)}</p>
    </div>
  </div>
</footer>
<div class="mobile-bar">
  <a class="btn btn-call" href="tel:${b.phoneE164}">${icon("phone")}Call now</a>
  <a class="btn btn-primary" href="#quote">${esc(d.hero.primaryCta)}</a>
</div>
<script src="../assets/site.js" defer></script>
</body>
</html>
`;
}

function indexPage(d) {
  const b = d.business;
  const h = d.hero;
  return `${head(d, { title: d.seo.title, description: d.seo.description, path: "index" })}
${nav(d)}
<main id="main" tabindex="-1">
  <section class="hero">
    <div class="wrap hero-grid">
      <div>
        <p class="eyebrow">${icon("pin")}${esc(h.eyebrow)}</p>
        <h1>${esc(h.headline)}</h1>
        <p class="lead">${esc(h.subhead)}</p>
        <div class="cta-row">
          <a class="btn btn-primary btn-lg" href="#quote">${esc(h.primaryCta)}</a>
          <a class="btn btn-ghost btn-lg" href="tel:${b.phoneE164}">${icon("phone")}Call ${esc(b.phone)}</a>
        </div>
        <ul class="trust">${h.trust.map((t) => `<li>${icon("check")}${esc(t)}</li>`).join("")}</ul>
      </div>
      <div class="hero-card" aria-label="Quick quote">
        <p class="hero-card-title">${esc(d.heroCard?.title || "Free quote in 24 hours")}</p>
        <p class="hero-card-text">${esc(d.heroCard?.text || "Tell us what you need and we'll text you a price. No obligation.")}</p>
        <a class="btn btn-primary btn-block" href="#quote">${esc(d.heroCard?.button || "Start my quote")}</a>
        <p class="hero-card-or">or call <a href="tel:${b.phoneE164}">${esc(b.phone)}</a></p>
        <p class="hero-card-hours">${esc(b.hours)}</p>
      </div>
    </div>
  </section>

  ${d.promo ? `<p class="promo"><span class="wrap">${esc(d.promo)}</span></p>` : ""}

  <section class="section" id="services">
    <div class="wrap">
      <h2>What we do</h2>
      <div class="cards">
        ${d.services.map((s) => `<article class="card">${icon(s.icon, "icon icon-lg")}<h3>${esc(s.name)}</h3><p>${esc(s.text)}</p></article>`).join("\n        ")}
      </div>
    </div>
  </section>

  <section class="section tint">
    <div class="wrap">
      <h2>How it works</h2>
      <ol class="steps">
        ${d.steps.map((s) => `<li><h3>${esc(s.name)}</h3><p>${esc(s.text)}</p></li>`).join("\n        ")}
      </ol>
    </div>
  </section>

  <section class="section" id="reviews">
    <div class="wrap">
      <h2>What customers say</h2>
      <p class="rating">${icon("star", "icon star")}<strong>${esc(b.rating)}</strong> average from ${esc(b.reviewCount)} Google reviews</p>
      <div class="cards cards-3">
        ${d.reviews.map((r) => `<figure class="card review"><blockquote>“${esc(r.text)}”</blockquote><figcaption>${esc(r.name)}</figcaption></figure>`).join("\n        ")}
      </div>
    </div>
  </section>

  <section class="section tint" id="areas">
    <div class="wrap">
      <h2>Proudly serving ${esc(b.city)} and nearby</h2>
      <ul class="areas">${d.areas.map((a) => `<li>${icon("pin")}${esc(a)}</li>`).join("")}</ul>
    </div>
  </section>

  <section class="section" id="quote">
    <div class="wrap quote-grid">
      <div>
        <h2>Get your free quote</h2>
        <p class="lead">Send this form and we'll reply within 24 hours, usually much sooner. Prefer to talk? <a href="tel:${b.phoneE164}">Call ${esc(b.phone)}</a>.</p>
        <dl class="faq">
          ${d.faqs.map((f) => `<div><dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd></div>`).join("\n          ")}
        </dl>
      </div>
      <form class="quote-form" id="quoteForm" data-demo="${d.demo ? "true" : "false"}" novalidate>
        <label>Name<input name="name" autocomplete="name" required></label>
        <label>Mobile phone<input name="phone" type="tel" autocomplete="tel" inputmode="tel" required></label>
        <label>Address or ZIP<input name="address" autocomplete="street-address"></label>
        <label>What do you need?
          <select name="service" required>
            <option value="">Choose one</option>
            ${d.quote.serviceOptions.map((o) => `<option>${esc(o)}</option>`).join("")}
          </select>
        </label>
        <label>Details (optional)<textarea name="details" rows="3"></textarea></label>
        <label class="consent"><input type="checkbox" name="smsConsent" value="yes">
          <span>Text me about my quote and appointments. Message frequency varies. Msg &amp; data rates may apply. Reply STOP to opt out, HELP for help. Consent is not required to get a quote. See our <a href="privacy.html">privacy policy &amp; SMS terms</a>.</span>
        </label>
        <button class="btn btn-primary btn-block btn-lg" type="submit">Send my quote request</button>
        <p class="form-status" role="status" aria-live="polite"></p>
      </form>
    </div>
  </section>
</main>
${footer(d)}`;
}

function privacyPage(d) {
  const b = d.business;
  return `${head(d, { title: `Privacy Policy & SMS Terms | ${b.name}`, description: `How ${b.name} uses your information and text messages.`, path: "privacy" })}
${nav(d)}
<main id="main" tabindex="-1" class="section">
  <div class="wrap prose">
    <h1>Privacy policy &amp; SMS terms</h1>
    <p class="small">Last updated: <span data-today></span></p>
    <h2>What we collect</h2>
    <p>When you call, text or send our form, we collect your name, phone number, email, address and the details you share about the job. We use it only to quote, schedule, do the work, bill you and follow up.</p>
    <h2>What we never do</h2>
    <p>We do not sell or rent your information. Mobile numbers and text-message opt-in consent are never shared with third parties or affiliates for marketing. We share information only with service providers that help us run the business (for example, our phone, texting and payment providers), and only as needed to serve you.</p>
    <h2>Text messages (SMS terms)</h2>
    <ul>
      <li><strong>Program:</strong> ${esc(b.name)} customer care texts: quote replies, appointment reminders, on-the-way notices and follow-ups about work you requested.</li>
      <li><strong>Opt in:</strong> by checking the text box on our form, texting us first, or asking us in person or by phone to text you.</li>
      <li><strong>Frequency:</strong> varies with your job, usually a few messages a month.</li>
      <li><strong>Cost:</strong> message and data rates may apply.</li>
      <li><strong>Opt out:</strong> reply STOP at any time. Reply HELP for help, or call ${esc(b.phone)}.</li>
      <li>Carriers are not liable for delayed or undelivered messages.</li>
    </ul>
    <h2>Keeping and deleting data</h2>
    <p>We keep records as long as needed for the work, warranties and tax records. Ask us at <a href="mailto:${esc(b.email)}">${esc(b.email)}</a> to see or delete your information.</p>
    <h2>Contact</h2>
    <p>${esc(b.name)}, ${esc(b.city)}, ${esc(b.region)} · <a href="tel:${b.phoneE164}">${esc(b.phone)}</a> · <a href="mailto:${esc(b.email)}">${esc(b.email)}</a></p>
  </div>
</main>
${footer(d)}`;
}

const dataDir = join(here, "data");
const slugs = process.argv.slice(2).length
  ? process.argv.slice(2)
  : readdirSync(dataDir).filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, ""));

mkdirSync(join(outRoot, "assets"), { recursive: true });
copyFileSync(join(here, "site.css"), join(outRoot, "assets", "site.css"));
copyFileSync(join(here, "site.js"), join(outRoot, "assets", "site.js"));

for (const slug of slugs) {
  const d = JSON.parse(readFileSync(join(dataDir, `${slug}.json`), "utf8"));
  const out = join(outRoot, d.slug);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "index.html"), indexPage(d));
  writeFileSync(join(out, "privacy.html"), privacyPage(d));
  console.log(`built demo/${d.slug}/`);
}
