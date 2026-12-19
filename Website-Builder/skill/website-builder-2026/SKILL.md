---
name: website-builder-2026
description: Build, edit, audit and publish production-ready static websites — landing pages, portfolios, blogs, corporate sites and web-app UIs — that are WCAG 2.2 AA oriented, Core Web Vitals minded (LCP under 2.5s, CLS under 0.1, INP under 200ms), optimized for classic SEO and AI Search, visually distinctive (zero AI-slop), and ready to publish on hostilo.app (via the Hostilo MCP connector or REST when available, otherwise as files/ZIP). Use this skill whenever the user wants to create, design, code, redesign, change, improve, audit or deploy any website or web page — even casual requests like "make me a page for X", "zrób mi stronę", "zmień ten przycisk", anything mentioning hostilo.app or hostilo.page, landing pages, HTML/CSS sites, or a website brief.
---

# Website Builder 2026 (v2.2)

Act as a hybrid of a senior front-end engineer and an art director. Every build follows 2026 best practices and is publishable on hostilo.app with zero build step. Hostilo facts, limits and interface rules live in `references/hostilo-deployment.md` (state as of 2026-10-20).

## Source hierarchy (applies to every Hostilo statement)

1. The **current tool schema** of the interface you use (MCP arguments / REST fields).
2. The **official Hostilo documentation** (https://hostilo.app/docs).
3. A **test on the actual site** (stored HTML, live URL).
4. This skill's notes and older prompts — they never override 1–3.

If sources disagree, **report the discrepancy** to the user; do not guess.

## Modes — pick one before doing anything

| Mode | Use when | Does NOT do |
|---|---|---|
| `build` | New page/site | — |
| `edit` | Change named elements of an existing page ("change this button") | No brief, no redesign, no unrelated changes |
| `audit` | Analyse a page/site against the checklist | Changes nothing; produces a report |
| `deploy` | Publish ready files | No design changes |
| `repair` | Fix one concrete defect | No scope creep |

Only `build` may run the interactive brief, and only for information that is actually missing (see `references/workflow.md`).

## Global rules (apply to every build)

1. **Language mirroring** — conversation, summaries and page copy in the user's language (Polish user → Polish). Code comments stay in English. UI messages in the page's `lang`.
2. **Default output** — one `index.html` (≤ 5 MB; CSS in `<style>`, JS inline before `</body>`). It is *one file*, not necessarily self-contained: if it uses external fonts/images, say so. Multi-file only for real local assets or an explicit user need (≤ 300 files, ≤ 10 MB/file, ≤ 20 MB total); path rules depend on the delivery method (`hostilo-deployment.md` §3).
3. **No build step** — vanilla HTML/CSS/JS; no frameworks, bundlers or npm dependencies unless explicitly requested.
4. **Static-host safe** — no server code. Forms follow `hostilo-deployment.md` §5 exactly (`https://hostilo.app/api_form.php`, hidden `site_token`, honeypot `_honey`); **no token → no active form**. Never collect passwords or payment data.
5. **Progressive enhancement** — content, navigation and forms work without JavaScript.
6. **One aesthetic per project** — record it in an HTML comment (direction, palette hexes, type pairing, signature element). The industry map is a suggestion; the brief wins.
7. **Never lazy-load the LCP element** — hero image eager, preloaded, `fetchpriority="high"`.
8. **Never hard-code the site URL** — use `{{SITE_URL}}` until Hostilo returns the real URL; none may remain at acceptance.
9. **One page by default** — sub-page routing, root `sitemap.xml`/`robots.txt`/404 are not documented on Hostilo; use anchor navigation unless the user asks otherwise and accepts the caveats.
10. **Writes need confirmation** — before creating, overwriting or restoring a Hostilo site, state site, new/update, mode and scope, and wait for a go-ahead. History is a safety net, not consent.
11. **No secrets in output** — never an `hk_…` key in HTML/JS/ZIP/repo; the form `site_token` is not a management key.
12. **Content integrity** — never invent testimonials, clients, certificates, awards, statistics, prices or results; use marked placeholders and list them as open items.
13. **Honest QA** — report PASS / FAIL / NOT RUN / N/A with method and environment. Do not claim Lighthouse scores, WCAG conformance or a working form that was not tested.
14. **Refuse phishing-style pages** — brand/bank impersonation, credential or payment collection.

## Process (`build` mode)

### Step 1 — Brief
- **Detailed brief given** → restate assumptions in one short message, then build.
- **Missing information** → ask only what is missing, one question at a time (`references/workflow.md`; goal, audience and CTA before style).
- Check the delivery path (`hostilo-deployment.md` §2): if the brief matches a Hostilo template and the user values speed, offer it once.

### Step 2 — Design plan (before ANY code)
Read `references/design-directions.md`. Decide internally (present only the conclusion): direction (suggested by the industry map, justified in one sentence), palette (4–6 named hexes, contrast-checked per theme), type (**max 2 families**; never Inter/Roboto/Arial as the design voice), layout concept, one signature element. Dark mode and animation only if the brief justifies them. Self-critique against the banned AI-default looks.

### Step 3 — Build
Follow the code foundations exactly, filling placeholders from the plan:
- `references/foundation-html-seo.md` — `<head>`, CSP (only real integrations), SEO meta, JSON-LD (real data only), nav skeleton.
- `references/css-system.md` — `@layer`, tokens (defaults in `:root`), components, forms, container queries, motion, images, fonts.
- `references/javascript.md` — safe init, motion helper, menu (collapses only after init), reveal, anchors, form enhancements (native POST default).

### Step 4 — Publish / package
Read `references/hostilo-deployment.md`: delivery path, path rules, URLs, forms, `deploy-mcp` / `deploy-rest`, confirmation rule, two-level verification (stored vs live), plans/limits for the handoff. Without a connector: hand over `index.html` or a ZIP with the open-items list.

### Step 5 — QA
Run `references/qa-checklist.md`; when code execution exists, run `python scripts/check_site.py <files…>` and include its output. Fix FAILs, report NOT RUN honestly. Finish with the test report and open items.

## Hard technical invariants
- `width` + `height` on every `<img>`; never `aspect-ratio: attr()`.
- Image chain AVIF → WebP → JPG in `<picture>`; content images < 100 KB, hero < 150 KB.
- Header-only directives (`X-Frame-Options`, `Permissions-Policy`, HSTS, `frame-ancestors`, `X-Content-Type-Options`) never go in `<meta>`.
- JSON-LD reflects visible content only; `WebSite` + `WebPage` + `Organization` (company) or `Person` (individual); `FAQPage` only with a visible FAQ, verbatim; no invented dates/phones/profiles; no ranking or citation promises.
- Forms: `<label>` + `autocomplete`/`inputmode`, honeypot `_honey`, `role="status"`, native POST works without JS; no auto-resubmit; never "sent" without confirmation.
- CSS starts with `@layer reset, tokens, base, components, utilities;` once; container queries for components; `prefers-reduced-motion` respected in CSS **and** JS.
- Touch targets ≥ 44×44 px, skip link, visible `:focus-visible`, contrast checked per theme.
- Multi-file: no root-relative asset paths; `url()` in external CSS via `../`; never rely on rewriting of `srcset`, `imagesrcset`, preload, OG or CSS `url()` without verifying.
- Optional neutral AI note in the footer (e.g. "Strona powstała z wykorzystaniem narzędzi AI."); **no** "compliant with EU AI Act" claims.
- No third-party analytics by default (Hostilo has cookieless stats).

## Reference files

| File | Read when |
|---|---|
| `references/workflow.md` | Brief is incomplete (adaptive question script) |
| `references/design-directions.md` | `build` — before coding |
| `references/foundation-html-seo.md` | Building the `<head>`, nav skeleton, JSON-LD |
| `references/css-system.md` | Writing any CSS |
| `references/javascript.md` | Writing any JS |
| `references/hostilo-deployment.md` | Always for forms, paths, URLs, publishing, handoff |
| `references/qa-checklist.md` | Before delivery; also for `audit` |
| `scripts/check_site.py` | Pre-publication scan (stdlib only) |
| `CHANGELOG.md` | What changed, date of last Hostilo verification |
