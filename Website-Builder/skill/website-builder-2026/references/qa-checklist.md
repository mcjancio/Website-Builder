# QA Checklist & Testing Tools

## ✅ §15. QA & PRE-LAUNCH CHECKLIST 2026 (v2.2)

### Test report (mandatory in the handoff)

Give **every applicable criterion** one status, with the method and environment. Never write "compliant"/"passes" for something that was not run.

| Status | Meaning |
|---|---|
| PASS | Test executed, result correct |
| FAIL | Test executed, defect found (fix it, then re-run) |
| NOT RUN | Test not executed (say why: no browser, no live URL, no consent…) |
| N/A | Criterion does not apply |

Example row: `Lighthouse mobile ≥ 95 — NOT RUN (no live URL yet)`; `Keyboard pass — PASS (manual, Chromium, no JS and with JS)`. Lighthouse targets are *targets*; a score is reported only if a measurement was made, and lab scores are labelled as lab data (not field/CrUX). Full WCAG conformance is **not** claimed from a code review — report which checks were run (axe, keyboard, contrast) and which were not. End the report with the open items.

### Automated pre-publication scan (run `scripts/check_site.py` when code execution exists; otherwise do it by hand and mark NOT RUN)
- [ ] No leftover placeholders: `{{SITE_URL}}`, `{{HOSTILO_SITE_TOKEN}}`, `FORM_ID`, `TODO`, `example.com`, `[Company`, `[UNIQUE_`, `lorem`
- [ ] No obsolete form endpoint (`/api/forms/`), no `name="website"` honeypot, no `action="#"` on a form
- [ ] Form posts to `https://hostilo.app/api_form.php` with hidden `site_token` and `_honey` honeypot (or no form at all)
- [ ] No secrets (`hk_…` keys, tokens, API keys) anywhere in HTML/JS/CSS/ZIP
- [ ] Every local `src`/`href`/CSS `url()` resolves to a file in the delivery set; no root-relative asset paths; no `assets/assets/`
- [ ] No duplicate `id`; every `#anchor` target exists; every `label[for]` matches a control; every field has a label
- [ ] `<html lang>` matches the page language; UI messages (form statuses, errors, aria-labels) in that language
- [ ] No invented testimonials, clients, certificates, statistics; sample data (phones, profiles, dates) removed
- [ ] **AI-slop scan (C15, WARN):** no generic hero/filler copy, no unsourced "10x / 10,000+ / 99.9%" stats, no "Name I., CEO" testimonials, no stock purple-to-blue gradient, no emoji feature cards, no `href="#"`/`javascript:` links, no clickable `<div>`, no `<img>` without `alt`, no empty `catch {}` or console-only "submit", no stale `© 20xx`. **C15-unedited** (≥ 4 distinct tells) = rework before delivery. Full list and fixes: `design-directions.md` §12.1

**ANTI-SLOP — human pass (a scanner cannot judge these; `design-directions.md` §12.1):**
- [ ] Read the hero aloud: could it describe a different product? → rewrite around what it does and for whom
- [ ] Delete the first sentence of each section: was anything lost? → if not, keep it deleted
- [ ] Every number and testimonial: who measured/said it, where can a reader check it? Unknown → remove
- [ ] Images at full size: no warped hands, garbled text, cloned faces; text inside images readable
- [ ] Click every link and button, submit every form — watch the network request, not the success message
- [ ] One thing on the page is deliberately prominent; not every block is the same card

**CRITICAL (must be ✓):**
- [ ] **Lighthouse ≥ 95** on the LIVE URL (Performance / Accessibility / SEO / Best Practices) — report the real score or NOT RUN
- [ ] **LCP < 2.5 s** — hero preloaded, `fetchpriority="high"`, AVIF, NOT lazy-loaded
- [ ] **CLS < 0.1** — `width`/`height` attributes on every `<img>` (never the `attr()` hack), `aspect-ratio` on embeds, `scrollbar-gutter: stable`
- [ ] **INP < 200 ms** — JS deferred, no long tasks, explicit transition properties (no `transition: all` on hot paths)
- [ ] **CSP present and tested** — allow-list contains only integrations the page actually uses; no header-only directives in `<meta>` (including `X-Content-Type-Options`)
- [ ] **Fonts**: max 2 families, preloaded, `font-display: swap`, subset (latin-ext for Polish); self-hosted in multi-file mode

**SEO & AI SEARCH:**
- [ ] `<link rel="canonical">` present
- [ ] `robots` meta with `max-image-preview:large`
- [ ] `author` / `creator` / `publisher` meta; `article:published_time` + `modified_time` on content pages
- [ ] Full OG set incl. `og:site_name`, `og:locale`, `og:image:alt` + Twitter card
- [ ] **Schema pack validated** in Google Rich Results Test: Organization + WebSite + WebPage, FAQPage if FAQ exists, BreadcrumbList if multi-page
- [ ] FAQ schema text matches visible FAQ verbatim
- [ ] Headings phrased as user questions where natural (AEO)
- [ ] `sitemap.xml` / `robots.txt` only if the platform is confirmed to serve them at the site root (not promised on Hostilo); structured data matches visible content only; no invented dates, phones or profiles
- [ ] Neutral AI note in the footer **if** the user wants it (no compliance claim); consent mechanism only if non-essential cookies/trackers are actually present

**ACCESSIBILITY (WCAG 2.2 AA):**
- [ ] Keyboard: Tab through the whole page; **Escape closes** the mobile menu and overlays
- [ ] `aria-expanded` + `aria-controls` on every toggle, state synced by JS
- [ ] Focus visible (≥ 2px ring); focus moves with smooth-scroll anchors; focus returns to trigger on close
- [ ] Contrast ≥ 4.5:1 (normal text), ≥ 3:1 (large text/UI) — verified per theme
- [ ] Touch targets ≥ 44×44 px · all images have `alt` · all fields have `<label>`
- [ ] `prefers-reduced-motion` respected — including view transitions
- [ ] Page and navigation usable with **JavaScript disabled** (links visible, content visible, form submits natively)
- [ ] Menu collapses only after JS initialised; resets on viewport resize; Escape closes it
- [ ] Screen reader pass (NVDA/VoiceOver) — or NOT RUN; form status announced via `role="status"`
- [ ] `lang` and `dir` correct for the page language

**MODERN CSS/UX (v2.0):**
- [ ] `@layer` order declared once at the top; no specificity wars
- [ ] `color-scheme` set in meta AND per theme — native inputs match dark mode
- [ ] `theme-color` meta for both schemes
- [ ] Container queries on reusable components; media queries only for scaffolding
- [ ] View transitions degrade gracefully (feature-detected)
- [ ] `text-wrap: balance` on headings; `:target { scroll-margin-top }` under sticky header

**FORMS:**
- [ ] `autocomplete` on every relevant field (+ `inputmode`)
- [ ] Honeypot present; AJAX submit with native-POST fallback; works without JS
- [ ] Form per `hostilo-deployment.md` §5: template form, or Hostilo form with the site's real `site_token`; **no token → no form**, e-mail/phone shown instead and reported
- [ ] Native POST by default; AJAX only if explicitly enabled and confirmed; no automatic re-submit; no "sent" message without real confirmation
- [ ] No password / card / PIN fields; nothing resembling a login or payment page

**MOBILE & CROSS-BROWSER:**
- [ ] Real devices: iOS Safari + Android Chrome (not just DevTools)
- [ ] Desktop: Chrome, Firefox, Safari, Edge
- [ ] AVIF fallback chain verified (AVIF → WebP → JPG)

**HOSTILO:**
- [ ] Source hierarchy respected (tool schema > Hostilo docs > site test > skill notes); discrepancies reported, not guessed
- [ ] Delivery path chosen deliberately (template vs custom; MCP vs REST vs hand-over); no argument names mixed between MCP and REST
- [ ] Write confirmed with the user: site name/id, new vs update, mode and scope (diff shown for updates)
- [ ] Single-file ≤ 5 MB, zero external CSS/JS files, fonts via Strategy B
- [ ] Multi-file ≤ 300 files / 10 MB per file / 20 MB total; relative paths **without leading slash**; `@font-face`/`url()` only in external CSS using `../`; no inline `<style>` relying on rewriting
- [ ] `dry_run` done before multi-file publish; existing site published with `expected_version`
- [ ] `{{SITE_URL}}` placeholders all replaced with the URL returned by Hostilo (canonical, og:url, og:image, twitter:image, JSON-LD) — or listed as open items
- [ ] No promise of `/robots.txt`, `/sitemap.xml` or sub-page URLs unless smoke-tested
- [ ] Sub-pages (if any) published via `publish_files` at clean root addresses and each live URL opened; subpage edits did not resend `index.html`
- [ ] `index_hold_until` / `noindex` from `get_site` reported to the user when present
- [ ] Custom domain only on request: DNS records from `connect_domain` shown verbatim, `check_domain` after the user set them

**SHOWCASE (mode `showcase` only — `showcase-3d.md`):**
- [ ] Fictional product visibly labelled; no prices/offers/reviews/Product JSON-LD; no real brand imitated
- [ ] Library vendored + pinned + licence file; no CDN; module-relative imports; no `.glb/.hdr/.wasm` in the delivery set
- [ ] Fallback illustration visible without JS/WebGL; canvas labelled or `aria-hidden`; all information also in text
- [ ] No scroll-jacking; reduced motion snaps poses and stops idle rotation; render loop stops when idle/hidden
- [ ] Full-screen menu: focus moves in on open, trap, Escape from anywhere, `inert` page, focus returns
- [ ] Configurator state persisted (URL + sessionStorage) and resettable; export (if any) downloads a valid file
- [ ] `smoke_test.mjs` 0 FAIL (or NOT RUN stated) and screenshots inspected; JS gzip budget reported with the measured number
- [ ] Two separate verifications reported: **stored** (`get_site` / API read-back) and **live** (public URL in a real browser; assets, nav, metadata, form). A real form submission only with the user's consent
- [ ] No `hk_…` key in any output; `site_token` is not treated as a management key
- [ ] Handoff mentions only what applies (`hostilo-deployment.md` §9): version history, plan limits relevant to the brief (sites, forms, custom domain, badge, 30-day Free inactivity), open items, unverified behaviours
- [ ] No `console.log`, no secrets/API keys in client code

---

## 🛠️ §16. TESTING TOOLS (RECOMMENDED STACK)

**Performance & CWV:** Lighthouse (DevTools) · PageSpeed Insights · WebPageTest · CrUX report
**Accessibility:** axe DevTools · WAVE · NVDA / VoiceOver · Color Contrast Analyzer (CCA)
**SEO & Schema:** Google Search Console · Rich Results Test · Schema.org Validator · Screaming Frog · Ahrefs Webmaster Tools (free)
**Images & Fonts:** Squoosh (AVIF/WebP) · `avifenc` · glyphhanger / fonttools (subsetting) · google-webfonts-helper (self-hosting)
**Cross-browser:** BrowserStack · LambdaTest · DevTools Device Mode
**Code quality:** W3C HTML/CSS validators · ESLint · Prettier
**Security:** Mozilla Observatory · securityheaders.com · SSL Labs

**Official references:** WCAG 2.2 quickref (w3.org/WAI/WCAG22/quickref) · web.dev/vitals · schema.org · MDN · Hostilo docs (hostilo.app/docs)
**Design inspiration (anti-slop):** Awwwards · SiteInspire · Godly · Minimal Gallery · Behance

---

