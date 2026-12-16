// Builds the RAGX Solutions marketing site from site-src/pages/*.html into the repo root.
// Usage: node site-src/build.mjs
// Each page file starts with one HTML comment holding JSON: {"title","description","path"}.
// Shared header, footer, schema and sticky mobile bar come from this file, so edit contact details here only.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

export const SITE = {
  name: "RAGX Solutions",
  url: "https://ragxsolutions.com",
  email: "ragxsolutions@gmail.com",
  // Set the business phone before launch, e.g. { display: "(469) 555-0100", e164: "+14695550100" }.
  // While null, every call button falls back to the quote form.
  phone: { display: "(469) 314-9514", e164: "+14693149514" },
  // Legal entity RAGX operates under (dad's LLC, as a DBA). Shown in the footer once set; A2P review checks it.
  legalName: "RSR Entertainment",
  city: "McKinney",
  region: "TX",
  areas: ["McKinney", "Allen", "Frisco", "Prosper", "Plano", "Melissa", "Celina", "Fairview"],
  foundingSpotsLeft: 5
};

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const phoneIcon =
  '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>';

function callButton(cls, label) {
  return SITE.phone
    ? `<a class="${cls}" href="tel:${SITE.phone.e164}">${phoneIcon}<span>${esc(label || SITE.phone.display)}</span></a>`
    : `<a class="${cls}" href="/#contact">${phoneIcon}<span>${esc(label ? "Book a call" : "Book a 15-min call")}</span></a>`;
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
    areaServed: SITE.areas.map((a) => ({ "@type": "City", name: `${a}, ${SITE.region}` }))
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

function layout(meta, body) {
  const url = SITE.url + meta.path;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(meta.title)}</title>
  <meta name="description" content="${esc(meta.description)}">
  <link rel="canonical" href="${url}">
  <meta property="og:title" content="${esc(meta.title)}">
  <meta property="og:description" content="${esc(meta.description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${SITE.name}">
  <meta name="theme-color" content="#14213d">
  <link rel="icon" type="image/png" href="/assets/favicon.png">
  <link rel="apple-touch-icon" href="/assets/favicon.png">
  <link rel="stylesheet" href="/style.css">
  ${meta.path === "/" ? `<script type="application/ld+json">${schema()}</script>` : ""}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="nav">
  <div class="wrap nav-row">
    <a class="logo" href="/">RAGX<span> Solutions</span></a>
    <nav class="nav-links" aria-label="Main">
      <a href="/websites">Websites</a>
      <a href="/never-miss-a-lead">Never Miss a Lead</a>
      <a href="/reviews">Reviews &amp; Google</a>
      <a href="/pricing">Pricing</a>
      <a href="/#demos">Demos</a>
    </nav>
    ${callButton("btn btn-dark nav-call")}
  </div>
</header>
<main id="main">
${body.trim()}
</main>
<footer class="footer">
  <div class="wrap footer-grid">
    <div>
      <p class="logo">RAGX<span> Solutions</span></p>
      <p>More calls and booked jobs for local service businesses in ${esc(SITE.city)} and across DFW.</p>
    </div>
    <div>
      <p class="footer-h">Services</p>
      <p><a href="/websites">Websites</a></p>
      <p><a href="/never-miss-a-lead">Never Miss a Lead</a></p>
      <p><a href="/reviews">Reviews &amp; Google profile</a></p>
      <p><a href="/pricing">Pricing</a></p>
    </div>
    <div>
      <p class="footer-h">Contact</p>
      ${SITE.phone ? `<p><a href="tel:${SITE.phone.e164}">${esc(SITE.phone.display)}</a></p>` : ""}
      <p><a href="mailto:${SITE.email}">${SITE.email}</a></p>
      <p>${esc(SITE.city)}, ${esc(SITE.region)}</p>
      <p><a href="/privacy">Privacy &amp; SMS terms</a> · <a href="/terms">Terms &amp; refunds</a></p>
    </div>
  </div>
  <p class="wrap copyright">© <span data-year>2026</span> RAGX Solutions${SITE.legalName ? `, a trade name of ${esc(SITE.legalName)}` : ""}</p>
</footer>
<div class="mobile-bar">
  ${callButton("btn btn-dark", "Call")}
  <a class="btn btn-gold" href="/#contact">Get a free plan</a>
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
  const body = src
    .slice(m[0].length)
    .replaceAll("{{spots}}", String(SITE.foundingSpotsLeft))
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
