# Changelog — website-builder-2026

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
