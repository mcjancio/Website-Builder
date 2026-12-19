#!/usr/bin/env python3
"""Single source of truth = skill/website-builder-2026/. This tool lints the skill and regenerates the distributables:
  - website-builder-2026.skill  (deterministic zip)        -> Website-Builder/ and repo root
  - master-website-builder-prompt-2026-v2.md (compiled)    -> Website-Builder/ and repo root
Usage:  python3 tools/build_dist.py            build everything
        python3 tools/build_dist.py --check    fail if committed artefacts differ from the sources or lint finds problems"""
import sys, re, zipfile, pathlib, subprocess, tempfile, shutil

HERE = pathlib.Path(__file__).resolve().parent.parent          # Website-Builder/
REPO = HERE.parent                                              # repository root
SKILL = HERE / "skill/website-builder-2026"
REFS = SKILL / "references"
ORDER = ["foundation-html-seo.md", "css-system.md", "javascript.md", "design-directions.md", "hostilo-deployment.md", "workflow.md", "qa-checklist.md", "showcase-3d.md"]
FIXED_DATE = (2026, 10, 20, 0, 0, 0)

# forbidden fragments and the only files where they may appear (as "obsolete / do not" statements)
FORBIDDEN = {
    r"/api/forms/": {"hostilo-deployment.md", "CHANGELOG.md", "check_site.py", "qa-checklist.md"},
    r'name="website"': {"hostilo-deployment.md", "CHANGELOG.md", "check_site.py", "qa-checklist.md"},
    r"Compliant with EU AI Act": {"hostilo-deployment.md", "CHANGELOG.md", "check_site.py", "SKILL.md", "qa-checklist.md"},
    r'http-equiv="X-Content-Type-Options"': {"CHANGELOG.md", "check_site.py"},
    r"action=\"#\"": {"hostilo-deployment.md", "CHANGELOG.md", "SKILL.md", "css-system.md", "check_site.py", "qa-checklist.md"},
    r"\bFORM_ID\b": {"hostilo-deployment.md", "CHANGELOG.md", "check_site.py", "qa-checklist.md"},
    r"(?:src|href|srcset)=\"/(?:fonts|img|css|js)/": set(),
}
REQUIRED_IN_FORMS = ["api_form.php", "site_token", "_honey"]


def lint():
    problems = []
    for f in sorted(SKILL.rglob("*")):
        if not f.is_file() or f.suffix not in (".md", ".py"): continue
        text = f.read_text(encoding="utf-8")
        for pat, allowed in FORBIDDEN.items():
            if re.search(pat, text) and f.name not in allowed:
                problems.append(f"{f.relative_to(HERE)}: forbidden pattern /{pat}/")
    for name in ("hostilo-deployment.md", "css-system.md"):          # form examples must be Hostilo-correct
        t = (REFS / name).read_text(encoding="utf-8")
        blocks = [b for b in re.findall(r"```html\n(.*?)```", t, re.S) if "<form" in b]
        if not blocks: problems.append(f"{name}: no form example found")
        for b in blocks:
            for need in REQUIRED_IN_FORMS:
                if need not in b: problems.append(f"{name}: form example lacks `{need}`")
    if shutil.which("node"):                                         # JS syntax of every javascript block
        for f in sorted(REFS.glob("*.md")):
            for i, block in enumerate(re.findall(r"```javascript\n(.*?)```", f.read_text(encoding="utf-8"), re.S)):
                with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False) as fh: fh.write(block); tmp = fh.name
                r = subprocess.run(["node", "--check", tmp], capture_output=True, text=True)
                if r.returncode: problems.append(f"{f.name} js block {i}: syntax error: " + r.stderr[:200])
    master_text = compile_master()                                   # section numbers used by the ChatGPT instructions
    for n in (1, 2, 11, 12, 13, 14, 15, 17):
        if not re.search(rf"§{n}\.", master_text): problems.append(f"compiled master lacks section §{n}")
    return problems


def compile_master():
    skill_md = (SKILL / "SKILL.md").read_text(encoding="utf-8")
    body = re.sub(r"^---\n.*?\n---\n", "", skill_md, flags=re.S)
    parts = ["# 🏗️ Master Website Builder Prompt 2026 (Hostilo Edition)\n",
             "> **GENERATED FILE — do not edit.** Compiled from `skill/website-builder-2026/` by `tools/build_dist.py`. "
             "Source of truth: the skill directory. Version and Hostilo verification date: see the changelog at the end.\n",
             "---\n", body.strip() + "\n"]
    refs = ORDER + sorted(p.name for p in REFS.glob("*.md") if p.name not in ORDER)
    for name in refs:
        parts.append("\n---\n\n" + (REFS / name).read_text(encoding="utf-8").strip() + "\n")
    parts.append("\n---\n\n" + (SKILL / "CHANGELOG.md").read_text(encoding="utf-8").strip() + "\n")
    return "\n".join(parts)


def build_zip(dest):
    files = sorted(p for p in SKILL.rglob("*") if p.is_file() and "__pycache__" not in p.parts and p.suffix != ".pyc")
    with zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED) as z:
        for p in files:
            zi = zipfile.ZipInfo(f"website-builder-2026/{p.relative_to(SKILL).as_posix()}", FIXED_DATE)
            zi.compress_type = zipfile.ZIP_DEFLATED; zi.external_attr = 0o644 << 16
            z.writestr(zi, p.read_bytes())


def main():
    check = "--check" in sys.argv
    problems = lint()
    for p in problems: print("LINT FAIL", p)
    master = compile_master().encode("utf-8")
    with tempfile.TemporaryDirectory() as td:
        zp = pathlib.Path(td) / "w.skill"; build_zip(zp); zbytes = zp.read_bytes()
    targets = [(HERE / "master-website-builder-prompt-2026-v2.md", master), (REPO / "master-website-builder-prompt-2026-v2.md", master),
               (HERE / "website-builder-2026.skill", zbytes), (REPO / "website-builder-2026.skill", zbytes)]
    drift = []
    for path, data in targets:
        if check:
            if not path.exists() or path.read_bytes() != data: drift.append(str(path.relative_to(REPO)))
        elif not problems:
            path.write_bytes(data); print("wrote", path.relative_to(REPO))
    if check:
        for d in drift: print("DRIFT", d)
        print("OK: artefacts match the sources" if not drift and not problems else "FAILED")
    elif problems:
        print("NOT WRITTEN: fix lint problems first")
    return 1 if (problems or drift) else 0


if __name__ == "__main__":
    sys.exit(main())
