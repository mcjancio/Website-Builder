#!/usr/bin/env python3
"""Regression tests for scripts/check_site.py. Run: python3 tests/run_tests.py (from Website-Builder/)."""
import subprocess, sys, pathlib, shutil, tempfile
root = pathlib.Path(__file__).resolve().parent
script = root.parent / "skill/website-builder-2026/scripts/check_site.py"
fx = root / "fixtures"
EXPECT = {  # bad fixture -> check id that must be reported
    "old-endpoint": "C02-obsolete-endpoint", "no-token": "C02-no-token", "empty-token": "C02-empty-token",
    "placeholder-token": "C01-placeholder", "inert-form": "C02-inert-form", "old-honeypot": "C02-old-honeypot",
    "no-honeypot": "C02-no-honey", "secret": "C03-secret", "site-url-placeholder": "C01-placeholder",
    "root-relative": "C04-root-relative", "missing-asset": "C04-missing-asset", "double-assets": "C04-double-assets",
    "dup-id": "C05-dup-id", "no-label": "C05-no-label", "bad-anchor": "C05-anchor", "ai-act-claim": "C08-ai-act-claim",
    "meta-header": "C08-meta-header", "password-field": "C02-sensitive-field", "no-lang": "C06-lang",
    "canvas-no-label": "C11-canvas-label", "motion-no-reduced": "C13-reduced-motion",
}
WARN_EXPECT = {"cdn-script": "C12-cdn"}   # reported, but does not fail the scan
fail = 0
def run(*args):
    p = subprocess.run([sys.executable, str(script), *args], capture_output=True, text=True)
    return p.returncode, p.stdout
def check(name, ok, detail=""):
    global fail
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else f"  {detail}"))
    fail += 0 if ok else 1
def with_fixture(html, *flags, extra=None):
    with tempfile.TemporaryDirectory() as td:          # bad fixtures reuse css/ and img/ from good/
        shutil.copytree(fx / "good", td, dirs_exist_ok=True)
        (pathlib.Path(td) / "index.html").write_text(html)
        for rel, data in (extra or {}).items():
            (pathlib.Path(td) / rel).parent.mkdir(parents=True, exist_ok=True); (pathlib.Path(td) / rel).write_bytes(data)
        return run(*flags, td)
rc, out = run(str(fx / "good"))
check("good fixture passes with 0 FAIL", rc == 0 and " 0 FAIL" in out, out[-300:])
for name, cid in EXPECT.items():
    rc, out = with_fixture((fx / "bad" / f"{name}.html").read_text())
    check(f"bad/{name} -> {cid}", rc == 1 and cid in out, out[-250:])
for name, cid in WARN_EXPECT.items():
    rc, out = with_fixture((fx / "bad" / f"{name}.html").read_text())
    check(f"bad/{name} -> WARN {cid}", rc == 0 and f"WARN {cid}" in out, out[-250:])
good_html = (fx / "good/index.html").read_text()
rc, out = with_fixture(good_html, extra={"model.glb": b"glTF" + bytes(64)})
check("delivery set with .glb -> C14-filetype", rc == 1 and "C14-filetype" in out, out[-250:])
rc, out = with_fixture(good_html, extra={"js/vendor.min.js": b"// TODO lorem ipsum example.com"})
check("vendored *.min.js is not scanned for placeholders", rc == 0, out[-250:])
showcase = root.parent / "examples/showcase-watch"
if showcase.is_dir():
    rc, out = run("--draft", str(showcase))
    check("examples/showcase-watch passes (--draft: only {{SITE_URL}} WARN)", rc == 0 and " 0 FAIL" in out, out[-400:])
# --- C15 AI-slop tells (WARN only; C15-unedited when >= 4 distinct tells)
rc, out = with_fixture((fx / "bad/slop-landing.html").read_text())
for cid in ("C15-generic-copy", "C15-unsourced-stat", "C15-default-gradient", "C15-emoji-cards", "C15-anonymous-testimonial",
            "C15-clickable-div", "C15-dead-link", "C15-stale-year", "C15-empty-catch", "C15-fake-submit", "C15-unedited"):
    check(f"bad/slop-landing -> WARN {cid}", f"WARN {cid}" in out, out[-300:])
check("bad/slop-landing: slop tells alone do not FAIL the scan", rc == 0, out[-300:])
rc, out = run(str(fx / "good"))
check("good fixture has no C15 tell", "C15-" not in out, out[-300:])
honest = good_html.replace("</main>", "<p>Konsultacja 60 minut, 180 zł. Pracujemy od 2019 roku; 2 gabinety.</p><h3>Godziny</h3></main>")
rc, out = with_fixture(honest)
check("plain facts (prices, years, counts) are not slop", "C15-" not in out, out[-300:])
rc, out = with_fixture(good_html.replace("</main>", "<p>Kompleksowe rozwiązania szyte na miarę przeniosą Twój biznes na wyższy poziom.</p></main>"))
check("Polish generic copy -> WARN C15-generic-copy", "WARN C15-generic-copy" in out, out[-300:])
sim = good_html.replace("</body>", "<script>document.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); setStatus('Wysyłanie…'); setTimeout(function () { setStatus('Dziękujemy!'); }, 800); });</script></body>")
rc, out = with_fixture(sim)
check("setTimeout-only submit handler -> WARN C15-fake-submit", "WARN C15-fake-submit" in out, out[-300:])
calc = good_html.replace("</main>", '<form id="bmi"><label>Waga <input type="number" name="w"></label><button>Licz</button></form></main>')
rc, out = with_fixture(calc)
check("calculator form without contact fields is not C02-inert-form", "C02-inert-form" not in out, out[-300:])
jsform = good_html.replace("</main>", '<form id="lead"><label>E-mail <input type="email" name="email"></label><button>Wyślij</button></form><script>lead.onsubmit=e=>{e.preventDefault();fetch("https://hostilo.app/api_form.php",{method:"POST",body:new FormData(lead)})}</script></main>')
rc, out = with_fixture(jsform)
check("form sent with fetch() is not C02-inert-form", "C02-inert-form" not in out, out[-300:])
demo = good_html.replace("</main>", '<form id="d" data-demo><label>E-mail <input type="email" name="email"></label><p>Demo form: nothing is sent.</p><button>Wyślij</button></form></main>')
rc, out = with_fixture(demo)
check("labelled data-demo form is accepted", rc == 0 and "C02-" not in out, out[-300:])
rc, out = with_fixture(good_html.replace("</main>", '<form id="d" data-demo><label>E-mail <input type="email" name="email"></label><button>Wyślij</button></form></main>'))
check("unlabelled data-demo form -> C02-demo-form", rc == 1 and "C02-demo-form" in out, out[-300:])
with tempfile.TemporaryDirectory() as td:                 # --audit: downloaded live HTML without its assets
    (pathlib.Path(td) / "index.html").write_text(good_html)
    rc, out = run("--audit", td)
    check("--audit skips asset-existence checks", rc == 0 and "C04-missing-asset" not in out, out[-300:])
rc, out = with_fixture((fx / "bad/site-url-placeholder.html").read_text(), "--draft")
check("--draft downgrades placeholders to WARN", rc == 0 and "WARN C01-placeholder" in out, out[-250:])
sys.exit(1 if fail else 0)
