// aaa-theme.mjs SITE PAGE KEY VALUE [--dark-device]: aaa-detail's measure at desk and phone with a saved theme (localStorage KEY=VALUE set
// before the page loads), so a page's second theme is measured too. --dark-device also tells the page the device prefers dark.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const args = process.argv.slice(2); const [ROOT, PAGE, KEY, VALUE] = args.filter(a => !a.startsWith('--')); const DARKDEV = args.includes('--dark-device');
process.argv[1] = 'aaa-theme-lib';
const { measure } = await import('./aaa-detail.mjs?lib');
const T = { '.html': 'text/html', '.htm': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const rel = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'; fs.readFile(path.join(ROOT, rel), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(rel)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0);
const pw = await import('/opt/node22/lib/node_modules/playwright/index.mjs'); const { chromium } = pw.default || pw;
const B = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--headless=new', '--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
let fail = 0;
for (const [tag, w, h] of [['desk', 1400, 900], ['phone', 390, 844]]) {
  const ctx = await B.newContext({ viewport: { width: w, height: h }, colorScheme: DARKDEV ? 'dark' : 'light', reducedMotion: 'reduce' });
  await ctx.addInitScript(([k, v]) => { try { if (k && k !== '-') localStorage.setItem(k, v); } catch (e) {} }, [KEY, VALUE]);
  const p = await ctx.newPage(); await p.goto('http://127.0.0.1:' + srv.address().port + '/' + PAGE.split('/').map(encodeURIComponent).join('/'), { waitUntil: 'load' }); await p.waitForTimeout(700);
  const th = await p.evaluate(() => document.documentElement.getAttribute('data-theme') || '');
  const m = await measure(p); if (m.bad.length) fail++;
  console.log(`== ${PAGE} ${tag} ${KEY}=${VALUE}${DARKDEV ? ' (dark device)' : ''} [data-theme ${th || 'none'}]: ${m.bad.length} of ${m.runs} runs under the floor`);
  const seen = new Map(); for (const b of m.bad) { const k = `${b.sel} | ${b.fg} on ${b.bg} | ${b.size}px${b.bold ? ' bold' : ''}`; const e = seen.get(k); if (!e) seen.set(k, { n: 1, r: b.ratio, t: b.text }); else e.n++; }
  for (const [k, e] of seen) console.log(`   ${e.n} x ${e.r}:1  ${k}  "${String(e.t).slice(0, 50)}"`);
  await ctx.close();
}
await B.close(); srv.close(); process.exit(fail ? 1 : 0);
