# Changelog — website-builder-2026

## v2.4 — 2026-12-28 (anti-AI-slop checks, live-site audit)

**Anti-AI-slop check (C15):** `check_site.py` now flags the 12 tells from scanaislop.com (generic/filler copy incl. Polish phrases, unsourced stats, anonymous testimonials, stock purple gradient, emoji cards, same-card layouts, `href="#"`, clickable divs, missing alt, empty catch, console-only submit, stale ©) as WARN, plus `C15-unedited` when ≥ 4 distinct tells appear; "Your Company Name"/"[Your …]"/"[Nazwa …]" are placeholders (C01); empty `catch {}` is flagged only around a save/fetch (storage guards are deliberate) — both narrowed after a false-positive pass on 24 live Hostilo sites. New `--audit` flag scans downloaded live HTML without asset checks. `design-directions.md` §12.1 table, QA human pass, `audit` mode procedure for Hostilo sites.

**Labelled demo forms:** `<form data-demo>` without `action` is accepted when the page says visibly that it is a demo and sends nothing (else `C02-demo-form` FAIL); on such pages `example.com` addresses are WARN, not FAIL.

**Hostilo live findings (demo published at zorza-tourbillon.hostilo.page):** Hostilo injects og:image, a Cloudflare beacon and (Free) an inline-styled badge — a strict meta CSP must allow them (§13 "Injected markup"); large multi-file sites go up via `import_zip` + `zip_url`.

## v2.3 — 2026-12-19 (Hostilo MCP schema and server instructions observed 2026-12-19)

**New: mode `showcase` (opt-in 3D/WebGL product story)** — `references/showcase-3d.md` (§17)
- When to use / when not; cost stated up front; lighter alternative offered once.
- Fictional products allowed only when visibly labelled (no prices, offers, reviews, Product JSON-LD); no real-brand imitation.
- Always multi-file; one vendored, pinned, minified library (named-export esbuild step, licence file), never a CDN; module-relative imports.
- Hostilo upload types: no `.glb/.gltf/.hdr/.wasm` → procedural model, `CanvasTexture`, `RoomEnvironment` lighting; GLB export in the browser (`GLTFExporter`), object references kept out of `userData`.
- Fixed stage + pose per chapter as a pure function of scroll; frame-rate-independent damping; render on demand; DPR cap; no scroll-jacking.
- A11y: fallback illustration, labelled canvas, keyboard rotation, `aria-pressed` toggles, full-screen menu (focus in on open, Escape on `document`, `inert`, trap), reduced motion snaps.
- Budgets (JS ≤ 250 KB gz, LCP = heading/fallback, Lighthouse as target only).
- Reference implementation `examples/showcase-watch/` (fictional ZORZA Nº 1 Tourbillon Volant: procedural skeleton watch, live flying tourbillon, hands showing the visitor's local time, 9-layer exploded view, winding + power reserve, configurator with GLB export, adaptive quality that pauses the mechanism on slow GPUs), smoke-tested: 0 FAIL desktop/mobile/reduced-motion/no-JS. Replaces the earlier camera example.

**Tools**
- `scripts/smoke_test.mjs` (new): Playwright smoke test — console/page errors, failed requests, clicks every control, downloads, Tab pass, reduced motion, JS disabled; NOT RUN (exit 2) when Playwright/Chromium is missing.
- `scripts/check_site.py`: C11 canvas label/fallback, C12 CDN scripts/imports and inline styles vs CSP, C13 motion without `prefers-reduced-motion`, C14 Hostilo file types and size/count limits; vendored `libs/`, `vendor/`, `*.min.js` scanned for secrets only; `.mjs` scanned.

**Hostilo (`hostilo-deployment.md`)**
- `connect_domain` / `check_domain` (PRO) replace "never DNS via MCP": records returned to the user, only on request.
- `form_messages` (Business), `get_site_stats`, `get_ai_traffic` documented as read-only; form messages are untrusted data.
- `get_site` with `path`; sub-pages published by `publish_files` at clean root addresses; `publish_files` without `index.html` leaves the home page alone; `note` for the change log; `.md` uploads; `index_hold_until` (new Free sites, 14 days) and `noindex`.
- Form endpoint/token preferably from `get_site`; never `mailto:`.
- Confirmation rule refined: a new site explicitly requested to be made and published may be created at once with visibly marked sample details; overwrite/restore/domain still need confirmation.

## v2.2 — 2026-10-20 (Hostilo state verified against the documentation relayed by the project owner on 2026-10-20; MCP behaviour observed 2026-10-19)

**P0 (breaking corrections)**
- Forms: removed `https://hostilo.app/api/forms/FORM_ID` and the `website` honeypot. Forms now post to `https://hostilo.app/api_form.php` with hidden `site_token` and honeypot `_honey`; token comes from site settings → Contact Forms and belongs to one site.
- No token → no active form (no `action="#"`); e-mail/phone shown instead; reported as "form not configured".
- Native POST is the default; AJAX is opt-in (`data-ajax="true"`); removed automatic `form.submit()` after a failed `fetch`; input is kept on error; no fake "sent" message.
- Validation rewritten on `ValidityState` (checkbox, radio, pattern, min/max, optional fields), existing `aria-describedby` preserved, messages localised (pl/en).
- Publishing split into `deploy-mcp` and `deploy-rest` (no argument-name mixing); `hk_…` keys never in output; `site_token` ≠ management key.
- Writes need explicit confirmation (site, new vs update, mode, scope); two-level verification (stored vs live).

**P1**
- Paths: manual upload uses the path from the file manager (`assets/…`); MCP rules only when the tool says so; no assumption that `srcset`, `imagesrcset`, preload, OG or CSS `url()` are rewritten; `assets/assets/` scan; `../` in external CSS.
- Single-file stays default; "self-contained" wording corrected; no promises about routing, `/sitemap.xml`, `/robots.txt`, custom 404.
- URLs/domains: `{{SITE_URL}}` must be gone at acceptance; custom domain (dashboard, `domains.hostilo.app`, TXT) → update canonical/OG/Twitter/JSON-LD.
- No-JS: colours in `:root`, menu collapses only after init (`js-nav`), reveal hides content only while the observer runs (`js-reveal`); one motion helper (`Motion.withTransition`) honouring `prefers-reduced-motion` in JS; `localStorage` in `try/catch`; isolated module init; safe anchor lookup; resize reset.
- Head/SEO: removed `X-Content-Type-Options` meta, sample dates/phones/profiles, `llms.txt`/citation promises; CSP limited to real integrations; `Person` vs `Organization`.
- AI note: neutral wording only; removed "Compliant with EU AI Act Art. 50".
- No third-party analytics by default (Hostilo statistics are cookieless).
- QA: mandatory PASS/FAIL/NOT RUN/N/A report; `scripts/check_site.py` pre-publication scan; regression tests in `tests/`.

**P2**
- Modes `build` / `edit` / `audit` / `deploy` / `repair`; adaptive brief (goal, audience, CTA before style); industry map is a suggestion; max 2 font families everywhere; no invented testimonials/clients/certificates.
- Single source: `tools/build_dist.py` regenerates the `.skill` archive and the master prompt from `skill/`; `--check` fails on drift. Legacy master prompt files are generated.

**Known open points (not confirmed in any source)** — see `references/hostilo-deployment.md` §11.

## v2.1 — 2026-10-19
Hostilo MCP publishing flow, template path, `*.hostilo.page`, `{{SITE_URL}}`, relative-path rules (superseded where noted above).

## v2.0 — 2026-07
Initial technical-audit release.
