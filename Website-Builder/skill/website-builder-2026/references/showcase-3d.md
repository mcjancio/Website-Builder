# Showcase Mode (3D / WebGL product stories)

## 🎥 §17. SHOWCASE MODE — 3D PRODUCT STORY (v2.3, opt-in)

Mode `showcase` is for pages whose **main point is an interactive 3D object**: a product story, a concept, a portfolio piece, an object the visitor turns, opens and configures. It is opt-in: use it only when the user asks for 3D/WebGL, a "premium product experience", a configurator or similar. A normal business page stays in `build`. All global rules still apply. The exceptions below are the only ones.

Working reference: `examples/showcase-watch/` in the skill repository. It is a fictional skeleton watch, "ZORZA Nº 1 Tourbillon Volant": a procedural Three.js model (lathe case, extruded gears with crossed-out spokes, spiral springs, a flying tourbillon with an oscillating balance), hands showing the visitor's local time, a scroll story, a 9-layer exploded view, winding with a power-reserve indicator, a technical-drawing mode, a configurator with GLB export, an accessible full-screen menu and an SVG fallback.

---

### 1. When to use it — and when not

| Use `showcase` | Stay in `build` |
|---|---|
| The object *is* the message (product, prototype, concept) | The goal is leads, bookings, information |
| User asks for 3D, WebGL, configurator, "Apple-style" product story | User wants "something modern" or "with animations" |
| Audience on desktop/modern mobile, impression matters | Audience on old phones / slow networks is critical |

Before building, tell the user plainly what it costs. Expect about 150–250 KB gzip of JS for the 3D engine and a heavier first load than a normal page. The page needs a browser smoke test before it can be called done. Offer the lighter alternative (static renders + CSS motion) once.

### 2. Content integrity for concepts

- A product that does not exist is fine **only if it is labelled**: visible text such as "Koncept / projekt fikcyjny — produkt nie jest w sprzedaży" in the hero or footer. Use no `Product`/`Offer` JSON-LD, no prices, no "buy" buttons, no reviews and no ratings.
- A real product: specs, prices and claims come from the user. Anything unknown is a marked placeholder (global rule 12 still holds).
- Never imitate a real brand's name, logo, model names or trade dress. "Inspired by analogue compacts" is fine. "A Leica-like page" with their wordmark is not.

### 3. Files and libraries (exception to global rules 2–3)

Showcase is **always multi-file**:

```
index.html
css/site.css
js/app.js            ← type="module"; imports ../libs/… (module-relative)
libs/three.bundle.min.js + libs/LICENSE-three.txt
fonts/*.woff2 + OFL licence files
img/fallback.svg, img/favicon.svg
```

- **Vendored, pinned, minified library, no CDN.** A CDN adds a third-party origin to the CSP and a privacy question, and the page breaks when the CDN changes. Build the bundle **once**, outside the site, from a pinned version, exporting only what the page uses:

```bash
# one-time vendor step (not a site build step): three@<pinned>, named exports only
npm i three@0.187.0 esbuild
printf '%s\n' "export { WebGLRenderer, Scene, PerspectiveCamera, Mesh /* …only what you use */ } from 'three';" \
  "export { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';" > entry.js
npx esbuild entry.js --bundle --format=esm --minify --outfile=libs/three.bundle.min.js
cp node_modules/three/LICENSE libs/LICENSE-three.txt
```

  `export *` costs about 200 KB more. The npm package has no minified builds of its own. The site itself still has no build step: `index.html` loads `js/app.js` directly.
- **Module paths:** `import … from '../libs/three.bundle.min.js'` resolves relative to `js/app.js`, not to the page. This survives Hostilo's rewrite of `index.html` links into `assets/`. Verify on the live URL anyway (`hostilo-deployment.md` §3).
- **Hostilo upload types** (`publish_files` schema 2026-12-19): html, css, js, json, images, fonts, txt, md, xml, pdf. **No `.glb`, `.gltf`, `.bin`, `.hdr`, `.exr`, `.ktx2`, `.wasm`**. Therefore:
  - build the model **procedurally** in JS (primitives, `RoundedBoxGeometry`, `TubeGeometry`, `LatheGeometry`). Or, if the user supplies a model and the schema really accepts it, check first. Never assume;
  - textures: procedural `CanvasTexture` (noise, leather grain, film) or small WebP/AVIF images;
  - lighting: `RoomEnvironment` + `PMREMGenerator`, with no HDR file.
- Self-host fonts (woff2 + licence). Max 2 families still applies.
- CSP stays strict (on Hostilo relax only what the host injects: see §13 "Injected markup"). `script-src 'self'`, `style-src 'self'`, `img-src 'self' data: blob:` (blob for downloads/textures). **No inline `style=""`**: state goes in classes or attribute selectors, e.g. swatch colour via `input[value="kobalt"] + .swatch__dot`.

### 4. Stage and story architecture

- **One fixed `<canvas>`** behind the content (`position: fixed; inset: 0; z-index: 0`). The story sections scroll over it, and each chapter maps to a **pose**: camera position, model rotation, explode amount, highlight. Portrait screens get adapted poses (camera pulled back, object above the text); a close-up may need its own portrait value (`ny` in the reference) instead of the generic offset.
- **State is a pure function** of scroll position + user toggles. Then scrolling up and down, deep links (`#mechanizm`) and resize all land in the same state. There are no timeline side-effects to undo.
- **No scroll-jacking**: never `preventDefault` on wheel/touch, no forced snapping, and native scroll speed. Text panels must not sit over the model's focal area on mobile.
- **Damping, not tweens**: `current += (target - current) * (1 - Math.exp(-dt * k))`, frame-rate independent. With reduced motion, snap (`k = Infinity`).
- **Render on demand**: render only while values are still moving or the user drags. Stop when the tab is hidden (`visibilitychange`) and when the canvas is off-screen. Exception: when motion *is* the content (a running mechanism), animate continuously but throttle to ~30 fps while the camera is still, pause when hidden, and freeze it under reduced motion (information such as the time still updates, e.g. once a minute).
- **Exploded views**: put each layer in its own `Group` with a base offset and an explode offset; hide parts that would cover the stack (straps) while exploded; pick a camera angle where the layers separate on screen (looking down the explode axis at ~20–30° elevation).
- **Adaptive quality**: measure real frame gaps (rAF intervals, not CPU time around `render()`). If frames are slow, lower the pixel ratio step by step down to 1. If they are still slow, stop the continuous animation and snap the camera (like reduced motion). The page must stay responsive. A software renderer (SwiftShader in test sandboxes) is exactly such a slow device.
- **Device budget**: `renderer.setPixelRatio(Math.min(devicePixelRatio, isNarrow ? 1.5 : 1.75))`, antialias on, shadows off or baked. Keep it to one light rig + environment.

```javascript
// pose blending: target is computed from scroll, current eases towards it
const chapters = [...document.querySelectorAll('[data-pose]')];
function scrollTarget(poses) {
  const mid = innerHeight * 0.5;
  let i = 0;
  chapters.forEach((el, n) => { if (el.getBoundingClientRect().top < mid) i = n; });
  const el = chapters[i], next = chapters[Math.min(i + 1, chapters.length - 1)];
  const r = el.getBoundingClientRect();
  const t = Math.min(1, Math.max(0, (mid - r.top) / Math.max(1, r.height)));
  const a = poses[el.dataset.pose], b = poses[next.dataset.pose];
  return Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + (b[k] - a[k]) * t * t * (3 - 2 * t)]));
}
function damp(current, target, dt, reduced, k = 5.5) {
  const f = reduced ? 1 : 1 - Math.exp(-dt * k);
  let moving = false;
  for (const key of Object.keys(target)) {
    current[key] += (target[key] - current[key]) * f;
    if (Math.abs(target[key] - current[key]) > 1e-4) moving = true;
  }
  return moving;            // false → stop requesting frames
}
export { scrollTarget, damp };
```

### 5. Interaction patterns

- **Drag to rotate** with pointer events (`pointerdown/move/up` + `setPointerCapture`) and `touch-action: pan-y` on the canvas, so vertical scroll still works on phones. Pair it with the **keyboard**: the canvas wrapper gets `tabindex="0"`, arrow keys rotate, and a visible hint names both.
- **Toggles** (explode, open door, technical drawing) are `<button aria-pressed>` with changing label text. They are not checkboxes painted as switches.
- **Part highlight**: a spec list of `<button data-part>`. Hover/focus outlines the part in 3D and click pins it. The text spec stays complete without the 3D.
- **Views** (front/top/back) are buttons that set a pose override. Scrolling clears it.
- **Configurator**: native radio groups (`<fieldset><legend>`) in a `<form>` that works as plain HTML. JS adds live preview, a text summary in `role="status"`, **persistence** (URL query via `history.replaceState` for sharing + `sessionStorage`, both wrapped in try/catch, values validated against a whitelist) and **Reset** to defaults.
- **Export of the configured model** (optional, nice for concept/portfolio): `GLTFExporter.parseAsync(clone, { binary: true })` → `Blob` → `<a download>`. Export a clean clone with original materials, helper outlines removed and a neutral transform. **Do not keep object references in `userData`**: `clone()` deep-copies it through JSON, and GLTFExporter writes it into the file. Keep them in a `WeakMap`. Disable the button while exporting and report success or failure in text.

### 6. Accessibility and resilience

- The canvas is decoration plus enhancement. Give the wrapper `role="img"` with an `aria-label` describing the object and current state (update it on big changes), or `aria-hidden="true"` if the text already says everything. **All information also exists as text.**
- **Fallback chain**: no JS or no WebGL or init error → a static SVG/WebP illustration of the object, visible by default and hidden only after a successful first frame (`.has-webgl`). Controls that need JS carry `data-js-only hidden` and are revealed by JS.
- **Full-screen menu**: in-flow anchor list without JS. With JS: `role="dialog"`, `aria-modal="true"`, focus moves to the first link **when it opens** (switch `visibility` instantly on open, delay it only on close, or focus fails), focus trap, **Escape handled on `document`** (a mouse click can leave focus on `<body>`), `inert` on the page behind it, and focus returns to the toggle on close. Hover/focus previews may change the pose but never navigate.
- **Reduced motion**: no auto-rotation, no idle animation, poses snap, and the explode/door states still work (as instant changes).
- Wrap every init in `safeInit` (`javascript.md`). A failed configurator must not kill the menu.
- WebGL context loss: listen to `webglcontextlost` and show the fallback.

### 7. Performance budgets (targets, report honestly)

| Item | Budget |
|---|---|
| JS (engine + app), gzip | ≤ 250 KB (reference: ≈ 161 KB engine + ≈ 12 KB app) |
| Fonts | ≤ 2 families, woff2, subset (latin + latin-ext) ≈ ≤ 130 KB |
| First render | Hero text and fallback visible before JS; canvas fades in |
| LCP element | The hero **heading** or fallback image, never the canvas |
| CLS | 0 from the stage (fixed, full-viewport) |
| Lighthouse mobile | Performance ≥ 80 is a **target**, not a promise; Accessibility, Best Practices, SEO ≥ 95 |

Never claim a score you did not measure. Without Lighthouse/PSI access, report **NOT RUN**.

### 8. Required QA for showcase

1. `python scripts/check_site.py <site-dir>`, which also flags canvas without fallback/label, CDN scripts, missing reduced-motion handling and file types Hostilo will not accept.
2. `node scripts/smoke_test.mjs <site-dir>` (needs Playwright + Chromium). It covers desktop, mobile + touch, reduced motion and JS disabled, plus console errors, failed requests, clicking every control, keyboard Tab pass and GLB download size. If Playwright is not available: **NOT RUN**, said plainly.
3. Look at the screenshots yourself: object framed, text not covering it, readable contrast over the 3D.
4. After publishing: open the live URL and check that the module, library and fonts load from `assets/…` with no 404s (two-level verification, `hostilo-deployment.md` §6).

### 9. Brief additions (ask only what is missing)

Object and its real or fictional status · 3–6 story chapters (what should the visitor *see* in each) · which interactions matter (rotate, open, explode, configure, export) · finishes/variants · tone (technical, editorial, playful) · must it work on low-end phones (if yes, recommend the lighter alternative).
