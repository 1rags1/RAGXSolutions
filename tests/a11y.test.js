// Basic accessibility checks on every built page (ADA Title III suits usually cite these first).
// Run: npm test. Not a full audit: also tab through each page and run Lighthouse before a client launch.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const pages = [
  ...fs.readdirSync(root).filter((f) => f.endsWith('.html')),
  ...fs.readdirSync(path.join(root, 'demo'), { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== 'assets')
    .flatMap((d) => fs.readdirSync(path.join(root, 'demo', d.name)).filter((f) => f.endsWith('.html')).map((f) => `demo/${d.name}/${f}`))
];

const strip = (h) => h.replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/g, '');

for (const page of pages) {
  const html = strip(fs.readFileSync(path.join(root, page), 'utf8'));

  test(`${page}: language, skip link and main landmark`, () => {
    assert.match(html, /<html[^>]*\slang="[a-z-]+"/i, 'missing <html lang>');
    assert.match(html, /<a class="skip" href="#main"/, 'missing skip link');
    assert.match(html, /<main[^>]*\sid="main"/, 'missing <main id="main">');
  });

  test(`${page}: every image has alt text`, () => {
    const bad = (html.match(/<img\b[^>]*>/gi) || []).filter((t) => !/\salt=/.test(t));
    assert.deepStrictEqual(bad, []);
  });

  test(`${page}: every form field has a label`, () => {
    const ids = new Set([...html.matchAll(/<label[^>]*\sfor="([^"]+)"/g)].map((m) => m[1]));
    const fields = [...html.matchAll(/<(input|select|textarea)\b[^>]*>/gi)].filter(
      ([t]) => !/type="(hidden|submit|button)"/.test(t)
    );
    const unlabeled = fields.filter(({ 0: tag, index }) => {
      if (/aria-label(ledby)?=/.test(tag)) return false;
      const id = /\sid="([^"]+)"/.exec(tag);
      if (id && ids.has(id[1])) return false;
      const before = html.slice(0, index);
      return before.lastIndexOf('<label') <= before.lastIndexOf('</label>');
    });
    assert.deepStrictEqual(unlabeled.map((m) => m[0]), []);
  });

  test(`${page}: buttons and icon links have a name`, () => {
    const empty = [...html.matchAll(/<(button|a)\b([^>]*)>([\s\S]*?)<\/\1>/gi)].filter(([, , attrs, inner]) => {
      if (/aria-label=/.test(attrs)) return false;
      const text = inner.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim();
      const alt = /<img[^>]*alt="[^"]+"/.test(inner);
      return !text && !alt;
    });
    assert.deepStrictEqual(empty.map((m) => m[0].slice(0, 80)), []);
  });

  test(`${page}: moving video can be paused`, () => {
    if (!/<video\b[^>]*\b(autoplay|loop)\b/.test(html)) return;
    assert.match(html, /id="videoToggle"/, 'looping video needs a pause button');
  });
}
