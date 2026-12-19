#!/usr/bin/env node
// Browser smoke test for pages built with website-builder-2026 (required for mode `showcase`, useful for any page).
// Usage (run from a folder where `playwright` is installed, e.g. `npm i -D playwright`):
//   node path/to/scripts/smoke_test.mjs <site-dir> [--out <dir>] [--max-clicks 80]
// What it does: serves <site-dir> over a local HTTP server, opens it in Chromium (desktop, mobile+touch,
// reduced motion, JavaScript disabled), collects console/page errors and failed requests, clicks every visible
// button, radio label and in-page link, tabs through the page, and saves screenshots.
// What it does NOT do: judge visual quality, measure Core Web Vitals, or replace a screen-reader pass.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const siteDir = path.resolve(args.find((a) => !a.startsWith('--')) || '.');
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt; };
const outDir = path.resolve(opt('out', path.join(siteDir, '..', 'smoke-report')));
const maxClicks = Number(opt('max-clicks', 80));

let playwright;
try {
  const req = createRequire(pathToFileURL(path.join(process.cwd(), 'noop.js')));
  const mod = await import(pathToFileURL(req.resolve('playwright')).href);
  playwright = mod.chromium ? mod : mod.default;
} catch {
  console.log('NOT RUN smoke: the `playwright` package is not installed here (npm i -D playwright). Report browser checks as NOT RUN.');
  process.exit(2);
}

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain', '.xml': 'application/xml', '.pdf': 'application/pdf' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = path.normalize(path.join(siteDir, decodeURIComponent(url.pathname)));
  if (!file.startsWith(siteDir)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
fs.mkdirSync(outDir, { recursive: true });

const results = [];
const report = (level, id, msg) => { results.push({ level, id, msg }); console.log(`${level} ${id} ${msg}`); };
const launchArgs = { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };
let browser;
try { browser = await playwright.chromium.launch(launchArgs); } catch (err) {
  // Playwright's bundled browser missing (version mismatch): fall back to a preinstalled Chromium if one exists.
  const fallback = [process.env.SMOKE_CHROMIUM, '/opt/pw-browsers/chromium'].find((p) => p && fs.existsSync(p));
  if (!fallback) { console.log(`NOT RUN smoke: no Chromium available (${String(err.message).split('\n')[0]}).`); server.close(); process.exit(2); }
  browser = await playwright.chromium.launch({ ...launchArgs, executablePath: fallback });
}

function watch(page, tag) {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => { if (!r.url().includes('%7B%7B')) errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`); });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('%7B%7B')) errors.push(`http ${r.status()}: ${r.url()}`); });
  return { errors, flush(step) { if (errors.length) { report('FAIL', `${tag}-errors`, `${step}: ${errors.splice(0).join(' | ')}`); } } };
}

async function interactive(name, contextOpts) {
  const ctx = await browser.newContext({ acceptDownloads: true, ...contextOpts });
  const page = await ctx.newPage();
  const w = watch(page, name);
  const downloads = [];
  page.on('download', (d) => downloads.push(d));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  w.flush('load');
  const webgl = await page.evaluate(() => document.documentElement.classList.contains('has-webgl'));
  if (await page.$('canvas')) report(webgl ? 'PASS' : 'WARN', `${name}-webgl`, webgl ? 'WebGL stage rendered' : 'canvas present but no .has-webgl (fallback shown?)');
  await page.screenshot({ path: path.join(outDir, `${name}-top.png`) });

  const targets = await page.$$eval('button, [role="button"], label:has(input[type="radio"]), a[href^="#"]', (els) => els.map((el, i) => {
    el.setAttribute('data-smoke-id', String(i));
    const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    const visible = r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('[hidden], [inert]');
    return { id: i, visible, disabled: el.disabled === true, text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40) };
  }));
  let clicked = 0, failed = 0;
  for (const t of targets.filter((x) => x.visible && !x.disabled).slice(0, maxClicks)) {
    const sel = `[data-smoke-id="${t.id}"]`;
    try {
      await page.keyboard.press('Escape');
      const el = await page.$(sel);
      if (!el || !(await el.isVisible())) continue;
      await el.scrollIntoViewIfNeeded({ timeout: 2000 });
      try { await el.click({ timeout: 2500 }); } catch (e) {
        // skip links and similar sit off-screen until focused: activate them the way a keyboard user does
        if (!/outside of the viewport/.test(String(e.message))) throw e;
        await el.focus(); await page.keyboard.press('Enter');
      }
      clicked += 1;
      await page.waitForTimeout(120);
      w.flush(`click "${t.text}"`);
    } catch (e) {
      failed += 1;
      const lines = String(e.message).replace(/\u001b\[[0-9;]*m/g, '').split('\n');
      const why = lines.find((l) => /intercepts pointer events|not visible|not stable|not enabled|is inert|outside of the viewport/.test(l)) || '';
      report('FAIL', `${name}-click`, `"${t.text}" not clickable: ${lines[0]}${why ? ` (${why.trim()})` : ''}`);
    }
  }
  report(failed ? 'FAIL' : 'PASS', `${name}-controls`, `${clicked} control(s) clicked, ${failed} failed`);
  for (const d of downloads) {
    const p = await d.path(); const size = p ? fs.statSync(p).size : 0;
    report(size > 1024 ? 'PASS' : 'FAIL', `${name}-download`, `${d.suggestedFilename()} (${size} B)`);
  }

  await page.goto(base, { waitUntil: 'networkidle' });
  const seen = new Set(); let stuck = 0;
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? `${a.tagName}#${a.id}.${a.className}:${(a.textContent || '').trim().slice(0, 20)}` : null; });
    if (!f) stuck += 1; else seen.add(f);
  }
  report(seen.size >= 3 && stuck < 3 ? 'PASS' : 'FAIL', `${name}-keyboard`, `${seen.size} distinct focus stops in 30 Tab presses`);
  w.flush('keyboard');
  const infinite = await page.evaluate(() => document.getAnimations().filter((a) => a.effect?.getTiming().iterations === Infinity && a.playState === 'running').length);
  if (contextOpts.reducedMotion === 'reduce') report(infinite ? 'FAIL' : 'PASS', `${name}-reduced-motion`, `${infinite} infinite CSS animation(s) running with reduced motion`);
  await page.screenshot({ path: path.join(outDir, `${name}-end.png`), fullPage: false });
  await ctx.close();
}

await interactive('desktop', { viewport: { width: 1280, height: 800 } });
await interactive('mobile', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
await interactive('reduced', { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });

// JavaScript disabled: content and navigation must still be usable
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto(base, { waitUntil: 'load' });
  const info = await page.evaluate(() => ({
    text: (document.querySelector('main')?.innerText || '').trim().length,
    links: [...document.querySelectorAll('nav a, a[href^="#"]')].filter((a) => a.getBoundingClientRect().width > 0).length,
    jsOnlyVisible: [...document.querySelectorAll('[data-js-only]')].filter((e) => e.getBoundingClientRect().width > 0).length,
    forms: [...document.querySelectorAll('form')].filter((f) => f.getBoundingClientRect().width > 0 && (!f.getAttribute('action') || f.getAttribute('action') === '#')).length,
  }));
  report(info.text > 200 ? 'PASS' : 'FAIL', 'nojs-content', `${info.text} characters of main content visible`);
  report(info.links > 0 ? 'PASS' : 'FAIL', 'nojs-navigation', `${info.links} visible navigation link(s)`);
  report(info.jsOnlyVisible === 0 ? 'PASS' : 'FAIL', 'nojs-js-only-hidden', `${info.jsOnlyVisible} JS-only control(s) visible without JS`);
  report(info.forms === 0 ? 'PASS' : 'FAIL', 'nojs-inert-forms', `${info.forms} visible form(s) without a working action`);
  await page.screenshot({ path: path.join(outDir, 'nojs.png') });
  await ctx.close();
}

await browser.close(); server.close();
const fails = results.filter((r) => r.level === 'FAIL').length, warns = results.filter((r) => r.level === 'WARN').length;
fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(results, null, 2));
console.log(`\nSUMMARY: ${fails} FAIL, ${warns} WARN — screenshots and report.json in ${outDir}. Visual quality, CWV and screen-reader checks remain NOT RUN unless done separately.`);
process.exit(fails ? 1 : 0);
