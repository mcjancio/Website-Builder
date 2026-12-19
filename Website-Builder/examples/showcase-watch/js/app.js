// ZORZA Nº 1 — showcase reference (website-builder-2026, mode `showcase`).
// One fixed WebGL stage; every chapter maps to a pose; the pose is a pure function of scroll + user toggles,
// so the story is continuous in both directions. Procedural model: no binary model files to host (Hostilo
// accepts no .glb). The mechanism itself is the content, so it animates continuously — throttled to 30 fps
// when nothing else moves, paused when the tab is hidden, frozen (hands update once a minute) with reduced motion.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial,
  LineBasicMaterial, LineSegments, EdgesGeometry, CylinderGeometry, BoxGeometry, SphereGeometry, TorusGeometry,
  LatheGeometry, ExtrudeGeometry, CircleGeometry, RingGeometry, TubeGeometry, Curve, Shape, Path, Vector2, Vector3,
  CanvasTexture, SRGBColorSpace, PMREMGenerator, ACESFilmicToneMapping, DirectionalLight, AmbientLight, PointLight,
  DoubleSide, MathUtils, RoomEnvironment, GLTFExporter, RoundedBoxGeometry,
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
const TAU = Math.PI * 2;

// ------------------------------------------------------------------ configuration state (shared everywhere)
const FINISHES = {
  case: { rose: ['#d9a07f', 0.28], platyna: ['#d7d9dd', 0.2], tytan: ['#2c2e33', 0.38], braz: ['#a7773f', 0.42] },
  dial: { noc: '#16213f', awenturyn: '#1c2a63', kosc: '#eee5d0', malachit: '#1f6b52' },
  strap: { granat: '#1b2540', czern: '#121214', koniak: '#7a4a24', butelka: '#1f3d33' },
};
const NAMES = {
  case: { rose: 'różowe złoto', platyna: 'platyna', tytan: 'czarny tytan', braz: 'brąz' },
  dial: { noc: 'Noc', awenturyn: 'Awenturyn', kosc: 'Kość słoniowa', malachit: 'Malachit' },
  strap: { granat: 'granat', czern: 'czerń', koniak: 'koniak', butelka: 'butelkowa zieleń' },
};
const DEFAULTS = { case: 'rose', dial: 'noc', strap: 'granat' };
const valid = (cfg) => Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, FINISHES[k][cfg?.[k]] ? cfg[k] : DEFAULTS[k]]));
function loadConfig() {
  const q = new URLSearchParams(location.search);
  if (Object.keys(DEFAULTS).some((k) => q.has(k))) return valid(Object.fromEntries(q));
  try { return valid(JSON.parse(store.get('zorza-cfg') || 'null')); } catch { return { ...DEFAULTS }; }
}
let config = loadConfig();
function saveConfig() {
  store.set('zorza-cfg', JSON.stringify(config));
  const url = new URL(location.href);
  Object.entries(config).forEach(([k, v]) => url.searchParams.set(k, v));
  history.replaceState(history.state, '', url);          // shareable, keeps the #hash, no reload
}

// ------------------------------------------------------------------ procedural textures and shapes (no image files)
function chapterRingTexture() {
  // numerals + minute track, drawn on a transparent canvas and laid over the coloured dial ring
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const draw = () => {
    g.clearRect(0, 0, S, S); g.save(); g.translate(S / 2, S / 2);
    g.strokeStyle = '#f2e6cf'; g.fillStyle = '#f2e6cf';
    for (let i = 0; i < 60; i++) {
      g.save(); g.rotate((i / 60) * TAU); g.lineWidth = i % 5 ? 3 : 7;
      g.beginPath(); g.moveTo(0, -S * 0.49); g.lineTo(0, -S * (i % 5 ? 0.465 : 0.45)); g.stroke(); g.restore();
    }
    g.font = `500 ${S * 0.07}px "Bodoni Moda", Didot, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => {
      if (i === 6) return;                                   // VI is replaced by the tourbillon aperture
      const a = (i / 12) * TAU, r = S * 0.4;
      g.save(); g.translate(Math.sin(a) * r, -Math.cos(a) * r); g.rotate(a); g.fillText(n, 0, 0); g.restore();
    });
    g.restore();
  };
  draw();
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  document.fonts?.ready.then(() => { draw(); t.needsUpdate = true; });     // redraw once the webfont is in
  return t;
}
function aventurineTexture() {
  // deterministic glitter for the aventurine dial
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    const x = (i * 197) % 512, y = (i * 331 + (i >> 4) * 17) % 512;
    g.fillStyle = `rgba(30,40,90,${0.15 + (i % 5) * 0.05})`; g.fillRect(x, y, 2, 2);
  }
  for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(255,255,255,1)'; g.fillRect((i * 389) % 512, (i * 263) % 512, 1 + (i % 2), 1 + (i % 2)); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}
// flat parts are built as 2D shapes in the XY plane and extruded; rotateX(-90°) lays them in XZ with thickness along +Y
function flat(shape, depth, curveSegments = 10) {
  const geo = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments });
  geo.rotateX(-Math.PI / 2); return geo;
}
function gearShape(r, teeth, hole, spokes = 0) {
  const s = new Shape(), depth = Math.max(0.01, r * 0.09), n = teeth * 4;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU, rr = (i % 4 === 1 || i % 4 === 2) ? r : r - depth;
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  const h = new Path(); h.absarc(0, 0, hole, 0, TAU, true); s.holes.push(h);
  if (spokes) {                                            // crossing-out: windows between the spokes
    const rin = hole + r * 0.12, rout = r - depth - r * 0.1, gap = 0.22;
    for (let k = 0; k < spokes; k++) {
      const a0 = (k / spokes) * TAU + gap, a1 = ((k + 1) / spokes) * TAU - gap;
      const w = new Path(); w.absarc(0, 0, rout, a0, a1, false); w.absarc(0, 0, rin, a1, a0, true); s.holes.push(w);
    }
  }
  return s;
}
function lanceHand(len, width, tail) {
  const s = new Shape();
  s.moveTo(-width * 0.35, -tail); s.lineTo(width * 0.35, -tail); s.lineTo(width, len * 0.62);
  s.lineTo(0, len); s.lineTo(-width, len * 0.62); s.closePath();
  const h = new Path(); h.absarc(0, len * 0.62, width * 0.45, 0, TAU, true); s.holes.push(h);   // open lance window
  return s;
}
class Spiral extends Curve {                                // hairspring / mainspring as a flat spiral
  constructor(r0, r1, turns) { super(); Object.assign(this, { r0, r1, turns }); }
  getPoint(t, target = new Vector3()) {
    const a = t * this.turns * TAU, r = this.r0 + (this.r1 - this.r0) * t;
    return target.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  }
}
// strap: a thin box bent along "straight, then curl under the case"
function strapGeometry(side) {
  const L = 2.3, W = 0.6, T = 0.05, a = 0.35, R = 0.75, z0 = 1.08;
  const geo = new BoxGeometry(W, T, L, 1, 1, 60);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), s = p.getZ(i) + L / 2;          // s: 0..L along the strap
    let cy, cz, ny, nz;
    if (s <= a) { cy = 0; cz = z0 + s; ny = 1; nz = 0; } else {
      const th = Math.min((s - a) / R, 2.6);
      cy = -R + R * Math.cos(th); cz = z0 + a + R * Math.sin(th); ny = Math.cos(th); nz = -Math.sin(th);
    }
    p.setXYZ(i, x, cy + ny * y, (cz + nz * y) * side);
  }
  geo.computeVertexNormals(); return geo;
}

// ------------------------------------------------------------------ model (face up = +Y; 12 o'clock = -Z; crown at +X)
function buildModel() {
  const [caseColor, caseRough] = FINISHES.case[config.case];
  const M = {
    case: new MeshStandardMaterial({ color: caseColor, metalness: 1, roughness: caseRough }),
    dial: new MeshStandardMaterial({ color: FINISHES.dial[config.dial], metalness: 0.2, roughness: 0.45 }),
    numerals: new MeshStandardMaterial({ map: chapterRingTexture(), transparent: true, metalness: 0.6, roughness: 0.3, depthWrite: false }),
    gold: new MeshStandardMaterial({ color: '#e2bd7a', metalness: 1, roughness: 0.22 }),
    steel: new MeshStandardMaterial({ color: '#c9ced6', metalness: 1, roughness: 0.18 }),
    darkSteel: new MeshStandardMaterial({ color: '#3a3f4a', metalness: 0.9, roughness: 0.35 }),
    blued: new MeshStandardMaterial({ color: '#2f55c8', metalness: 0.8, roughness: 0.25 }),
    ruby: new MeshPhysicalMaterial({ color: '#b0123a', metalness: 0, roughness: 0.05, clearcoat: 1 }),
    hands: new MeshStandardMaterial({ color: '#f1dcb0', metalness: 1, roughness: 0.15 }),
    strap: new MeshStandardMaterial({ color: FINISHES.strap[config.strap], roughness: 0.75, metalness: 0 }),
    glass: new MeshPhysicalMaterial({ color: '#dfe8ff', metalness: 0, roughness: 0.02, transparent: true, opacity: 0.12, clearcoat: 1, depthWrite: false }),
  };
  M.aventurine = aventurineTexture();
  if (config.dial === 'awenturyn') M.dial.map = M.aventurine;

  const g = new Group(); g.name = 'ZORZA No 1';
  const watch = new Group(); watch.rotation.x = Math.PI / 2; g.add(watch);       // face towards the camera
  const parts = { case: [], crown: [], dial: [], hands: [], tourbillon: [], barrel: [], train: [], crystal: [] };
  const layer = (name, y, dy) => { const L = new Group(); L.name = name; L.position.y = y; watch.add(L); return { L, y, dy }; };
  const layers = {
    back: layer('dekiel', -0.17, -1.3), plate: layer('płyta', -0.08, -0.7), train: layer('przekładnia', -0.04, -0.2),
    bridges: layer('mostki', 0.02, 0.25), tourbillon: layer('tourbillon', -0.02, 0.7), dial: layer('tarcza', 0.1, 1.1),
    hands: layer('wskazówki', 0.13, 1.45), bezel: layer('luneta', 0.17, 1.75), crystal: layer('szkło', 0.17, 2.05),
  };
  const add = (mesh, part, parent) => { parent.add(mesh); if (part) parts[part].push(mesh); return mesh; };

  // case middle (lathe profile), lugs, bezel, crown, straps
  const prof = [[0.9, -0.16], [0.97, -0.17], [1.02, -0.1], [1.035, 0.03], [1.0, 0.14], [0.94, 0.17], [0.9, 0.17]].map(([x, y]) => new Vector2(x, y));
  prof.push(new Vector2(0.9, -0.16));
  const caseMid = add(new Mesh(new LatheGeometry(prof, 128), M.case), 'case', watch); caseMid.name = 'koperta';
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const lug = add(new Mesh(new RoundedBoxGeometry(0.15, 0.16, 0.42, 3, 0.05), M.case), 'case', watch);
    lug.position.set(sx * 0.4, -0.02, sz * 0.98); lug.rotation.x = sz * 0.18;
  });
  const bezel = add(new Mesh(new TorusGeometry(0.925, 0.035, 20, 128), M.case), 'case', layers.bezel.L); bezel.rotation.x = Math.PI / 2; bezel.name = 'luneta';
  const crown = new Group(); crown.position.set(1.1, 0, 0); watch.add(crown);
  const crownBody = add(new Mesh(new CylinderGeometry(0.11, 0.11, 0.13, 30), M.case), 'crown', crown); crownBody.rotation.z = Math.PI / 2; crownBody.name = 'koronka';
  const crownCap = add(new Mesh(new SphereGeometry(0.07, 24, 12), M.gold), 'crown', crown); crownCap.scale.set(0.3, 1, 1); crownCap.position.x = 0.07;
  const stem = add(new Mesh(new CylinderGeometry(0.04, 0.04, 0.1, 16), M.steel), 'crown', crown); stem.rotation.z = Math.PI / 2; stem.position.x = -0.1;
  const straps = [-1, 1].map((side) => { const s = add(new Mesh(strapGeometry(side), M.strap), null, watch); s.name = 'pasek'; return s; });

  // caseback: ring + sapphire
  const backRing = add(new Mesh(new TorusGeometry(0.9, 0.05, 16, 128), M.case), 'case', layers.back.L); backRing.rotation.x = Math.PI / 2;
  const backGlass = add(new Mesh(new CircleGeometry(0.9, 96), M.glass), 'crystal', layers.back.L); backGlass.rotation.x = Math.PI / 2;

  // skeleton main plate (dial colour) with apertures for barrel, tourbillon and two side windows
  const plateShape = new Shape(); plateShape.absarc(0, 0, 0.9, 0, TAU, false);
  [[0, 0.42, 0.31], [0, -0.45, 0.34], [-0.52, 0.02, 0.17], [0.52, 0.02, 0.13]].forEach(([x, y, r]) => { const h = new Path(); h.absarc(x, y, r, 0, TAU, true); plateShape.holes.push(h); });
  const plate = add(new Mesh(flat(plateShape, 0.035, 48), M.dial), 'dial', layers.plate.L); plate.name = 'płyta główna';

  // gear train (barrel → centre → third → tourbillon): positions in watch XZ, speeds relative to the cage
  const gear = (r, teeth, hole, spokes, mat, x, z, y, part) => {
    const m = add(new Mesh(flat(gearShape(r, teeth, hole, spokes), 0.025, 4), mat), part, layers.train.L);
    m.position.set(x, y, z); return m;
  };
  const barrel = gear(0.29, 72, 0.05, 0, M.gold, 0, -0.42, 0, 'barrel'); barrel.name = 'bęben';
  const mainspring = add(new Mesh(new TubeGeometry(new Spiral(0.06, 0.24, 7), 400, 0.0045, 4), M.blued), 'barrel', layers.train.L);
  mainspring.position.set(0, 0.035, -0.42);
  const ratchet = gear(0.16, 30, 0.03, 5, M.steel, 0, -0.42, 0.06, 'barrel'); ratchet.name = 'koło zapadkowe';
  const centre = gear(0.17, 48, 0.02, 5, M.gold, 0, 0, 0.01, 'train'); centre.name = 'koło centralne';
  const third = gear(0.13, 40, 0.02, 4, M.gold, 0.3, 0.16, -0.005, 'train'); third.name = 'koło pośrednie';
  const fixedWheel = gear(0.355, 90, 0.315, 0, M.gold, 0, 0.45, -0.01, 'tourbillon'); fixedWheel.name = 'koło sekundowe (stałe)';

  // bridges: curved skeleton arcs (annular sectors) + jewels (rubies on every pivot)
  const arcBridge = (r0, r1, a0, a1, cx = 0, cy = 0) => {
    const s = new Shape(); s.absarc(cx, cy, r1, a0, a1, false); s.absarc(cx, cy, r0, a1, a0, true);
    return add(new Mesh(flat(s, 0.03, 24), M.darkSteel), 'train', layers.bridges.L);
  };
  arcBridge(0.56, 0.64, 0.35, 2.75);                       // upper arc around the barrel
  arcBridge(0.56, 0.64, 3.55, 4.3); arcBridge(0.56, 0.64, 5.1, 5.85);   // lower arcs flanking the tourbillon
  arcBridge(0.05, 0.11, -0.4, 3.5, 0.3, -0.16);            // third-wheel cock
  [[0, 0], [0.3, 0.16], [0, -0.42], [-0.52, 0.02]].forEach(([x, z]) => {
    const j = add(new Mesh(new SphereGeometry(0.022, 16, 10), M.ruby), 'train', layers.bridges.L); j.position.set(x, 0.02, z); j.scale.y = 0.5;
  });

  // flying tourbillon at 6 o'clock: cage (rotates), balance (oscillates), hairspring, escape wheel
  const tb = new Group(); tb.name = 'klatka tourbillonu'; tb.position.set(0, 0, 0.45); layers.tourbillon.L.add(tb);
  const cageRing = add(new Mesh(new TorusGeometry(0.27, 0.012, 10, 96), M.steel), 'tourbillon', tb); cageRing.rotation.x = Math.PI / 2;
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU;
    const arm = add(new Mesh(new BoxGeometry(0.27, 0.018, 0.035), M.steel), 'tourbillon', tb);
    arm.position.set(Math.cos(a) * 0.135, 0, Math.sin(a) * 0.135); arm.rotation.y = -a;
    const pillar = add(new Mesh(new CylinderGeometry(0.012, 0.012, 0.13, 10), M.steel), 'tourbillon', tb);
    pillar.position.set(Math.cos(a) * 0.255, 0.065, Math.sin(a) * 0.255);
    const top = add(new Mesh(new BoxGeometry(0.24, 0.014, 0.022), M.steel), 'tourbillon', tb);
    top.position.set(Math.cos(a) * 0.13, 0.13, Math.sin(a) * 0.13); top.rotation.y = -a;
  }
  const pointer = add(new Mesh(new BoxGeometry(0.02, 0.012, 0.12), M.gold), 'tourbillon', tb); pointer.position.set(0, 0.14, -0.2);   // seconds indicator
  const balance = new Group(); balance.position.y = 0.09; tb.add(balance);
  const rim = add(new Mesh(new TorusGeometry(0.16, 0.014, 12, 96), M.gold), 'tourbillon', balance); rim.rotation.x = Math.PI / 2;
  for (let k = 0; k < 2; k++) { const sp = add(new Mesh(new BoxGeometry(0.32, 0.01, 0.018), M.gold), 'tourbillon', balance); sp.rotation.y = k * Math.PI / 2; }
  for (let k = 0; k < 8; k++) {                              // timing screws on the rim
    const a = (k / 8) * TAU, sc = add(new Mesh(new CylinderGeometry(0.012, 0.012, 0.02, 10), M.gold), 'tourbillon', balance);
    sc.position.set(Math.cos(a) * 0.172, 0, Math.sin(a) * 0.172);
  }
  const hairspring = add(new Mesh(new TubeGeometry(new Spiral(0.02, 0.12, 9), 500, 0.0025, 4), M.blued), 'tourbillon', tb); hairspring.position.y = 0.06;
  const escape = add(new Mesh(flat(gearShape(0.065, 15, 0.01, 0), 0.015, 4), M.steel), 'tourbillon', tb); escape.position.set(0.15, 0.02, -0.1);
  const centreJewel = add(new Mesh(new SphereGeometry(0.025, 16, 10), M.ruby), 'tourbillon', tb); centreJewel.position.y = 0.15; centreJewel.scale.y = 0.5;

  // dial: coloured chapter ring + numerals overlay + power-reserve arc over the barrel
  const ring = add(new Mesh(new RingGeometry(0.7, 0.9, 128, 1), M.dial), 'dial', layers.dial.L); ring.rotation.x = -Math.PI / 2;
  const num = add(new Mesh(new CircleGeometry(0.9, 128), M.numerals), 'dial', layers.dial.L); num.rotation.x = -Math.PI / 2; num.position.y = 0.002;
  const prArc = add(new Mesh(new TorusGeometry(0.2, 0.006, 6, 64, Math.PI * 0.66), M.hands), 'dial', layers.dial.L);
  prArc.rotation.set(-Math.PI / 2, 0, Math.PI / 2 - Math.PI * 0.33); prArc.position.set(0, 0.01, -0.42);
  const prHand = new Group(); prHand.position.set(0, 0.015, -0.42); layers.dial.L.add(prHand);
  const prNeedle = add(new Mesh(flat(lanceHand(0.19, 0.012, 0.02), 0.006, 2), M.blued), 'dial', prHand); prNeedle.name = 'wskaźnik rezerwy';

  // hands (rotate around Y; clockwise from above = negative angle)
  const hourHand = new Group(), minuteHand = new Group(); layers.hands.L.add(hourHand, minuteHand);
  add(new Mesh(flat(lanceHand(0.48, 0.045, 0.1), 0.01, 3), M.hands), 'hands', hourHand).name = 'wskazówka godzinowa';
  const mh = add(new Mesh(flat(lanceHand(0.74, 0.032, 0.12), 0.01, 3), M.hands), 'hands', minuteHand); mh.position.y = 0.014; mh.name = 'wskazówka minutowa';
  const cap = add(new Mesh(new CylinderGeometry(0.035, 0.035, 0.03, 24), M.gold), 'hands', layers.hands.L); cap.position.y = 0.025;

  // domed sapphire
  const R = 4, th = Math.asin(0.9 / R);
  const dome = add(new Mesh(new SphereGeometry(R, 96, 8, 0, TAU, 0, th), M.glass), 'crystal', layers.crystal.L);
  dome.position.y = -R * Math.cos(th); dome.name = 'szkło szafirowe';
  M.glass.side = DoubleSide;

  // edges for blueprint + per-part highlight outlines. Object references live in a WeakMap, not userData:
  // clone() deep-copies userData through JSON and GLTFExporter writes userData into the file as "extras".
  const edgeMat = new LineBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.7 });
  const hiMat = new LineBasicMaterial({ color: '#ffcf9e' });
  const blueprintFill = new MeshBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.04, depthWrite: false });
  const aux = new WeakMap();
  const meshes = []; g.traverse((o) => { if (o.isMesh) meshes.push(o); });
  meshes.forEach((o) => {
    const eg = new EdgesGeometry(o.geometry, 30);
    const edges = new LineSegments(eg, edgeMat); edges.visible = false; edges.name = 'helper'; o.add(edges);
    const hi = new LineSegments(eg, hiMat); hi.visible = false; hi.name = 'helper'; o.add(hi);
    aux.set(o, { material: o.material, edges, hi });
  });
  return { group: g, M, parts, layers, straps, crown, barrel, ratchet, centre, third, tb, balance, escape, hourHand, minuteHand, prHand, blueprintFill, aux };
}

// ------------------------------------------------------------------ poses per chapter
const POSES = {
  start: { yaw: -0.5, pitch: 0.32, dist: 6.4, x: 1.05, y: 0.0 },
  tourbillon: { yaw: -0.2, pitch: 0.7, dist: 2.0, x: -0.95, y: 0.62, ny: 0.62 },   // ny: y on portrait screens
  mechanizm: { yaw: -0.35, pitch: -1.28, dist: 8.6, x: 1.15, y: -0.45 },
  specyfikacja: { yaw: 0.35, pitch: 0.18, dist: 6.0, x: -1.0, y: 0.0 },
  konfigurator: { yaw: -0.55, pitch: 0.3, dist: 6.2, x: 1.0, y: 0.0 },
  koniec: { yaw: 0.35, pitch: -1.25, dist: 9.5, x: 0.0, y: 1.45 },
};
const VIEWS = { front: { yaw: 0, pitch: 0 }, side: { yaw: Math.PI / 2, pitch: 0.05 }, back: { yaw: Math.PI, pitch: 0 } };
const PART_VIEWS = { tourbillon: { yaw: -0.2, pitch: 0.55 }, barrel: { yaw: 0.25, pitch: 0.35 }, train: { yaw: 0.1, pitch: 0.2 },
  case: { yaw: -0.7, pitch: 0.35 }, crystal: { yaw: -0.4, pitch: 1.2 }, crown: { yaw: 1.1, pitch: 0.15 } };
const KEYS = ['yaw', 'pitch', 'dist', 'x', 'y'];
const lerp = MathUtils.lerp, clamp01 = (v) => Math.min(1, Math.max(0, v)), smooth = (t) => t * t * (3 - 2 * t);

const ui = { explode: null, fast: false, blueprint: false, view: null, part: null, preview: null, drag: { yaw: 0, pitch: 0 }, section: 'start', reserve: 52 };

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
  // portrait screens: pull the camera back so the watch keeps a sensible size, centred above the text panel
  const fit = Math.max(1, 0.8 / (innerWidth / innerHeight)), portrait = narrow() || fit > 1;
  const adapt = (P) => (portrait ? { ...P, x: P.x * 0.05, dist: P.dist * fit, y: P.ny ?? P.y + 0.5 * fit } : P);
  const from = adapt(ui.preview ? POSES[ui.preview] : POSES[s.a]), to = ui.preview ? from : adapt(POSES[s.b]);
  const t = ui.preview ? 0 : s.blend;
  const pose = Object.fromEntries(KEYS.map((k) => [k, lerp(from[k], to[k], t)]));
  if (!ui.preview && s.a === 'specyfikacja') {
    const v = ui.view ? VIEWS[ui.view] : ui.part ? PART_VIEWS[ui.part] : null;
    if (v) { pose.yaw = lerp(v.yaw, pose.yaw, t); pose.pitch = lerp(v.pitch, pose.pitch, t); }
  }
  pose.yaw += ui.drag.yaw; pose.pitch = MathUtils.clamp(pose.pitch + ui.drag.pitch, -1.2, 1.4);
  const inMech = s.a === 'mechanizm' ? smooth(clamp01((s.p - 0.12) / 0.45)) : 0;
  pose.explode = ui.explode === null ? inMech : ui.explode ? 1 : 0;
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
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;   // studio reflections without an HDR file
  scene.add(new AmbientLight('#ffffff', 0.2));
  const key = new DirectionalLight('#fff1dc', 1.6); key.position.set(2.5, 3, 4); scene.add(key);
  const rimLight = new PointLight('#7f9cff', 6, 12); rimLight.position.set(-3, -1, 2); scene.add(rimLight);
  const camera = new PerspectiveCamera(32, 1, 0.1, 60);
  const model = buildModel(); scene.add(model.group);

  const cur = { yaw: 0, pitch: 0, dist: 7, x: 0, y: 0, explode: 0 };
  const mech = { cage: 0, crownSpin: 0, reserveShown: ui.reserve, time: 0 };
  let last = performance.now(), lastDraw = 0, running = false, dragging = false;
  // adaptive quality, measured on real frame gaps: a slow GPU (or software rendering) first gets a lower pixel
  // ratio, then a still mechanism — the page must stay responsive more than the tourbillon must spin
  const q = { pr: Math.min(devicePixelRatio, narrow() ? 1.5 : 1.75), gap: 16, still: false };
  function draw() { apply(); renderer.render(scene, camera); }
  function measure(gap) {
    q.gap = q.gap * 0.8 + Math.min(gap, 1000) * 0.2;
    if (q.gap > 70 && q.pr > 1) { q.pr = Math.max(1, q.pr - 0.25); renderer.setPixelRatio(q.pr); resize(); q.gap = 40; }
    else if (q.gap > 120 && q.pr <= 1 && !q.still) { q.still = true; console.info('[stage] slow rendering: mechanism animation paused'); }
  }
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); request();
  }
  function setHands() {
    const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
    model.minuteHand.rotation.y = -(m / 60) * TAU; model.hourHand.rotation.y = -(h / 12) * TAU;
  }
  function apply() {
    const g = model.group;
    g.rotation.set(cur.pitch, cur.yaw, 0, 'XYZ');
    g.position.set(cur.x * (cur.dist / 4), cur.y, 0);
    camera.position.set(0, 0, cur.dist); camera.lookAt(0, 0, 0);
    Object.values(model.layers).forEach(({ L, y, dy }) => { L.position.y = y + dy * cur.explode; });
    model.straps.forEach((s) => { s.visible = cur.explode < 0.03; });     // the strap would hide the exploded stack
    // gear train follows the cage; directions alternate like meshing wheels
    model.tb.rotation.y = -mech.cage;
    model.third.rotation.y = mech.cage * 0.42;
    model.centre.rotation.y = -mech.cage * 0.075;
    model.barrel.rotation.y = mech.cage * 0.012;
    model.escape.rotation.y = Math.floor(mech.time * 6) * (TAU / 15);
    model.balance.rotation.y = Math.sin(mech.time * TAU * 3) * 2.2;
    model.crown.rotation.x = mech.crownSpin; model.ratchet.rotation.y = -mech.crownSpin * 0.6;
    model.prHand.rotation.y = MathUtils.lerp(Math.PI * 0.33, -Math.PI * 0.33, mech.reserveShown / 72);
    setHands();
  }
  function frame(now) {
    measure(now - last);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const target = targetPose();
    const k = reduced() || q.still ? 1 : 1 - Math.exp(-dt * 5);   // damped, frame-rate independent; snap when reduced or slow
    let moving = false;
    for (const key of Object.keys(cur)) {
      const d = target[key] - cur[key]; cur[key] += d * k; if (Math.abs(d) > 5e-4) moving = true;
    }
    const dr = ui.reserve - mech.reserveShown;
    if (Math.abs(dr) > 0.01) { mech.reserveShown += dr * (reduced() || q.still ? 1 : Math.min(1, dt * 4)); moving = true; }
    const animate = !reduced() && !q.still;
    if (animate) { mech.time += dt; mech.cage += dt * (TAU / 60) * (ui.fast ? 10 : 1); }
    // full frame rate while the camera or a control moves; 30 fps while only the mechanism ticks
    if (moving || dragging || now - lastDraw > 32) { draw(); lastDraw = now; }
    root.classList.add('has-webgl'); root.classList.remove('is-loading');
    running = (animate || moving || dragging) && !document.hidden;
    if (running) requestAnimationFrame(frame);
  }
  function request() { if (!running && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  setInterval(() => { if (reduced()) { lastDraw = 0; request(); } }, 60000);   // reduced motion: hands still show the time

  // pointer + keyboard rotation (scroll stays native: no scroll-jacking)
  let px = 0, py = 0;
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
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { lastDraw = 0; request(); });
  resize();

  return {
    request, model,
    wind() { mech.crownSpin += reduced() ? 0 : TAU * 1.5; lastDraw = 0; request(); },
    setColors() {
      const [c, r] = FINISHES.case[config.case];
      model.M.case.color.set(c); model.M.case.roughness = r;
      model.M.dial.color.set(config.dial === 'awenturyn' ? '#ffffff' : FINISHES.dial[config.dial]);
      model.M.dial.map = config.dial === 'awenturyn' ? model.M.aventurine : null; model.M.dial.needsUpdate = true;
      model.M.strap.color.set(FINISHES.strap[config.strap]);
      lastDraw = 0; request();
    },
    setBlueprint(on) {
      model.group.traverse((o) => {
        if (!o.isMesh) return;
        const a = model.aux.get(o); o.material = on ? model.blueprintFill : a.material; a.edges.visible = on;
      });
      lastDraw = 0; request();
    },
    highlight(part) {
      model.group.traverse((o) => { if (model.aux.has(o)) model.aux.get(o).hi.visible = false; });
      (model.parts[part] || []).forEach((m) => { const a = model.aux.get(m); if (a) a.hi.visible = true; });
      lastDraw = 0; request();
    },
    async exportGLB() {
      // export a clean copy: original materials (not blueprint fill), no helper outlines, assembled, neutral transform
      const clone = model.group.clone(true);
      const src = []; model.group.traverse((o) => src.push(o));
      const dst = []; clone.traverse((o) => dst.push(o));
      dst.forEach((o, i) => { const a = model.aux.get(src[i]); if (a) o.material = a.material; });
      dst.filter((o) => o.name === 'helper').forEach((o) => o.removeFromParent());
      Object.values(model.layers).forEach(({ L, y }) => { const i = src.indexOf(L); if (i >= 0) dst[i].position.y = y; });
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
    document.querySelectorAll('input[name="hero-case"]').forEach((i) => { i.checked = i.value === config.case; });
    summary.textContent = `Twój egzemplarz: koperta ${NAMES.case[config.case]}, tarcza „${NAMES.dial[config.dial]}”, pasek ${NAMES.strap[config.strap]}.`;
    stage?.setColors();
  };
  const update = (k, v) => { config = valid({ ...config, [k]: v }); saveConfig(); sync(); };
  form.addEventListener('change', (e) => { if (e.target.name in DEFAULTS) update(e.target.name, e.target.value); });
  document.querySelectorAll('input[name="hero-case"]').forEach((i) => i.addEventListener('change', () => update('case', i.value)));
  document.querySelector('[data-action="reset"]').addEventListener('click', () => { config = { ...DEFAULTS }; saveConfig(); sync(); });
  const dl = document.querySelector('[data-action="download"]');
  if (!stage) { dl.disabled = true; dl.title = 'Wymaga WebGL'; }
  dl.addEventListener('click', async () => {
    if (!stage) return;
    dl.disabled = true; const label = dl.textContent; dl.textContent = 'Przygotowuję plik…';
    try {
      const buf = await stage.exportGLB();
      const url = URL.createObjectURL(new Blob([buf], { type: 'model/gltf-binary' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: `zorza-no1-${config.case}-${config.dial}-${config.strap}.glb` });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
      summary.textContent = 'Plik GLB pobrany.';
    } catch (err) {
      console.error('GLB export failed', err); summary.textContent = 'Nie udało się przygotować pliku. Spróbuj ponownie.';
    } finally { dl.disabled = false; dl.textContent = label; }
  });
  sync();
});

safeInit('toggles', () => {
  const labels = { explode: ['Rozłóż mechanizm', 'Złóż mechanizm'], fast: ['Przyspiesz czas ×10', 'Wróć do czasu rzeczywistego'], blueprint: ['Rysunek techniczny', 'Model realistyczny'] };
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
  const out = document.getElementById('reserve');
  document.querySelector('[data-action="wind"]').addEventListener('click', () => {
    if (ui.reserve >= 72) { out.textContent = '72 h — pełny naciąg, nie kręć dalej'; return; }
    ui.reserve = Math.min(72, ui.reserve + 10); out.textContent = `${ui.reserve} h`; stage?.wind();
  });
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
