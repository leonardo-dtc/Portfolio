// Walks the whole hierarchy: every page opens clean, every door on the front page leads to its site, and every
// site leads home again. Start the preview first (python3 tools/serve.py 8778), then:
//
//   PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node tests/front/links.mjs
//
// PLAYWRIGHT_MODULE, PW_CHANNEL and PW_ARGS work as in tests/v5/e2e/lib.mjs. SITE_BASE points it at another copy.
const tries = [process.env.PLAYWRIGHT_MODULE, 'playwright-core', 'playwright', '/Users/lcarvalho26/.npm/_npx/9833c18b2d85bc59/node_modules/playwright-core/index.mjs', '/opt/node22/lib/node_modules/playwright/index.mjs'].filter(Boolean);
let chromium; for (const m of tries) try { const x = await import(m); chromium = x.chromium || x.default.chromium; break; } catch {}
if (!chromium) { console.error('No Playwright found. Set PLAYWRIGHT_MODULE.'); process.exit(2); }
const CHANNEL = process.env.PW_CHANNEL ?? 'chrome', BASE = process.env.SITE_BASE || 'http://127.0.0.1:8778/', only = process.argv.slice(2);
const SIDE = { 'splash/': 'Splash page', 'tempad/': 'TemPad', 'attic/': 'Attic', 'music-box/': 'Music Box', 'four-deep/': 'DIVA String Quartet' }, EDITIONS = ['v1/', 'v1/low-detail.html', 'v2/', 'v3/', 'v4/', 'v5/', 'v6/'];
// old address -> where it must land
const MOVED = { 'resume/': 'v6/', 'low-detail.html': 'v1/low-detail.html', '#research/genuvalens': 'v1/#research/genuvalens', '#build': 'v1/#build' };

const browser = await chromium.launch({ ...(CHANNEL ? { channel: CHANNEL } : {}), args: (process.env.PW_ARGS || '').split(/\s+/).filter(Boolean) });
let bad = 0; const say = (ok, what, more = '') => { if (!ok) bad++; console.log(ok ? 'pass' : 'FAIL', what, ok ? '' : more); };
async function visit(path, wait = 2500) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), wrong = [];
  page.on('pageerror', e => wrong.push('error: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load/.test(m.text())) wrong.push('console: ' + m.text().slice(0, 160)); });
  page.on('response', r => { if (r.url().startsWith(BASE) && r.status() >= 400) wrong.push(r.status() + ' ' + r.url().slice(BASE.length)); });
  await page.goto(BASE + path, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(wait); return { page, wrong };
}
const want = n => !only.length || only.includes(n);

if (want('front')) {
  const { page, wrong } = await visit(''); say(!wrong.length, 'front page opens clean', wrong.join('; ')); say(await page.title() === 'Leonardo Carvalho in motion', 'front page is Motion');
  const doors = await page.$$eval('.door', l => l.map(a => a.getAttribute('href'))); say(doors.sort().join() === Object.keys(SIDE).sort().join(), 'five doors, five sites', doors.join());
  say(await page.$eval('#case-resume a.btn', a => a.getAttribute('href')) === 'resume/', 'the résumé project opens resume/'); await page.close();
}
if (want('side')) for (const [dir, title] of Object.entries(SIDE)) {
  const { page, wrong } = await visit(dir, 4000); say(!wrong.length, dir + ' opens clean', wrong.join('; ')); say(await page.title() === title, dir + ' is ' + title, await page.title());
  const homes = await page.$$eval('a[href="../"]', l => l.map(a => a.href)); say(homes.length > 0 && homes.every(h => h === BASE), dir + ' has a way home', homes.join()); await page.close();
}
if (want('editions')) for (const dir of EDITIONS) { const { page, wrong } = await visit(dir, 1500); say(!wrong.length, dir + ' opens clean', wrong.slice(0, 4).join('; ')); await page.close(); }
if (want('moved')) for (const [from, to] of Object.entries(MOVED)) { const { page } = await visit(from, 1500); const at = page.url().slice(BASE.length).replace(/\?[^#]*/, ''); say(at.startsWith(to), `${from} leads to ${to}`, at); await page.close(); }
await browser.close(); console.log(bad ? bad + ' failed' : 'all good'); process.exit(bad ? 1 : 0);
