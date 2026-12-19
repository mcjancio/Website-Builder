#!/usr/bin/env python3
"""Pre-publication scan for pages produced with the website-builder-2026 skill (stdlib only).

Usage:  python scripts/check_site.py [--draft] <file-or-dir> [<file-or-dir> ...]
  --draft   placeholders ({{SITE_URL}}, {{HOSTILO_SITE_TOKEN}}, TODO...) are reported as WARN instead of FAIL
A directory is treated as the delivery set: file types and Hostilo upload limits are checked too.
Vendored libraries (libs/, vendor/, *.min.js) are scanned for secrets only.
Exit code 1 when any FAIL is reported. This checks static properties only — it does NOT replace a browser test,
Lighthouse or a screen-reader pass (report those as NOT RUN if you did not do them)."""
import re, sys, pathlib
from html.parser import HTMLParser

PLACEHOLDERS = [r"\{\{\s*[A-Z_]+\s*\}\}", r"\bFORM_ID\b", r"\bTODO\b", r"example\.(com|org)", r"\[Company", r"\[UNIQUE_", r"lorem ipsum", r"\[\+48 \.\.\.\]"]
SECRETS = [r"\bhk_[A-Za-z0-9]{8,}", r"\bsk-[A-Za-z0-9]{16,}", r"Bearer\s+[A-Za-z0-9._-]{16,}", r"\bAKIA[0-9A-Z]{16}\b"]
SKIP_SCHEMES = ("http:", "https:", "mailto:", "tel:", "data:", "javascript:", "sms:", "//")
INPUT_NO_LABEL = {"hidden", "submit", "button", "reset", "image"}
# Hostilo upload types per the publish_files schema (2026-12-19): html, css, js, json, images, fonts, txt, md, xml, pdf
ALLOWED_EXT = {".html", ".htm", ".css", ".js", ".mjs", ".json", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".svg", ".ico",
               ".woff", ".woff2", ".ttf", ".otf", ".txt", ".md", ".xml", ".pdf"}
LIMITS = {"files": 300, "file_mb": 10, "total_mb": 20, "single_html_mb": 5}
MOTION = re.compile(r"@keyframes|animation\s*:|requestAnimationFrame|\.animate\(|scroll-behavior\s*:\s*smooth")


def is_vendor(path):
    parts = {x.lower() for x in path.parts}
    return bool(parts & {"libs", "vendor", "node_modules"}) or path.name.lower().endswith(".min.js")


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids, self.dup_ids, self.fors, self.refs, self.anchors = {}, [], [], [], []
        self.forms, self.cur_form, self.controls = [], None, []
        self.imgs_missing_size, self.lang, self.in_style, self.style_text, self.metas = [], None, False, [], []
        self._label_depth = 0
        self.canvases, self.scripts, self.fallback = [], [], False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html": self.lang = a.get("lang")
        if tag == "style": self.in_style = True
        if tag == "meta": self.metas.append(a)
        if "id" in a:
            if a["id"] in self.ids: self.dup_ids.append(a["id"])
            self.ids[a["id"]] = tag
        if tag == "label":
            self._label_depth += 1
            if "for" in a: self.fors.append(a["for"])
        if tag == "form":
            self.cur_form = {"attrs": a, "inputs": []}; self.forms.append(self.cur_form)
        if tag in ("input", "textarea", "select"):
            t = a.get("type", "text" if tag == "input" else tag).lower()
            if self.cur_form is not None: self.cur_form["inputs"].append((tag, t, a))
            if t not in INPUT_NO_LABEL:
                self.controls.append((a, self._label_depth > 0))
        if tag == "canvas": self.canvases.append(a)
        if tag == "script" and a.get("src"): self.scripts.append(a["src"])
        if "fallback" in (a.get("class") or "") + " " + (a.get("id") or "") or tag == "noscript": self.fallback = True
        if tag == "img":
            if not (a.get("width") and a.get("height")): self.imgs_missing_size.append(a.get("src", "?"))
        for key in ("src", "href", "poster", "data-src", "data-href"):
            if key in a and a[key] is not None:
                self.refs.append((tag, key, a[key]))
        for key in ("srcset", "imagesrcset"):
            if key in a and a[key]:
                for part in a[key].split(","):
                    u = part.strip().split(" ")[0]
                    if u: self.refs.append((tag, key, u))
        if tag == "a" and a.get("href", "").startswith("#") and len(a["href"]) > 1:
            self.anchors.append(a["href"][1:])

    def handle_endtag(self, tag):
        if tag == "style": self.in_style = False
        if tag == "label": self._label_depth = max(0, self._label_depth - 1)
        if tag == "form": self.cur_form = None

    def handle_data(self, data):
        if self.in_style: self.style_text.append(data)


def check_file(path, root_dirs, draft, out):
    text = path.read_text(encoding="utf-8", errors="replace")
    name = str(path)
    def rep(level, cid, msg): out.append((level, cid, f"{name}: {msg}"))

    # --- text-level checks (html, css, js)
    if is_vendor(path):
        for pat in SECRETS:
            if re.search(pat, text): rep("FAIL", "C03-secret", f"possible secret matches /{pat}/")
        return
    if path.suffix.lower() in (".js", ".mjs"):
        for m in re.finditer(r"""(?:import\s*\(?|from)\s*['"](https?:)?//([^'"/]+)""", text):
            rep("WARN", "C12-cdn", f"module imported from {m.group(2)}: vendor a pinned copy under libs/ (CSP, privacy, stability)")
    for pat in PLACEHOLDERS:
        for m in re.finditer(pat, text, flags=re.I):
            rep("WARN" if draft else "FAIL", "C01-placeholder", f"leftover placeholder `{m.group(0)}`")
    for pat in SECRETS:
        if re.search(pat, text): rep("FAIL", "C03-secret", f"possible secret matches /{pat}/")
    if "/api/forms/" in text: rep("FAIL", "C02-obsolete-endpoint", "obsolete form endpoint /api/forms/… (use https://hostilo.app/api_form.php)")
    if re.search(r"Compliant with EU AI Act", text, re.I): rep("FAIL", "C08-ai-act-claim", "remove 'compliant with EU AI Act' claim; use a neutral AI note")
    if re.search(r'http-equiv=["\']X-Content-Type-Options', text, re.I): rep("FAIL", "C08-meta-header", "X-Content-Type-Options is header-only; remove the <meta>")
    if "assets/assets/" in text: rep("FAIL", "C04-double-assets", "double prefix assets/assets/")

    if path.suffix.lower() not in (".html", ".htm"):
        if path.suffix.lower() == ".css":
            for m in re.finditer(r"url\(\s*['\"]?([^'\")]+)", text):
                check_ref(path, "css", "url()", m.group(1), root_dirs, rep)
        return
    p = Page(); p.feed(text)
    css_inline = "\n".join(p.style_text)
    for m in re.finditer(r"url\(\s*['\"]?([^'\")]+)", css_inline):
        check_ref(path, "style", "url()", m.group(1), root_dirs, rep)
    for tag, key, u in p.refs:
        check_ref(path, tag, key, u, root_dirs, rep)
    if not p.lang: rep("FAIL", "C06-lang", "<html lang> missing")
    for s in p.scripts:
        if re.match(r"(https?:)?//", s): rep("WARN", "C12-cdn", f"third-party script {s}: vendor a pinned copy or add it to the CSP knowingly")
    for c in p.canvases:
        if not (c.get("aria-label") or c.get("aria-labelledby") or c.get("aria-hidden") == "true"):
            rep("FAIL", "C11-canvas-label", f"<canvas id={c.get('id')}> needs role=img + aria-label, or aria-hidden=true when text carries the content")
    if p.canvases and not p.fallback:
        rep("WARN", "C11-canvas-fallback", "canvas without a visible fallback (element with class/id 'fallback' or <noscript>) for no-JS/no-WebGL")
    if re.search(r'\sstyle=["\']', text) and re.search(r"style-src[^;\"]*'self'", text) and "'unsafe-inline'" not in text:
        rep("WARN", "C12-csp-inline-style", "style=\"…\" attributes are blocked by the page's CSP style-src; use classes")
    for i in p.dup_ids: rep("FAIL", "C05-dup-id", f"duplicate id `{i}`")
    for a in p.anchors:
        if a not in p.ids: rep("FAIL", "C05-anchor", f"#{a} has no target id")
    for f in p.fors:
        if f not in p.ids: rep("FAIL", "C05-label-for", f"label for=`{f}` has no control")
    for a, wrapped in p.controls:
        has = wrapped or a.get("aria-label") or a.get("aria-labelledby") or (a.get("id") in p.fors)
        if not has: rep("FAIL", "C05-no-label", f"form control name=`{a.get('name')}` has no label")
    for src in p.imgs_missing_size: rep("WARN", "C10-img-size", f"<img src={src}> lacks width/height (CLS)")
    if not any(m.get("name") == "viewport" for m in p.metas): rep("WARN", "C10-viewport", "viewport meta missing")
    if not re.search(r'rel=["\']canonical["\']', text): rep("WARN", "C09-canonical", "canonical link missing")
    # lang vs content heuristic
    plain = re.sub(r"<[^>]+>", " ", text)
    pl_chars = len(re.findall(r"[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]", plain))
    if p.lang and p.lang.lower().startswith("en") and pl_chars > 15: rep("WARN", "C06-lang-mismatch", "lang=en but the text contains many Polish characters")
    if p.lang and p.lang.lower().startswith("pl") and pl_chars == 0 and len(plain) > 1500: rep("WARN", "C06-lang-mismatch", "lang=pl but no Polish characters found")

    # --- forms
    for f in p.forms:
        a = f["attrs"]; action = (a.get("action") or "").strip(); method = (a.get("method") or "get").lower()
        if action in ("", "#"): rep("FAIL", "C02-inert-form", f"form with action=`{action}` looks active but sends nothing; remove it or configure the Hostilo form")
        if "hostilo.app" in action:
            if not action.rstrip("/").endswith("/api_form.php"): rep("FAIL", "C02-endpoint", f"Hostilo form action must be https://hostilo.app/api_form.php (got {action})")
            if method != "post": rep("FAIL", "C02-method", "Hostilo form must use method=POST")
            tok = [i for i in f["inputs"] if i[2].get("name") == "site_token"]
            if not tok: rep("FAIL", "C02-no-token", "hidden site_token input missing")
            elif not (tok[0][2].get("value") or "").strip(): rep("FAIL", "C02-empty-token", "site_token is empty")
            if not any(i[2].get("name") == "_honey" for i in f["inputs"]): rep("FAIL", "C02-no-honey", "honeypot input name=_honey missing")
        for tag, t, ia in f["inputs"]:
            if t in ("password",) or ia.get("autocomplete", "").startswith(("cc-", "current-password", "new-password")):
                rep("FAIL", "C02-sensitive-field", f"forbidden field type/autocomplete ({t}/{ia.get('autocomplete')}) — no credentials or payment data")
        if any(i[2].get("name") == "website" for i in f["inputs"]): rep("FAIL", "C02-old-honeypot", "old honeypot name=website; use _honey")


def check_ref(path, tag, key, u, root_dirs, rep):
    u = u.strip()
    if not u or "{{" in u or u.startswith(("#", "%23")) or u.startswith(SKIP_SCHEMES) or u.startswith("?"):
        return
    if u.startswith("/"):
        if tag == "a":                          # navigation links to the site root/paths are not assets
            return
        rep("FAIL", "C04-root-relative", f"root-relative asset path `{u}` (Hostilo does not rewrite it)")
        return
    clean = u.split("#")[0].split("?")[0]
    if not clean or tag == "a" and clean.endswith("/"):
        return
    base = path.parent
    cands = [base / clean] + [d / clean for d in root_dirs]
    if clean.startswith("assets/"):               # manual-upload layout: assets/<path> maps to <path> in the source tree
        cands += [base / clean[7:]] + [d / clean[7:] for d in root_dirs]
    if not any(c.exists() for c in cands):
        rep("FAIL", "C04-missing-asset", f"{tag} {key} -> `{u}` not found in the delivery set")


def main(argv):
    draft = "--draft" in argv
    targets = [pathlib.Path(a) for a in argv if not a.startswith("--")]
    if not targets: print(__doc__); return 2
    files, roots = [], []
    for t in targets:
        if t.is_dir():
            roots.append(t); files += [p for p in t.rglob("*") if p.suffix.lower() in (".html", ".htm", ".css", ".js", ".mjs")]
        elif t.exists(): files.append(t); roots.append(t.parent)
        else: print(f"FAIL C00-missing-input {t}: not found"); return 1
    out = []
    for f in sorted(set(files)): check_file(f, roots, draft, out)
    # --- delivery-set checks
    code = [f for f in set(files) if not is_vendor(f)]
    texts = {f: f.read_text(encoding="utf-8", errors="replace") for f in code}
    if any(MOTION.search(t) for t in texts.values()) and not any("prefers-reduced-motion" in t for t in texts.values()):
        out.append(("FAIL", "C13-reduced-motion", "animation/motion found but no prefers-reduced-motion handling anywhere in the delivery set"))
    for d in [t for t in targets if t.is_dir()]:
        every = [p for p in d.rglob("*") if p.is_file() and not any(x.startswith(".") for x in p.relative_to(d).parts)]
        for p in every:
            if p.suffix.lower() not in ALLOWED_EXT:
                out.append(("FAIL", "C14-filetype", f"{p}: type {p.suffix or '(none)'} is not accepted by Hostilo uploads (no .glb/.hdr/.wasm…; generate in JS or convert)"))
            elif p.stat().st_size > LIMITS["file_mb"] * 2**20:
                out.append(("FAIL", "C14-file-size", f"{p}: {p.stat().st_size / 2**20:.1f} MB > {LIMITS['file_mb']} MB per file"))
        total = sum(p.stat().st_size for p in every)
        if len(every) > LIMITS["files"]: out.append(("FAIL", "C14-file-count", f"{d}: {len(every)} files > {LIMITS['files']}"))
        if total > LIMITS["total_mb"] * 2**20: out.append(("FAIL", "C14-total-size", f"{d}: {total / 2**20:.1f} MB > {LIMITS['total_mb']} MB total"))
    for f in set(files):
        if f.suffix.lower() in (".html", ".htm") and len(files) == 1 and f.stat().st_size > LIMITS["single_html_mb"] * 2**20:
            out.append(("FAIL", "C14-single-file", f"{f}: single-file page over {LIMITS['single_html_mb']} MB"))
    for level, cid, msg in out: print(f"{level} {cid} {msg}")
    fails = sum(1 for o in out if o[0] == "FAIL"); warns = sum(1 for o in out if o[0] == "WARN")
    print(f"\nSUMMARY: {len(set(files))} file(s), {fails} FAIL, {warns} WARN"
          + ("" if fails else " — static checks passed; browser/Lighthouse/screen-reader checks are still NOT RUN unless you ran them"))
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
