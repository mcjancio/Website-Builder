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
}
fail = 0
def run(*args):
    p = subprocess.run([sys.executable, str(script), *args], capture_output=True, text=True)
    return p.returncode, p.stdout
def check(name, ok, detail=""):
    global fail
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else f"  {detail}"))
    fail += 0 if ok else 1
def with_fixture(html, *flags):
    with tempfile.TemporaryDirectory() as td:          # bad fixtures reuse css/ and img/ from good/
        shutil.copytree(fx / "good", td, dirs_exist_ok=True)
        (pathlib.Path(td) / "index.html").write_text(html)
        return run(*flags, td)
rc, out = run(str(fx / "good"))
check("good fixture passes with 0 FAIL", rc == 0 and " 0 FAIL" in out, out[-300:])
for name, cid in EXPECT.items():
    rc, out = with_fixture((fx / "bad" / f"{name}.html").read_text())
    check(f"bad/{name} -> {cid}", rc == 1 and cid in out, out[-250:])
rc, out = with_fixture((fx / "bad/site-url-placeholder.html").read_text(), "--draft")
check("--draft downgrades placeholders to WARN", rc == 0 and "WARN C01-placeholder" in out, out[-250:])
sys.exit(1 if fail else 0)
