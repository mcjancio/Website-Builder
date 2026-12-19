// NOCTU 35 — showcase reference (website-builder-2026, mode `showcase`).
// One fixed WebGL stage; every chapter maps to a pose; state is a pure function of scroll + user toggles,
// so the story is continuous in both scroll directions. Procedural model: no binary model files to host.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial,
  LineBasicMaterial, LineSegments, EdgesGeometry, CylinderGeometry, BoxGeometry, SphereGeometry, PlaneGeometry,
  TubeGeometry, CatmullRomCurve3, Vector3, Color, CanvasTexture, RepeatWrapping, PMREMGenerator, SRGBColorSpace,
  ACESFilmicToneMapping, DirectionalLight, AmbientLight, MathUtils, RoomEnvironment, GLTFExporter, RoundedBoxGeometry,
} from '../libs/three.bundle.min.js';

const root = document.documentElement;
root.classList.add('js');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = () => matchMedia('(max-width: 760px)').matches;
const safeInit = (name, fn) => { try { return fn(); } catch (err) { console.error(`[init:${name}]`, err); return null; } };
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* storage blocked */ } },
};
document.querySelectorAll('[data-js-only]').forEach((el) => { el.hidden = false; });

// ------------------------------------------------------------------ configuration state (shared everywhere)
const FINISHES = {
  body: { grafit: '#2b2d31', szalwia: '#7d8b74', piasek: '#cbb79a', kobalt: '#2f4d7a' },
  strap: { karmel: '#a5642e', czern: '#1d1d1f', oliwka: '#5b6142', wino: '#7a2c2a' },
  shutter: { miedz: '#b87333', chrom: '#c9ccd1', czerwien: '#c23b22', czern: '#222222' },
};
const NAMES = {
  body: { grafit: 'grafit', szalwia: 'szałwia', piasek: 'piasek', kobalt: 'kobalt' },
  strap: { karmel: 'karmel', czern: 'czerń', oliwka: 'oliwka', wino: 'wino' },
  shutter: { miedz: 'miedź', chrom: 'chrom', czerwien: 'czerwień', czern: 'czerń' },
};
const DEFAULTS = { body: 'grafit', strap: 'karmel', shutter: 'miedz' };
const valid = (cfg) => Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, FINISHES[k][cfg?.[k]] ? cfg[k] : DEFAULTS[k]]));
function loadConfig() {
  const q = new URLSearchParams(location.search);
  if (['body', 'strap', 'shutter'].some((k) => q.has(k))) return valid(Object.fromEntries(q));
  try { return valid(JSON.parse(store.get('noctu-cfg') || 'null')); } catch { return { ...DEFAULTS }; }
}
let config = loadConfig();
function saveConfig() {
  store.set('noctu-cfg', JSON.stringify(config));
  const url = new URL(location.href);
  Object.entries(config).forEach(([k, v]) => url.searchParams.set(k, v));
  history.replaceState(history.state, '', url);          // shareable, keeps the #hash, no reload
}

// ------------------------------------------------------------------ procedural textures (no image files)
function leatherTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {             // deterministic pebble pattern
    const x = (i * 97) % 256, y = (i * 61 + (i >> 3) * 13) % 256, r = 1 + (i % 3);
    g.fillStyle = i % 2 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.10)'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(3, 2); return t;
}
function filmTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#3a2412'; g.fillRect(0, 0, 1024, 256);
  for (let f = 0; f < 6; f++) {
    const x = f * 170 + 12; const grd = g.createLinearGradient(x, 40, x + 150, 216);
    grd.addColorStop(0, '#2a1d12'); grd.addColorStop(1, f % 2 ? '#e8a23a' : '#b5641f');
    g.fillStyle = grd; g.fillRect(x, 44, 150, 168);
  }
  g.fillStyle = '#efe8da';
  for (let x = 6; x < 1024; x += 28) { g.fillRect(x, 10, 14, 18); g.fillRect(x, 228, 14, 18); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping; return t;
}

// ------------------------------------------------------------------ model
function buildModel() {
  const M = {
    body: new MeshStandardMaterial({ color: FINISHES.body[config.body], roughness: 0.55, metalness: 0.1 }),
    leather: new MeshStandardMaterial({ color: '#1b1c1f', roughness: 0.9, bumpScale: 0.6 }),
    metal: new MeshStandardMaterial({ color: '#c9ccd1', roughness: 0.25, metalness: 1 }),
    darkMetal: new MeshStandardMaterial({ color: '#111214', roughness: 0.4, metalness: 0.8 }),
    shutter: new MeshStandardMaterial({ color: FINISHES.shutter[config.shutter], roughness: 0.3, metalness: 0.9 }),
    strap: new MeshStandardMaterial({ color: FINISHES.strap[config.strap], roughness: 0.8 }),
    glass: new MeshPhysicalMaterial({ color: '#9fc3d6', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.38, clearcoat: 1 }),
    viewfinder: new MeshPhysicalMaterial({ color: '#203040', roughness: 0.05, clearcoat: 1 }),
    film: new MeshStandardMaterial({ map: filmTexture(), roughness: 0.6 }),
    canister: new MeshStandardMaterial({ color: '#e8a23a', roughness: 0.35, metalness: 0.6 }),
  };
  M.leather.bumpMap = leatherTexture();
  const g = new Group(); g.name = 'NOCTU 35';
  const parts = { lens: [], shutter: [], viewfinder: [], body: [], door: [], rewind: [] };
  const add = (mesh, part, parent = g) => { parent.add(mesh); if (part) parts[part].push(mesh); return mesh; };
  const cyl = (r, h, mat, seg = 48) => new Mesh(new CylinderGeometry(r, r, h, seg), mat);

  const body = add(new Mesh(new RoundedBoxGeometry(1.3, 0.78, 0.36, 4, 0.06), M.body), 'body'); body.name = 'korpus';
  const skin = add(new Mesh(new RoundedBoxGeometry(1.22, 0.56, 0.37, 2, 0.03), M.leather), 'body'); skin.position.y = -0.06; skin.name = 'okleina';
  const top = add(new Mesh(new RoundedBoxGeometry(1.3, 0.08, 0.34, 3, 0.03), M.metal), 'body'); top.position.y = 0.42; top.name = 'płyta górna';
  const vf = add(new Mesh(new BoxGeometry(0.2, 0.12, 0.02), M.viewfinder), 'viewfinder'); vf.position.set(-0.4, 0.26, 0.185); vf.name = 'wizjer';
  const vfBack = add(new Mesh(new BoxGeometry(0.16, 0.1, 0.02), M.viewfinder), 'viewfinder'); vfBack.position.set(-0.4, 0.26, -0.185);
  const btn = add(cyl(0.055, 0.05, M.shutter), 'shutter'); btn.position.set(0.42, 0.49, 0.02); btn.name = 'spust migawki';
  const lever = add(new Mesh(new BoxGeometry(0.22, 0.025, 0.06), M.metal), 'shutter'); lever.position.set(0.25, 0.475, -0.1);
  const rewind = add(cyl(0.07, 0.06, M.darkMetal), 'rewind'); rewind.position.set(-0.45, 0.49, 0); rewind.name = 'pokrętło przewijania';
  const crank = add(new Mesh(new BoxGeometry(0.1, 0.015, 0.025), M.metal), 'rewind'); crank.position.set(-0.45, 0.53, 0);

  // lens: parts move along +z when exploded
  const lens = new Group(); lens.name = 'obiektyw'; lens.position.set(0.08, -0.05, 0.18); g.add(lens);
  const lensSpec = [
    [cyl(0.3, 0.05, M.metal), 0.025, 0.0], [cyl(0.28, 0.16, M.darkMetal), 0.12, 0.22], [cyl(0.3, 0.05, M.leather), 0.17, 0.42],
    [cyl(0.265, 0.03, M.metal), 0.215, 0.62],
  ];
  const explodeParts = [];
  lensSpec.forEach(([mesh, z, dz]) => { mesh.rotation.x = Math.PI / 2; mesh.position.z = z; add(mesh, 'lens', lens); explodeParts.push({ mesh, z, dz }); });
  [0.05, 0.11, 0.16, 0.2, 0.235].forEach((z, i) => {
    const el = new Mesh(new SphereGeometry(0.2 - i * 0.012, 40, 20), M.glass);
    el.scale.set(1, 1, 0.16); el.position.z = z; add(el, 'lens', lens); explodeParts.push({ mesh: el, z, dz: 0.3 + i * 0.22 });
  });

  // back door on a hinge at the left edge; film path inside
  const hinge = new Group(); hinge.position.set(-0.65, 0, -0.18); g.add(hinge);
  const door = add(new Mesh(new RoundedBoxGeometry(1.3, 0.7, 0.03, 2, 0.01), M.body), 'door', hinge); door.position.set(0.65, -0.02, -0.015); door.name = 'klapka tylna';
  const canister = add(cyl(0.11, 0.6, M.canister), null); canister.position.set(-0.47, -0.02, -0.06);
  const spool = add(cyl(0.09, 0.6, M.darkMetal), null); spool.position.set(0.47, -0.02, -0.06);
  const film = add(new Mesh(new PlaneGeometry(0.86, 0.46), M.film), null); film.rotation.y = Math.PI; film.position.set(0, -0.02, -0.155);

  // strap through the lugs
  const curve = new CatmullRomCurve3([new Vector3(-0.66, 0.3, 0), new Vector3(-0.85, 0.85, 0.02), new Vector3(0, 1.35, 0.05), new Vector3(0.85, 0.85, 0.02), new Vector3(0.66, 0.3, 0)]);
  const strap = add(new Mesh(new TubeGeometry(curve, 80, 0.022, 10, false), M.strap), null); strap.name = 'pasek';

  // edges for blueprint + per-part highlight outlines
  const edgeMat = new LineBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.85 });
  const hiMat = new LineBasicMaterial({ color: '#e8a23a' });
  const blueprintFill = new MeshBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.05, depthWrite: false });
  // object references live in a WeakMap, not userData: clone() deep-copies userData through JSON
  // and GLTFExporter writes userData into the file as "extras"
  const aux = new WeakMap();
  const meshes = []; g.traverse((o) => { if (o.isMesh) meshes.push(o); });
  meshes.forEach((o) => {
    const eg = new EdgesGeometry(o.geometry, 25);
    const edges = new LineSegments(eg, edgeMat); edges.visible = false; edges.name = 'helper'; o.add(edges);
    const hi = new LineSegments(eg, hiMat); hi.visible = false; hi.name = 'helper'; o.add(hi);
    aux.set(o, { material: o.material, edges, hi });
  });
  return { group: g, M, parts, lens, explodeParts, hinge, film, btn, blueprintFill, aux };
}

// ------------------------------------------------------------------ poses per chapter
const POSES = {
  start: { yaw: -0.6, pitch: 0.18, dist: 4.1, x: 0.95, y: 0.0 },
  obiektyw: { yaw: -0.08, pitch: 0.06, dist: 3.1, x: -0.75, y: 0.0 },
  mechanizm: { yaw: Math.PI + 0.45, pitch: 0.2, dist: 3.7, x: 0.85, y: 0.0 },
  specyfikacja: { yaw: -0.45, pitch: 0.22, dist: 4.4, x: -0.95, y: 0.0 },
  konfigurator: { yaw: -0.75, pitch: 0.16, dist: 3.9, x: 0.9, y: 0.0 },
  koniec: { yaw: -0.2, pitch: 1.15, dist: 5.4, x: 0.0, y: 0.55 },
};
const VIEWS = { front: { yaw: 0, pitch: 0.02 }, top: { yaw: 0, pitch: 1.5 }, back: { yaw: Math.PI, pitch: 0.05 } };
const PART_VIEWS = { lens: { yaw: -0.15, pitch: 0.05 }, shutter: { yaw: -0.5, pitch: 0.9 }, viewfinder: { yaw: 0.35, pitch: 0.15 },
  body: { yaw: -0.6, pitch: 0.2 }, door: { yaw: Math.PI + 0.35, pitch: 0.15 }, rewind: { yaw: 0.6, pitch: 0.85 } };
const KEYS = ['yaw', 'pitch', 'dist', 'x', 'y'];
const lerp = MathUtils.lerp, clamp01 = (v) => Math.min(1, Math.max(0, v)), smooth = (t) => t * t * (3 - 2 * t);

const ui = { explode: null, door: null, blueprint: false, view: null, part: null, preview: null, drag: { yaw: 0, pitch: 0 }, section: 'start', frames: 0 };

function scrollState() {
  const chapters = [...document.querySelectorAll('[data-stage]')];
  const mid = innerHeight * 0.5; let i = 0;
  chapters.forEach((c, idx) => { if (c.getBoundingClientRect().top <= mid) i = idx; });
  const cur = chapters[i], next = chapters[Math.min(i + 1, chapters.length - 1)];
  const r = cur.getBoundingClientRect();
  const p = clamp01((mid - r.top) / r.height);
  const blend = next === cur ? 0 : smooth(clamp01((p - 0.62) / 0.38));
  return { a: cur.dataset.stage, b: next.dataset.stage, blend, p };
}

function targetPose() {
  const s = scrollState();
  if (s.a !== ui.section) { ui.section = s.a; ui.drag.yaw = 0; ui.drag.pitch = 0; ui.view = null; }
  const from = ui.preview ? POSES[ui.preview] : POSES[s.a], to = ui.preview ? from : POSES[s.b];
  const t = ui.preview ? 0 : s.blend;
  const pose = Object.fromEntries(KEYS.map((k) => [k, lerp(from[k], to[k], t)]));
  if (!ui.preview && s.a === 'specyfikacja') {
    const v = ui.view ? VIEWS[ui.view] : ui.part ? PART_VIEWS[ui.part] : null;
    if (v) { pose.yaw = lerp(v.yaw, pose.yaw, t); pose.pitch = lerp(v.pitch, pose.pitch, t); }
  }
  // portrait screens: pull the camera back so the object keeps ~75 % of the width, centred above the text panel
  const fit = Math.max(1, 0.8 / (innerWidth / innerHeight));
  if (narrow() || fit > 1) { pose.x *= 0.05; pose.dist *= fit; pose.y += 0.45 * fit; }
  pose.yaw += ui.drag.yaw; pose.pitch = MathUtils.clamp(pose.pitch + ui.drag.pitch, -0.6, 1.55);
  const inLens = s.a === 'obiektyw' ? smooth(clamp01((s.p - 0.15) / 0.45)) : 0;
  pose.explode = ui.explode === null ? inLens : ui.explode ? 1 : 0;
  pose.door = ui.door === null ? (s.a === 'mechanizm' ? smooth(clamp01((s.p - 0.2) / 0.4)) : 0) : ui.door ? 1 : 0;
  return pose;
}

// ------------------------------------------------------------------ stage
function initStage() {
  const canvas = document.getElementById('stage-canvas');
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return null;       // fallback illustration stays
  root.classList.add('is-loading');
  const renderer = new WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, narrow() ? 1.5 : 1.75));
  renderer.toneMapping = ACESFilmicToneMapping; renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;   // studio lighting without an HDR file
  scene.add(new AmbientLight('#ffffff', 0.25));
  const key = new DirectionalLight('#fff4e0', 1.4); key.position.set(2, 3, 4); scene.add(key);
  const camera = new PerspectiveCamera(32, 1, 0.1, 50);
  const model = buildModel(); scene.add(model.group);

  const cur = { yaw: 0, pitch: 0, dist: 6, x: 0, y: 0, explode: 0, door: 0 };
  let last = performance.now(), running = false, shooting = 0;

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); request();
  }
  function apply() {
    const g = model.group;
    g.rotation.set(cur.pitch, cur.yaw, 0, 'XYZ');
    g.position.set(cur.x * (cur.dist / 4), cur.y, 0);
    camera.position.set(0, 0, cur.dist); camera.lookAt(0, 0, 0);
    model.explodeParts.forEach(({ mesh, z, dz }) => { mesh.position.z = z + dz * cur.explode; });
    model.hinge.rotation.y = -1.75 * cur.door;
    model.btn.position.y = 0.49 - 0.02 * Math.sin(Math.min(shooting, 1) * Math.PI);
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const target = targetPose();
    if (ui.section === 'start' && !ui.preview && !reduced() && !dragging) ui.drag.yaw += dt * 0.12;
    const k = reduced() ? 1 : 1 - Math.exp(-dt * 5.5);       // damped, frame-rate independent; snap when reduced
    let moving = false;
    for (const key of Object.keys(cur)) {
      const d = target[key] - cur[key]; cur[key] += d * k; if (Math.abs(d) > 1e-4) moving = true;
    }
    if (shooting > 0) { shooting = Math.max(0, shooting - dt * 3); moving = true; }
    apply(); renderer.render(scene, camera);
    root.classList.add('has-webgl'); root.classList.remove('is-loading');
    const keepRunning = moving || (ui.section === 'start' && !reduced()) || dragging;
    running = keepRunning && !document.hidden;
    if (running) requestAnimationFrame(frame);
  }
  function request() { if (!running && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

  // pointer + keyboard rotation (scroll stays native: no scroll-jacking)
  let dragging = false, px = 0, py = 0;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); request(); });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    ui.drag.yaw += (e.clientX - px) * 0.008; ui.drag.pitch += (e.clientY - py) * 0.006; px = e.clientX; py = e.clientY; request();
  });
  const end = () => { dragging = false; request(); };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key];
    if (!step) return; e.preventDefault(); ui.drag.yaw += step[0]; ui.drag.pitch += step[1]; request();
  });

  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) request(); });
  // GPU reset / driver crash: show the static illustration until the context comes back
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('has-webgl'); });
  canvas.addEventListener('webglcontextrestored', () => request());
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', request);
  resize();

  return {
    request, model,
    shoot() { shooting = 1; request(); },
    setColors() {
      model.M.body.color.set(FINISHES.body[config.body]);
      model.M.strap.color.set(FINISHES.strap[config.strap]);
      model.M.shutter.color.set(FINISHES.shutter[config.shutter]);
      request();
    },
    setBlueprint(on) {
      model.group.traverse((o) => {
        if (!o.isMesh) return;
        const a = model.aux.get(o); o.material = on ? model.blueprintFill : a.material; a.edges.visible = on;
      });
      request();
    },
    highlight(part) {
      model.group.traverse((o) => { if (model.aux.has(o)) model.aux.get(o).hi.visible = false; });
      (model.parts[part] || []).forEach((m) => { const a = model.aux.get(m); if (a) a.hi.visible = true; });
      request();
    },
    advanceFilm(frames) { model.M.film.map.offset.x = (frames % 6) / 6; request(); },
    async exportGLB() {
      // export a clean copy: original materials (not blueprint fill), no helper outlines, neutral transform
      const clone = model.group.clone(true);
      const src = []; model.group.traverse((o) => src.push(o));
      const dst = []; clone.traverse((o) => dst.push(o));
      dst.forEach((o, i) => { const a = model.aux.get(src[i]); if (a) o.material = a.material; });
      dst.filter((o) => o.name === 'helper').forEach((o) => o.removeFromParent());
      clone.rotation.set(0, 0, 0); clone.position.set(0, 0, 0);
      return new GLTFExporter().parseAsync(clone, { binary: true });
    },
  };
}

// ------------------------------------------------------------------ UI wiring (each block isolated)
const stage = safeInit('stage', initStage);

safeInit('config', () => {
  const form = document.querySelector('.configurator');
  const summary = document.querySelector('.cfg-summary');
  const sync = () => {
    Object.entries(config).forEach(([k, v]) => {
      document.querySelectorAll(`input[name="${k}"]`).forEach((i) => { i.checked = i.value === v; });
    });
    document.querySelectorAll('input[name="hero-body"]').forEach((i) => { i.checked = i.value === config.body; });
    summary.textContent = `Twój wariant: korpus ${NAMES.body[config.body]}, pasek ${NAMES.strap[config.strap]}, spust ${NAMES.shutter[config.shutter]}.`;
    stage?.setColors();
  };
  const update = (k, v) => { config = valid({ ...config, [k]: v }); saveConfig(); sync(); };
  form.addEventListener('change', (e) => { if (e.target.name in DEFAULTS) update(e.target.name, e.target.value); });
  document.querySelectorAll('input[name="hero-body"]').forEach((i) => i.addEventListener('change', () => update('body', i.value)));
  document.querySelector('[data-action="reset"]').addEventListener('click', () => { config = { ...DEFAULTS }; saveConfig(); sync(); });
  const dl = document.querySelector('[data-action="download"]');
  if (!stage) { dl.disabled = true; dl.title = 'Wymaga WebGL'; }
  dl.addEventListener('click', async () => {
    if (!stage) return;
    dl.disabled = true; const label = dl.textContent; dl.textContent = 'Przygotowuję plik…';
    try {
      const buf = await stage.exportGLB();
      const url = URL.createObjectURL(new Blob([buf], { type: 'model/gltf-binary' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: `noctu-35-${config.body}-${config.strap}-${config.shutter}.glb` });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
      summary.textContent = 'Plik GLB pobrany.';
    } catch (err) {
      console.error('GLB export failed', err); summary.textContent = 'Nie udało się przygotować pliku. Spróbuj ponownie.';
    } finally { dl.disabled = false; dl.textContent = label; }
  });
  sync();
});

safeInit('toggles', () => {
  const labels = { explode: ['Rozłóż obiektyw', 'Złóż obiektyw'], door: ['Otwórz klapkę', 'Zamknij klapkę'], blueprint: ['Rysunek techniczny', 'Model realistyczny'] };
  document.querySelectorAll('[data-toggle]').forEach((b) => b.addEventListener('click', () => {
    const key = b.dataset.toggle; const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on)); b.textContent = labels[key][on ? 1 : 0];
    if (key === 'blueprint') { ui.blueprint = on; document.body.classList.toggle('is-blueprint', on); stage?.setBlueprint(on); }
    else { ui[key] = on; stage?.request(); }
  }));
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    document.querySelectorAll('[data-view]').forEach((o) => o.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', String(on)); ui.view = on ? b.dataset.view : null; ui.drag.yaw = 0; ui.drag.pitch = 0; stage?.request();
  }));
  document.querySelectorAll('.spec-item').forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    document.querySelectorAll('.spec-item').forEach((o) => o.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', String(on)); ui.part = on ? b.dataset.part : null; ui.view = null; ui.drag.yaw = 0; ui.drag.pitch = 0;
    document.querySelectorAll('[data-view]').forEach((o) => o.setAttribute('aria-pressed', 'false'));
    stage?.highlight(ui.part);
  }));
  const counter = document.getElementById('frame-count');
  document.querySelector('[data-action="shoot"]').addEventListener('click', () => {
    if (ui.frames >= 36) { counter.textContent = '36 — przewiń film'; return; }
    ui.frames += 1; counter.textContent = String(ui.frames); stage?.shoot(); stage?.advanceFilm(ui.frames);
  });
  document.querySelector('[data-action="rewind"]').addEventListener('click', () => { ui.frames = 0; counter.textContent = '0'; stage?.advanceFilm(0); });
});

safeInit('menu', () => {
  const menu = document.getElementById('menu');
  const open = document.querySelector('[data-menu-open]'), close = document.querySelector('[data-menu-close]');
  const page = [document.querySelector('main'), document.querySelector('.site-footer'), document.querySelector('.stage')];
  open.hidden = false; close.hidden = false; root.classList.add('js-menu');
  menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-modal', 'true'); menu.setAttribute('inert', '');
  const focusables = () => [...menu.querySelectorAll('a, button')];
  const setOpen = (on, returnFocus = true) => {
    menu.classList.toggle('is-open', on); open.setAttribute('aria-expanded', String(on));
    if (on) menu.removeAttribute('inert'); else menu.setAttribute('inert', '');
    page.forEach((el) => { if (el) el.inert = on; });
    if (!on) { ui.preview = null; stage?.request(); if (returnFocus) open.focus(); }
    else { focusables()[0].focus(); requestAnimationFrame(() => { if (!menu.contains(document.activeElement)) focusables()[0].focus(); }); }
  };
  // Escape closes the menu wherever focus is (a pointer click can leave focus on <body>)
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) setOpen(false); });
  open.addEventListener('click', () => setOpen(true));
  close.addEventListener('click', () => setOpen(false));
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = focusables(), first = f[0], lastEl = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
  });
  menu.querySelectorAll('[data-preview]').forEach((a) => {
    const preview = () => { ui.preview = a.dataset.preview; stage?.request(); };
    a.addEventListener('pointerenter', preview); a.addEventListener('focus', preview);
    a.addEventListener('click', () => { ui.preview = null; setOpen(false, false); });   // the anchor itself moves focus
  });
});
