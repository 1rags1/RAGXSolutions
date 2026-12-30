// Builds the IR Junk site into /junk. Usage: node site-src/junk/build.mjs
// Phone, prices, cities and items live here, so change them once and rebuild.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "../../junk");
const URL_ = "https://junk.ragxsolutions.com";
const PHONE = { show: "(214) 578-2985", e164: "+12145782985" };
const SMS = `sms:${PHONE.e164}?&amp;body=${encodeURIComponent("Hi IR Junk, can you haul this? My ZIP is ")}`;
const CITIES = ["Frisco", "Prosper", "McKinney", "Plano", "Richardson", "Allen", "Celina", "Melissa", "Fairview"];

// Approved 2026-12-28. "From" prices, before sales tax.
const LOADS = [
  { id: "single", name: "Single item", price: 165, img: "couch", text: "One couch, mattress or washer. This is also our minimum." },
  { id: "quarter", name: "Quarter load", price: 189, img: "truck1", text: "A small pile, or a couple of pieces of furniture." },
  { id: "half", name: "Half load", price: 219, img: "truck2", text: "Filled to about the top of the truck bed." },
  { id: "full", name: "Full pickup load", price: 259, img: "truck3", text: "The bed stacked up. About 4 cubic yards and up to 1,000 lb." },
  { id: "garage", name: "Garage cleanout", price: 299, img: "garage", text: "We clear the garage. The first pickup load is included." }
];
const EXTRA = 179;
const ITEMS = [
  ["Couch", "couch"], ["Mattress", "mattress"], ["Washer or dryer", "washer"], ["Dresser", "dresser"],
  ["Boxes", "boxes"], ["Desk", "desk"], ["Yard waste", "yard"], ["Whole garage", "garage"]
];
const NAV = [["prices", "Prices"], ["what-we-take", "What we take"], ["areas", "Areas"], ["about", "About us"]];

const img = (n, alt = "", o = "") => {
  const [w, h] = n.startsWith("truck") ? [1200, 720] : [640, 560];
  return `<img src="img/${n}.webp" width="${w}" height="${h}" alt="${alt}" ${o || 'loading="lazy"'}>`;
};
const mark = `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#f4c435"/><path d="M6 28.5h22.5V19q0-1.5 1.5-1.5h5.2q1.2 0 1.9 1l4.4 6.6 1.6.6q1.4.5 1.4 2V36H6z" fill="#1f4a33"/><path d="M31.5 20.5h3.4l3 4.6h-6.4z" fill="#f4c435"/><g fill="#1f4a33" stroke="#f4c435" stroke-width="2"><circle cx="14.5" cy="36" r="4.8"/><circle cx="36" cy="36" r="4.8"/></g><g fill="none" stroke="#1f4a33" stroke-width="4.4"><path d="M10.2 9.5V26M17.2 26V11.7h4.2a3.6 3.6 0 0 1 0 7.2h-4.2"/></g><path d="M18.4 18.2h4.9L28 26h-5.2z" fill="#1f4a33"/></svg>`;
const opt = (xs) => xs.map((x) => `<option>${x}</option>`).join("");

function page(slug, title, desc, body, { script = "", bar = true } = {}) {
  const path = slug === "index" ? "" : `${slug}.html`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="#fcfbf8">
<link rel="canonical" href="${URL_}/${path}">
<meta property="og:type" content="website">
<meta property="og:url" content="${URL_}/${path}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:site_name" content="IR Junk">
<meta property="og:image" content="${URL_}/preview.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A white pickup with the IR Junk logo on the side, loaded with a couch, boxes and a lamp">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preload" href="figtree.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="site.css">
</head>
<body class="p-${slug}">
<a class="skip" href="#main">Skip to content</a>
<header class="top" id="top">
<div class="wrap">
<a class="logo" href="./">${mark}IR Junk</a>
<nav id="nav" aria-label="Main">${NAV.map(([s, n]) => `<a href="${s}.html"${s === slug ? ' aria-current="page"' : ""}>${n}</a>`).join("")}<a class="nav-tel" href="tel:${PHONE.e164}">${PHONE.show}</a></nav>
<a class="btn small" href="quote.html"${slug === "quote" ? ' aria-current="page"' : ""}>Free quote</a>
<button class="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Menu"><i></i><i></i></button>
</div>
</header>
<main id="main">
${body}
</main>
<footer class="foot"><div class="wrap">
<div><a class="logo" href="./">${mark}IR Junk</a><p>Instant Removal, by Ismi and Rags.<br>Based in McKinney, Texas.</p></div>
<div>${NAV.map(([s, n]) => `<a href="${s}.html">${n}</a>`).join("")}</div>
<div><a href="quote.html">Free quote</a><a href="tel:${PHONE.e164}">Call ${PHONE.show}</a><a href="${SMS}">Text us</a><a href="privacy.html">Privacy</a></div>
</div></footer>
${bar ? `<div class="bar"><a class="btn line" href="${SMS}">Text us</a><a class="btn" href="quote.html">Free quote</a></div>` : ""}
<script src="site.js" defer></script>${script}
</body>
</html>
`;
  writeFileSync(join(out, `${slug}.html`), html);
}

const cta = (h, p) => `<section class="wrap"><div class="end">
<div><h2>${h}</h2><p>${p}</p><div class="acts"><a class="btn" href="quote.html">Get my free quote</a><a class="btn line" href="${SMS}">Text ${PHONE.show}</a></div></div>
${img("truck3")}
</div></section>`;
const intro = (h, p) => `<section class="intro wrap"><h1>${h}</h1><p class="lead">${p}</p></section>`;
const itemTiles = ITEMS.map(([n, i]) => `<li><a href="quote.html?items=${encodeURIComponent(n)}">${img(i)}<span>${n}</span></a></li>`).join("");
const no = `<ul class="no"><li>Paint, chemicals and other liquids</li><li>Batteries</li><li>Fridges, freezers and AC units, because of the refrigerant</li><li>Concrete, brick, dirt and heavy rubble</li><li>Anything two people can't lift safely</li></ul>`;
const cityList = `<ul class="cities">${["All over DFW", ...CITIES].map((c) => `<li>${c}</li>`).join("")}</ul>`;
const faq = (qs) => `<div class="faq">${qs.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div>`;
const Q = {
  price: ["What does the price cover?", "Loading, hauling and the dump fee. Weight, stairs and a long carry can raise it. You get the final number in writing before we lift anything. Sales tax is extra."],
  book: ["Can I book a pickup right now?", "Not yet. We're just getting started, so for now the form is an availability check. We'll reply with a price and tell you when we can take jobs in your area."],
  big: ["What if it's more than one truckload?", `Each extra trip starts at $${EXTRA}, and we agree on it in writing first. For a really big job we can rent a larger truck and quote that separately.`],
  photo: ["What should I take photos of?", "The whole pile from a few steps back, then the biggest item up close. If there are stairs or a long walk to the driveway, send one of that too."],
  city: ["Do you come to my city?", "Most likely. We're based in McKinney and haul all over the DFW Metroplex. Some cities limit who can haul junk, so we check yours before we quote. We don't take jobs inside Dallas city limits yet."]
};

page("index", "IR Junk | Junk removal in the DFW Metroplex", "Two local guys with a truck. Send a few photos, get a price in writing, and we haul it off. Single items from $165.", `
<section class="hero">
<picture><source media="(max-width:760px)" srcset="img/hero-tall.webp"><img src="img/hero-wide.webp" width="2200" height="1265" alt="A white pickup loaded with a couch, dresser and boxes in front of a brick house with its garage open" fetchpriority="high"></picture>
<div class="hero-copy"><h1>What needs to go?</h1>
<p>Send a few photos and get a price in writing. We're two local guys with a truck, hauling junk all over the DFW Metroplex.</p></div>
</section>
<form class="start wrap" action="quote.html" id="start">
<fieldset><legend>Tap what you've got</legend><div class="picks">${ITEMS.map(([n, i]) => `<label><input type="checkbox" value="${n}">${img(i, "", 'loading="eager"')}<span>${n}</span></label>`).join("")}</div></fieldset>
<button class="btn" type="submit">Get my free quote</button>
</form>

<section class="wrap" id="prices"><div class="loads">
<div class="loads-copy"><h2>See your price before you call</h2>
<div class="seg" role="radiogroup" aria-label="Load size">${LOADS.map((l) => `<label><input type="radio" name="load" value="${l.id}" data-price="${l.price}" data-img="${l.img}" data-text="${l.text}"${l.id === "half" ? " checked" : ""}><span>${l.name}</span></label>`).join("")}</div>
<p class="big" aria-live="polite"><small>from</small> <b id="load-price">$219</b></p>
<p id="load-text">${LOADS[2].text}</p>
<a class="btn" id="load-go" href="quote.html?size=half">Quote this load</a>
<p class="note">Loading, hauling and the dump fee are included. Sales tax is extra. <a href="prices.html">See all prices</a></p></div>
<div class="loads-pic">${LOADS.map((l) => img(l.img, "", `data-for="${l.id}"${l.id === "half" ? "" : " hidden"} loading="lazy"`)).join("")}</div>
</div></section>

<section class="wrap how"><h2>Three steps and it's gone</h2><ol>
<li><h3>Send photos</h3><p>Show us the pile and tell us about stairs or a long carry. It takes about a minute.</p></li>
<li><h3>Get a price in writing</h3><p>We check that we can work in your city, then text or call you with the number.</p></li>
<li><h3>We load it and haul it</h3><p>We do the lifting. You don't have to drag anything to the curb.</p></li>
</ol></section>

<section class="wrap"><div class="head"><h2>If it fits in a pickup, ask us</h2><a class="more" href="what-we-take.html">What we can and can't take</a></div><ul class="tiles">${itemTiles}</ul></section>

<section class="wrap hello"><h2>A note from us</h2><div><p>When you text us, you're texting one of us. We look at your photos ourselves, we work out the price ourselves, and we're the ones who carry it out the door. If a job isn't right for us, we'll tell you.</p><p class="hand">Ismi &amp; Rags</p><a class="more" href="about.html">More about us</a></div></section>

<section class="wrap area"><div><h2>All over DFW</h2><p>We're based in McKinney and haul across the DFW Metroplex. We don't take jobs inside Dallas city limits yet.</p><p><a class="more" href="areas.html">Check your city</a></p></div>${cityList}</section>

<section class="wrap ask"><h2>Good questions</h2>${faq([Q.price, Q.photo, Q.big, Q.book])}</section>
${cta("Take a photo. We'll take the junk.", "Send us the pile and we'll send you a price.")}
`);

page("prices", "Prices | IR Junk", "Junk removal prices from IR Junk in McKinney, TX. Single items from $165, a full pickup load from $259, garage cleanouts from $299.", `
${intro("Prices you can see up front", "Find the size that looks like your pile. Send photos and we'll confirm the exact number in writing.")}
<section class="wrap"><ul class="plist">${LOADS.map((l) => `<li>${img(l.img)}<div><h2>${l.name}</h2><p>${l.text}</p></div><p class="big"><small>from</small> <b>$${l.price}</b></p><a class="btn line" href="quote.html?size=${l.id}">Quote this<span class="vh"> ${l.name}</span></a></li>`).join("")}</ul>
<p class="extra"><strong>Extra trip, from $${EXTRA}.</strong> Each added load on the same job, agreed in writing first.</p></section>
<section class="wrap two"><div><h2>Included</h2><ul class="yes"><li>Two of us to carry and load</li><li>The drive and the fuel</li><li>The dump fee</li></ul></div>
<div><h2>What can raise it</h2><ul class="no"><li>Very heavy loads</li><li>Stairs</li><li>A long carry to the truck</li><li>Sales tax, which is added to the price</li></ul></div></section>
<section class="wrap ask"><h2>About pricing</h2>${faq([Q.price, Q.big, Q.book])}</section>
${cta("Want your exact price?", "It starts with a photo of the pile.")}
`);

page("what-we-take", "What we take | IR Junk", "Couches, mattresses, washers, boxes, yard waste and whole garages. See what IR Junk can and can't haul.", `
${intro("What we take", "Furniture, appliances without refrigerant, garage clutter and yard waste. Tap an item to start a quote.")}
<section class="wrap"><ul class="tiles">${itemTiles}</ul></section>
<section class="wrap two"><div><h2>Also fine</h2><ul class="yes"><li>Tables, chairs and bed frames</li><li>Stoves and dishwashers</li><li>Toys, clothes and household clutter</li><li>Bagged leaves and cut branches</li></ul></div><div><h2>We can't take</h2>${no}</div></section>
${cta("Not sure about something?", "Send a photo and we'll tell you.")}
`);

page("areas", "Service area | IR Junk", "IR Junk is based in McKinney, Texas and hauls junk across the DFW Metroplex.", `
${intro("Where we work", "We're based in McKinney and haul all over the DFW Metroplex.")}
<section class="wrap">${cityList}</section>
<section class="wrap two"><div><h2>Don't see your city?</h2><p>These are just some of the cities we cover. Send us your ZIP and we'll tell you if we can make the drive.</p></div><div><h2>City rules</h2><p>Some cities limit who can haul junk, so we check yours before we quote. We don't take jobs inside Dallas city limits yet.</p></div></section>
${cta("Are we in your area?", "Send your ZIP and a photo to find out.")}
`);

page("about", "About us | IR Junk", "Ismi and Rags are two college kids with a truck, hauling junk all over the DFW Metroplex.", `
${intro("Two college kids and a truck", "We're Ismi and Rags, and we're working to earn our own money.")}
<section class="wrap story"><div><p>We know it isn't always just junk. Sometimes it's the couch your family grew up on, or a garage full of things that belonged to someone you love. We'll be careful with it, and with your home.</p>
<p>We're new, and there's no big company behind us. Every job matters to us, and so does every person who gives us a chance. You'll get an honest price, the two of us at your door, and our best work.</p>
<p>Thank you for giving two kids a shot.</p><p class="hand">Ismi &amp; Rags</p></div>${img("garage")}</section>
${cta("Got something that needs to go?", "We'd be glad to have the work.")}
`);

page("quote", "Free quote | IR Junk", "Send photos of your junk and get a price in writing from IR Junk in McKinney, TX.", `
<section class="wrap qhead"><h1>Send photos for a free quote</h1><p class="lead"><strong>This is an availability check, not a booking.</strong> We'll reply with a price and tell you when we can take jobs in your area.</p></section>
<div class="wrap qgrid">
<form id="form" novalidate>
<fieldset class="card"><legend>What needs to go?</legend>
<div class="picks">${ITEMS.map(([n, i]) => `<label><input type="checkbox" name="pick" value="${n}">${img(i, "", 'loading="eager"')}<span>${n}</span></label>`).join("")}</div>
<label for="items">Anything else we should know?</label><textarea id="items" name="items" rows="3" maxlength="1500" placeholder="Gray sectional, two mattresses, about ten boxes" aria-describedby="e-items"></textarea><p class="err" id="e-items"></p></fieldset>
<fieldset class="card"><legend>How big is the pile?</legend><div class="sizes"><label><input type="radio" name="size" value="" checked><span>Not sure</span></label>${LOADS.map((l) => `<label><input type="radio" name="size" value="${l.id}" data-name="${l.name}" data-price="${l.price}" data-img="${l.img}"><span>${l.name}</span></label>`).join("")}</div></fieldset>
<fieldset class="card field"><legend>Photos</legend><label class="drop" for="photos"><b id="drop-text">Add photos</b><small>Up to 6. Step back so we can see the whole pile.</small></label>
<input id="photos" type="file" accept="image/*" multiple aria-describedby="e-photos" aria-label="Add photos"><ul id="thumbs" class="thumbs"></ul><p class="err" id="e-photos" role="status"></p></fieldset>
<fieldset class="card"><legend>Where is it?</legend>
<div class="pair"><div><label for="zip">ZIP</label><input id="zip" name="zip" inputmode="numeric" autocomplete="postal-code" maxlength="5" required aria-describedby="e-zip"><p class="err" id="e-zip"></p></div><div><label for="city">City</label><input id="city" name="city" autocomplete="address-level2" maxlength="80"></div></div>
<div class="pair long"><div><label for="stairs">Stairs</label><select id="stairs" name="stairs">${opt(["No stairs", "One flight", "Two or more flights", "Elevator"])}</select></div><div><label for="carry">Carry to the truck</label><select id="carry" name="carry">${opt(["Driveway", "Under 50 feet", "50 to 150 feet", "Over 150 feet"])}</select></div></div>
<label for="date">Preferred date <span class="opt">(optional)</span></label><div class="date"><input id="date" name="date" type="date"></div></fieldset>
<fieldset class="card"><legend>Where do we send the price?</legend>
<div class="pair"><div><label for="name">Your name</label><input id="name" name="name" autocomplete="name" maxlength="120" required aria-describedby="e-name"><p class="err" id="e-name"></p></div><div><label for="phone">Mobile phone</label><input id="phone" name="phone" type="tel" autocomplete="tel" maxlength="30" required aria-describedby="e-phone"><p class="err" id="e-phone"></p></div></div>
<div class="sizes" role="radiogroup" aria-label="How should we reach you?"><label><input type="radio" name="contact" value="text" checked><span>Text me</span></label><label><input type="radio" name="contact" value="call"><span>Call me</span></label></div>
<div class="hp" aria-hidden="true"><label for="website">Website</label><input id="website" name="website" tabindex="-1" autocomplete="off"></div>
<button class="btn" type="submit">Check availability</button>
<div id="prog" class="prog" hidden><div class="road" id="road" role="progressbar" aria-label="Sending your request" aria-valuemin="0" aria-valuemax="100"><i></i>${mark}</div><p id="prog-text" role="status"></p><p class="note" id="prog-note"></p></div><p id="status" class="err" role="status"></p>
<p class="note">If you pick "Text me", you agree to texts from IR Junk about this request. Message and data rates may apply. Reply STOP to opt out. <a href="privacy.html">Privacy</a></p></fieldset>
</form>
<aside class="sum" id="sum"><div class="sum-pic">${img("truck3", "", 'id="sum-img"')}</div><h2>Your quote so far</h2><p id="sum-items">Tap what you've got and it shows up here.</p><p class="big" id="sum-big" hidden><small>from</small> <b id="sum-price"></b></p><p class="note" id="sum-note">Not sure about size? Photos are enough.</p><p>Rather text? Send photos and your ZIP to <a href="${SMS}">${PHONE.show}</a>.</p></aside>
<div id="done" class="card done" tabindex="-1" hidden><h2>Got it.</h2><p id="done-text"></p><p>Forgot something? <a href="${SMS}">Text us</a>.</p></div>
</div>`, { bar: false, script: '\n<script src="quote.js" defer></script>' });

page("privacy", "Privacy | IR Junk", "How IR Junk uses the details and photos you send for a quote.", `
<section class="wrap prose"><h1>Privacy</h1><p>Effective December 29, 2026</p>
<h2>What we collect</h2><p>The details and photos you send in the quote form: your name, phone number, ZIP, city, what you want hauled, and when. If you call or text, we also have your number and your message.</p>
<h2>How we use it</h2><p>To give you a price, check whether we can work in your city, and plan the job. We won't post your photos or film at your place without asking you first.</p>
<h2>Who sees it</h2><p>The two of us, and the services that run this site, our email and our phones. We don't sell your information, and we never share phone numbers or text consent with anyone for marketing.</p>
<h2>Texts</h2><p>We text you about your request if you choose "Text me", text us first, or ask us to. The number of messages varies. Message and data rates may apply. Reply STOP to opt out or HELP for help.</p>
<h2>See or delete your information</h2><p>Email <a href="mailto:ragxsolutions@gmail.com">ragxsolutions@gmail.com</a> and we'll take care of it. This site is run by Raghav Prabhune in McKinney, Texas, who also runs <a href="https://ragxsolutions.com">RAGX Solutions</a>.</p></section>`);
// Shown for every junk address while the maintenance rules in netlify.toml are on. Self-contained, because those rules cover the css and fonts too.
const font = readFileSync(new URL("../../junk/figtree.woff2", import.meta.url)).toString("base64");
writeFileSync(new URL("../../junk-down.html", import.meta.url), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>IR Junk | Back soon</title>
<meta name="description" content="Our site is down for maintenance. Text or email us and we'll get you a price.">
<meta name="theme-color" content="#1f4a33">
<meta property="og:title" content="IR Junk | Back soon">
<meta property="og:description" content="Our site is down for maintenance. Text or email us and we'll get you a price.">
<meta property="og:image" content="${URL_}/preview.jpg">
<style>
@font-face{font-family:Figtree;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:300 900}
*{box-sizing:border-box;margin:0}
body{min-height:100vh;min-height:100svh;display:grid;align-content:center;padding:32px 24px;background:#1f4a33;color:#fff;font:400 1.1875rem/1.5 Figtree,system-ui,sans-serif}
main{width:100%;max-width:560px;margin:auto}
.logo{display:flex;align-items:center;gap:14px;font-weight:800;font-size:1.625rem;letter-spacing:-.04em}.logo svg{width:56px;height:56px}
h1{margin:44px 0 16px;font-size:clamp(2.5rem,9vw,4rem);line-height:1.03;letter-spacing:-.045em}
a{display:block;margin-top:14px;padding:17px 22px;border:2px solid #f4c435;border-radius:10px;color:#fff;font-weight:700;text-align:center;text-decoration:none;overflow-wrap:anywhere}
.main{margin-top:32px;background:#f4c435;color:#1f4a33}
a:focus-visible{outline:3px solid #fff;outline-offset:3px}
</style>
</head>
<body><main>
<div class="logo">${mark}<span>IR Junk</span></div>
<h1>We're fixing up our site.</h1>
<p>We're down for maintenance and will be back soon. Got junk that needs to go? Text us a few photos and your ZIP, and we'll get you a price.</p>
<a class="main" href="${SMS}">Text ${PHONE.show}</a>
<a href="mailto:ragxsolutions@gmail.com">Email ragxsolutions@gmail.com</a>
</main></body>
</html>
`);
console.log("Built IR Junk site");
