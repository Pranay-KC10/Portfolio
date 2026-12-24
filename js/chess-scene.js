// The MakeNJIT chessboard, rebuilt from photos.
// Aluminium strips run under the rows and columns like a keyboard matrix. A piece with a foil base joins the
// strips on its square, so scanning the rows gives an 8x8 matrix of 0s and 1s. New matrix minus old = the move.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createStage, smooth } from './stage.js';
import { breathe, M, std, printed, plastic, glow, mesh, box, block, cyl, lathe, group, rot, at, bake, board, chip, shield, pins, smd, usbC, button, decal, wire, cord } from './parts.js';

const Q = 0.27, sq = (f, r) => [(f - 3.5) * Q, (3.5 - r) * Q]; // file 0-7, rank 0-7 -> x, z
const START = ['RNBQKBNR', 'PPPPPPPP', '........', '........', '........', '........', 'pppppppp', 'rnbqkbnr'];
// a short scripted game, with the reply an engine would want next
const GAME = [['e2', 'e4', 'e7e5'], ['e7', 'e5', 'g1f3'], ['f1', 'c4', 'g8f6'], ['b8', 'c6', 'g1f3'], ['d1', 'h5', 'g7g6'], ['g8', 'f6', 'h5f7'], ['h5', 'f7', 'checkmate']];
const idx = (s) => [s.charCodeAt(0) - 97, +s[1] - 1];

// ------------------------------------------------------------------ pieces, turned like the printed set
const BASE = [[0.0, 0], [0.088, 0], [0.092, 0.012], [0.09, 0.03], [0.076, 0.042], [0.07, 0.056]];
const PROFILE = {
  p: [...BASE, [0.046, 0.082], [0.034, 0.12], [0.031, 0.142], [0.05, 0.152], [0.05, 0.16], [0.03, 0.168], [0.045, 0.188], [0.05, 0.21], [0.043, 0.235], [0.024, 0.253], [0, 0.258]],
  r: [...BASE, [0.052, 0.09], [0.046, 0.16], [0.047, 0.2], [0.064, 0.215], [0.068, 0.225], [0.068, 0.285], [0.046, 0.285], [0.046, 0.262], [0, 0.262]],
  b: [...BASE, [0.046, 0.09], [0.032, 0.15], [0.028, 0.196], [0.052, 0.206], [0.052, 0.216], [0.032, 0.226], [0.046, 0.256], [0.047, 0.285], [0.032, 0.322], [0.012, 0.343], [0.018, 0.355], [0.012, 0.37], [0, 0.374]],
  q: [...BASE, [0.052, 0.09], [0.036, 0.16], [0.03, 0.236], [0.056, 0.248], [0.056, 0.26], [0.036, 0.27], [0.044, 0.31], [0.064, 0.372], [0.05, 0.366], [0.026, 0.378], [0.02, 0.394], [0.012, 0.41], [0, 0.413]],
  k: [...BASE, [0.054, 0.09], [0.038, 0.17], [0.032, 0.256], [0.058, 0.268], [0.058, 0.28], [0.038, 0.29], [0.047, 0.34], [0.058, 0.378], [0.044, 0.39], [0.018, 0.4], [0, 0.402]],
  n: [...BASE, [0.052, 0.075], [0.05, 0.09], [0, 0.092]],
};
function pieceGeo(kind) {
  const list = [new THREE.LatheGeometry(PROFILE[kind].map(([a, b]) => new THREE.Vector2(a, b)), 40)];
  if (kind === 'n') {
    const s = new THREE.Shape(); s.moveTo(-0.052, 0.085); s.lineTo(0.052, 0.085); s.bezierCurveTo(0.056, 0.125, 0.018, 0.15, 0.02, 0.182); s.lineTo(0.062, 0.178); s.quadraticCurveTo(0.088, 0.18, 0.09, 0.205);
    s.bezierCurveTo(0.082, 0.236, 0.05, 0.262, 0.036, 0.29); s.lineTo(0.028, 0.326); s.lineTo(0.008, 0.3); s.bezierCurveTo(-0.04, 0.292, -0.072, 0.236, -0.062, 0.17); s.bezierCurveTo(-0.058, 0.135, -0.05, 0.11, -0.052, 0.085);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.042, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 4, curveSegments: 14 }); g.translate(0, 0, -0.021); list.push(g);
  }
  if (kind === 'r') for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(0.036, 0.034, 0.024); g.translate(0, 0.298, 0.056); g.rotateY(i * Math.PI / 2 + 0.4); list.push(g); }
  if (kind === 'q') for (let i = 0; i < 8; i++) { const g = new THREE.SphereGeometry(0.011, 10, 8); g.translate(0, 0.378, 0.06); g.rotateY(i * Math.PI / 4); list.push(g); }
  if (kind === 'k') { const a = new THREE.BoxGeometry(0.018, 0.066, 0.018), b = new THREE.BoxGeometry(0.05, 0.018, 0.018); a.translate(0, 0.43, 0); b.translate(0, 0.436, 0); list.push(a, b); }
  return mergeGeometries(list.map((g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; }));
}

// jigsaw square, as printed for the real board: a tab on two sides, a matching notch on the other two, and slots for the foil
function tileGeo(f, r) {
  const t = 0.036, n = 0.034, g = 0.0016, a = Q / 2 - g, m = n + g, c = -a + t + g;
  const pts = [[-a, -a], ...(r > 0 ? [[-m, -a], [-m, c], [m, c], [m, -a]] : []), [a, -a], ...(f < 7 ? [[a, -n], [a + t, -n], [a + t, n], [a, n]] : []),
    [a, a], ...(r < 7 ? [[n, a], [n, a + t], [-n, a + t], [-n, a]] : []), [-a, a], ...(f > 0 ? [[-a, m], [c, m], [c, -m], [-a, -m]] : [])];
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const x of [-0.052, 0.052]) { const H = new THREE.Path(); H.moveTo(x - 0.012, -0.05); H.lineTo(x - 0.012, 0.062); H.lineTo(x + 0.012, 0.062); H.lineTo(x + 0.012, -0.05); H.closePath(); s.holes.push(H); }
  const G = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.0022, bevelThickness: 0.003, bevelSegments: 1 }); G.rotateX(-Math.PI / 2); return G;
}

// ------------------------------------------------------------------ laptop
async function laptop() {
  const silver = std(0xc3c7cc, 0.38, 0.85), key = plastic(0x1a1c1f, 0.6), g = new THREE.Group();
  g.add(box(2.05, 0.045, 1.36, silver, 0, 0.0225, 0, 0.02), box(1.86, 0.004, 0.66, std(0x9da2a8, 0.5, 0.8), 0, 0.0455, -0.2, 0.002), box(0.72, 0.003, 0.42, std(0xb4b9bf, 0.3, 0.8), 0, 0.0462, 0.42, 0.0015));
  for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) { if (r === 4 && c > 3 && c < 9) { if (c === 4) g.add(box(0.63, 0.012, 0.105, key, 0, 0.05, 0.05, 0.008)); continue; } g.add(box(0.112, 0.012, 0.105, key, (c - 6.5) * 0.13, 0.05, -0.46 + r * 0.1275, 0.008)); }
  await breathe();
  const lid = new THREE.Group(); lid.position.set(0, 0.045, -0.67); lid.rotation.x = -0.32; g.add(lid);
  lid.add(box(2.05, 1.34, 0.03, silver, 0, 0.67, -0.012, 0.014), box(2.0, 1.29, 0.004, M.black, 0, 0.672, 0.0045, 0.002), rot(cyl(0.028, 1.5, M.black, 0, 0, 0, 20), 0, 0, Math.PI / 2));
  const cv = document.createElement('canvas'); cv.width = 1440; cv.height = 900; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 16;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.2), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false })); screen.position.set(0, 0.68, 0.0075); lid.add(screen);
  bake(lid); lid.userData.keep = true; await breathe(); bake(g); return { g, cv, tx };
}

export async function chess(opts) {
  const st = createStage({ ...opts, side: opts.side || 'right', view: { yaw: -0.2, outYaw: -0.3, el: 0.64, dist: 9, outDist: 10.2, y: -0.1, outY: 0.12 } });
  await breathe();
  const rig = new THREE.Group(); st.root.add(rig); rig.position.set(-0.32, -0.62, 0.45);
  const B = new THREE.Group(); rig.add(B);
  const foil = M.alu, ghost = std(0x6d747c, 0.6), half = Q * 4;

  // frame and electronics tray
  const grey = printed(0x70757c, 0.58, 0.012), W = half + 0.05, rail = (x, z, w, d) => box(w, 0.17, d, grey, x, 0.085, z, 0.012);
  const frame = bake(group(rail(0, W + 0.03, W * 2 + 0.12, 0.075), rail(0, -W - 0.03, W * 2 + 0.12, 0.075), rail(W + 0.03, 0, 0.075, W * 2), rail(-W - 0.03, 0, 0.075, W * 2), box(W * 2, 0.02, W * 2, grey, 0, 0.012, 0, 0.004), [...'abcdefgh'].map((c, i) => [decal(c, 0.07, 0.07, sq(i, 0)[0], 0.1712, W + 0.031, '#e8eaec'), decal(String(i + 1), 0.07, 0.07, -W - 0.03, 0.1712, sq(0, i)[1], '#e8eaec')])));
  B.add(frame); st.part(frame, [0, -0.12, 0]);

  await breathe();
  // strips: rows underneath, columns above, never touching until a piece bridges them
  const strips = at(new THREE.Group(), 0, 0.062, 0); B.add(strips); st.part(strips, [0, 0.42, 0], 0.06);
  const carrier = box(W * 2 - 0.03, 0.012, W * 2 - 0.03, printed(0x2d3238, 0.7, 0.012), 0, -0.012, 0, 0.004); strips.add(carrier);
  const stripMat = () => new THREE.MeshStandardMaterial({ color: 0xd8dcdf, roughness: 0.3, metalness: 0.9, emissive: 0xffa53a, emissiveIntensity: 0 });
  const rows = [], cols = [];
  for (let i = 0; i < 8; i++) {
    const a = stripMat(), b = stripMat(), z = sq(0, i)[1], x = sq(i, 0)[0];
    const r = box(half * 2 + 0.06, 0.006, 0.05, a, 0, 0.002, z + 0.052, 0.002), c = box(0.05, 0.006, half * 2 + 0.06, b, x - 0.052, 0.018, 0, 0.002); strips.add(r, c); rows.push(a); cols.push(b);
    strips.add(block(0.05, 0.02, 0.02, M.socket, -half - 0.02, 0.012, z + 0.052), block(0.02, 0.02, 0.05, M.socket, x - 0.052, 0.024, half + 0.02));
  }
  const dots = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.034, 0.034, 0.02, 24), new THREE.MeshBasicMaterial({ toneMapped: false }), 64); dots.frustumCulled = false; dots.setColorAt(0, new THREE.Color(1, 1, 1)); strips.add(dots);

  await breathe();
  // printed squares, red ends and grey middle like the real one
  const tiles = at(new THREE.Group(), 0, 0.1, 0); B.add(tiles); st.part(tiles, [0, 1.02, 0], 0.02);
  const mats = { red: printed(0xb81f22, 0.5, 0.012), pink: printed(0xf3a6ab, 0.52, 0.012), grey: printed(0x6a6e74, 0.55, 0.012), white: printed(0xeceded, 0.5, 0.012) };
  for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) { const end = r < 2 || r > 5, dark = (f + r) % 2 === 0, [x, z] = sq(f, r); tiles.add(mesh(tileGeo(f, r), end ? (dark ? mats.red : mats.pink) : (dark ? mats.grey : mats.white), x, 0, z), block(0.024, 0.012, 0.112, foil, x - 0.052, 0.032, z - 0.006), block(0.024, 0.012, 0.112, foil, x + 0.052, 0.032, z - 0.006)); }
  await breathe();
  const files = 'abcdefgh'; bake(tiles);

  await breathe();
  // pieces ride on the squares
  const TOP = 0.044, team = [printed(0xf0701a, 0.46, 0.0085), printed(0xb5161b, 0.46, 0.0085)], geos = {}, men = [];
  const foot = new THREE.CylinderGeometry(0.084, 0.084, 0.006, 32);
  START.forEach((row, r) => [...row].forEach((c, f) => {
    if (c === '.') return; const kind = c.toLowerCase(), side = c === kind ? 1 : 0; geos[kind] ||= pieceGeo(kind);
    const p = group(mesh(geos[kind], team[side], 0, 0.006, 0), mesh(foot, foil, 0, 0.003, 0)); p.rotation.y = kind === 'n' ? (side ? -1 : 1) * Math.PI / 2 : 0; tiles.add(p);
    men.push({ p, c, home: [f, r], now: [f, r], gone: false });
  }));

  await breathe();
  // breadboard with the ESP32, Pi 5 in its printed case, laptop
  const bread = new THREE.Group(); bread.position.set(1.72, 0, 0.42); rig.add(bread);
  const bw = 0.62, bl = 1.7, hc = document.createElement('canvas'); hc.width = 496; hc.height = 1360; const k = hc.getContext('2d'); k.fillStyle = '#f1f1ee'; k.fillRect(0, 0, 496, 1360); k.fillStyle = '#6b6b68';
  const px = 496 / bw; for (let r = 0; r < 60; r++) { const y = 40 + r * 21.6; for (let c = 0; c < 5; c++) { k.fillRect(118 + c * 21, y, 7, 7); k.fillRect(276 + c * 21, y, 7, 7); } if (r % 6 < 5) for (const x of [26, 47, 442, 463]) k.fillRect(x, y, 7, 7); }
  k.lineWidth = 3; for (const [x, c] of [[14, '#d2352f'], [66, '#2f5fc4'], [430, '#d2352f'], [482, '#2f5fc4']]) { k.strokeStyle = c; k.beginPath(); k.moveTo(x, 30); k.lineTo(x, 1330); k.stroke(); } k.fillStyle = '#d9d9d5'; k.fillRect(236, 20, 26, 1320);
  const htx = new THREE.CanvasTexture(hc); htx.colorSpace = THREE.SRGBColorSpace; htx.anisotropy = 8;
  await breathe();
  const esp = group(board(0.28, 0.55, M.mask.black, (d) => { for (let i = 0; i < 15; i++) for (const s of [-1, 1]) d.pad(s * 0.126, -0.2 + i * 0.0275, 0.016, 0.018); d.text('ESP32', 0, 0.02, 0.03); }, { ppu: 1100, traces: 40 }), at(shield(0.18, 0.2, 0.03), 0, 0, -0.14), at(rot(usbC(), 0, -Math.PI / 2, 0), 0, 0, 0.245), at(chip(0.06, 0.06, 0.014, 6, true), 0.02, 0, 0.1), at(button(0.035), -0.07, 0, 0.22), at(button(0.035), 0.07, 0, 0.22), smd(26, 0.2, 0.2, 5).translateZ(0.08), at(box(0.014, 0.01, 0.01, glow(0xff3a2a, 5)), 0.075, 0.006, 0.02));
  esp.position.set(0, 0.17, 0.42); bread.add(box(0.74, 0.012, 1.86, std(0x33373c, 0.6, 0.3), 0, 0.006, 0, 0.005), box(bw, 0.085, bl, plastic(0xf1f1ee, 0.55), 0, 0.055, 0, 0.012), mesh(new THREE.PlaneGeometry(bw - 0.01, bl - 0.01).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: htx, roughness: 0.6 }), 0, 0.0985, 0), esp, at(pins(15, { along: 'z', tall: 0.1, down: 0.05 }), -0.126, 0.12, 0.42), at(pins(15, { along: 'z', tall: 0.1, down: 0.05 }), 0.126, 0.12, 0.42));
  bake(bread);
  await breathe();
  const caseM = printed(0x1d2c52, 0.55, 0.012), pi = new THREE.Group(); pi.position.set(1.75, 0, -1.25); pi.rotation.y = -0.2; rig.add(pi);
  pi.add(box(0.98, 0.3, 0.7, caseM, 0, 0.15, 0, 0.03), ...[...Array(7)].map((_, i) => box(0.34, 0.004, 0.022, M.hole, 0.16, 0.3015, -0.18 + i * 0.06, 0.002)), ...[-0.2, 0.0].map((z) => box(0.03, 0.17, 0.15, M.nickel, -0.49, 0.14, z, 0.005)), box(0.03, 0.15, 0.17, M.nickel, -0.49, 0.13, 0.21, 0.005), ...[-0.2, 0.0].flatMap((z) => [0.1, 0.18].map((y) => box(0.008, 0.024, 0.11, std(0x2b63c4, 0.4), -0.505, y, z, 0.003))), box(0.012, 0.09, 0.11, M.hole, -0.503, 0.12, 0.21, 0.003), decal('Pi 5', 0.26, 0.12, -0.24, 0.3012, 0.16, '#9fb2dd')); bake(pi);
  await breathe();
  const lap = await laptop(); lap.g.position.set(-0.05, 0, -1.98); lap.g.rotation.y = 0.05; rig.add(lap.g);

  await breathe();
  // jumper wires from every strip, USB to the ESP32, yellow ethernet to the laptop
  const HUES = [0xd8232a, 0x138a57, 0xe8731c, 0xf2c010, 0x2450c4, 0x6a35b5, 0xeeeeee, 0x7a4a24], loom = [], fade = {};
  const soft = (c, r = 0.46, m = 0) => (fade[c] ||= std(c, r, m, { transparent: true })), plugMat = soft(0x141517, 0.7), tipMat = soft(0xdadde0, 0.22, 0.95);
  for (let i = 0; i < 8; i++) {
    const [, z] = sq(0, i), [x] = sq(i, 0);
    loom.push(wire([half + 0.02, 0.05, z + 0.052], [1.72 - 0.2, 0.1, -0.12 - i * 0.072], 0.36 + (i % 3) * 0.1, HUES[i], 0.05 * (i % 4 - 1.5), { mat: soft(HUES[i]), plugMat, tipMat }));
    // column wires leave at the front and run round the corner, clear of the pieces
    const d = 0.16 + (7 - i) * 0.035, end = [1.72 + 0.2, 0.1, -0.12 - i * 0.072];
    loom.push(cord([[x - 0.052, 0.09, half + 0.05], [x - 0.02, 0.2, half + 0.13], [x + 0.12, 0.06, half + d], [Math.max(x + 0.4, half - 0.2), 0.03, half + d], [half + 0.2 + i * 0.012, 0.03, half + d - 0.12], [half + 0.24 + i * 0.012, 0.05, 0.75], [1.52, 0.3 + i * 0.02, 0.1 - i * 0.05], [end[0], 0.42, end[2]], [end[0], 0.19, end[2]]], 0.0085, soft(HUES[(i + 3) % 8]), 110),
      box(0.024, 0.09, 0.024, plugMat, end[0], 0.145, end[2], 0.003));
  }
  await breathe();
  const loomG = bake(group(...loom)); rig.add(loomG);
  rig.add(bake(group(cord([[1.72, 0.2, 1.12], [1.74, 0.22, 1.4], [2.2, 0.06, 1.35], [2.42, 0.04, 0.3], [2.4, 0.06, -0.7], [2.2, 0.14, -1.05]], 0.026, M.black, 90),
    cord([[1.22, 0.13, -1.14], [0.98, 0.13, -1.2], [1.02, 0.05, -1.6], [1.25, 0.05, -2.2], [0.98, 0.04, -2.25]], 0.03, plastic(0xe9c413, 0.5), 70))));

  await breathe();
  const floorM = new THREE.ShadowMaterial({ opacity: 0.2 }), floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), floorM); floor.receiveShadow = true; rig.add(floor); st.onTheme((d) => { floorM.opacity = d ? 0.45 : 0.18; });
  st.sun(3.4);
  const mark = (parent, x, y, z) => { const o = at(new THREE.Group(), x, y, z); parent.add(o); return o; };
  st.label(men[0].p, 'Conductive base', -92, true); st.label(mark(tiles, -half, 0, half), 'Printed squares', 28, false); st.label(mark(strips, -half + 0.3, 0, half), 'Aluminium strips', 64, true); st.label(mark(rig, 1.72, 0.22, 0.84), 'ESP32 scans the rows', 62, false); st.label(mark(rig, 1.75, 0.32, -1.25), 'Raspberry Pi 5', -52, false);

  // ---------------------------------------------------------------- the game
  const S = new Uint8Array(64), prev = new Uint8Array(64), hot = new Float32Array(64), key = (f, r) => r * 8 + f, O = new THREE.Object3D(), C = new THREE.Color();
  men.forEach((m) => { S[key(...m.now)] = 1; }); prev.set(S);
  let ply = 0, clock = -1.2, log = [], best = 'e2e4', note = 'Reading the board', shown = '', dirty = true, scan = 0;
  const pan = opts.panel, cells = pan ? [...pan.querySelectorAll('.mx i')] : [], out = pan?.querySelector('.mx-read');
  const label = (f, r) => files[f] + (r + 1);

  function paint() {
    const c = lap.cv.getContext('2d'), mono = (s, w = 400) => { c.font = `${w} ${s}px "JetBrains Mono", Consolas, monospace`; };
    c.fillStyle = '#12161d'; c.fillRect(0, 0, 1440, 900); c.fillStyle = '#1b212b'; c.fillRect(0, 0, 1440, 58); c.fillStyle = '#0d1117'; c.fillRect(0, 58, 74, 842);
    c.fillStyle = '#e8edf4'; mono(26, 500); c.fillText('board.py', 110, 38); c.fillStyle = '#7f8b9b'; c.fillText('stockfish', 270, 38); c.fillStyle = '#4d95dd'; c.fillRect(96, 54, 150, 4);
    // position
    const at0 = {}; men.forEach((m) => { if (!m.gone) at0[key(...m.now)] = m.c; }); const last = log.length ? [idx(log.at(-1).slice(0, 2)), idx(log.at(-1).slice(2))] : [];
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const x = 128 + f * 84, y = 92 + (7 - r) * 84, h = last.some(([a, b]) => a === f && b === r); c.fillStyle = h ? '#27507c' : (f + r) % 2 ? '#1e2631' : '#171d26'; c.fillRect(x, y, 82, 82); const m = at0[key(f, r)]; if (m) { mono(56, 500); c.textAlign = 'center'; c.fillStyle = m === m.toUpperCase() ? '#ff9a4a' : '#ff6b6e'; c.fillText(m, x + 41, y + 60); c.textAlign = 'left'; } }
    c.fillStyle = '#7f8b9b'; mono(24); for (let i = 0; i < 8; i++) { c.fillText(files[i], 162 + i * 84, 794); c.fillText(i + 1, 98, 142 + (7 - i) * 84); }
    // what the scan says
    mono(30); c.fillStyle = '#9fb0c4'; ['S = scan(rows, cols)', 'D = S - S_prev'].forEach((s, i) => c.fillText(s, 860, 130 + i * 46));
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const i = key(f, r), d = S[i] - prev[i]; mono(28, d ? 700 : 400); c.fillStyle = d > 0 ? '#5be08a' : d < 0 ? '#ff6b6e' : S[i] ? '#dfe7f1' : '#465262'; c.fillText(d < 0 ? '-' : S[i], 872 + f * 58, 250 + (7 - r) * 42); }
    mono(34, 700); c.fillStyle = '#5be08a'; c.fillText('move ' + (log.at(-1) || '...'), 860, 660); c.fillStyle = '#ffd35c'; c.fillText('best ' + best, 860, 714);
    mono(24); c.fillStyle = '#7f8b9b'; c.fillText(log.map((m, i) => (i % 2 ? '' : (i / 2 + 1) + '. ') + m).slice(-6).join('  '), 128, 856); lap.tx.needsUpdate = true;
    cells.forEach((el, n) => { const r = 7 - (n >> 3), f = n & 7, i = key(f, r), d = S[i] - prev[i]; el.textContent = S[i]; el.className = d > 0 ? 'up' : d < 0 ? 'down' : S[i] ? 'on' : ''; });
    if (out && note !== shown) { out.textContent = note; shown = note; }
  }
  const set = (f, r, v) => { const i = key(f, r); if (S[i] !== v) { S[i] = v; hot[i] = 1; dirty = true; } };
  const man = (f, r) => men.find((m) => !m.gone && m.now[0] === f && m.now[1] === r);
  const place = (m, f, r, y = 0) => { const [x, z] = sq(f, r); m.p.position.set(x, TOP + y, z); };
  men.forEach((m) => place(m, ...m.now));
  const finish = (a, b, mv) => { log.push(GAME[ply][0] + GAME[ply][1]); best = GAME[ply][2]; mv.now = [...b]; note = `−1 at ${label(...a)}, +1 at ${label(...b)}. The move was ${label(...a)} to ${label(...b)}.`; if (best === 'checkmate') note += ' Checkmate.'; dirty = true; };
  let act = null;
  function play(dt) {
    clock += dt; if (clock < 0) return;
    if (ply >= GAME.length) { // hold the final position, then glide everything home
      if (clock < 3.4) return; const u = smooth((clock - 3.4) / 1.1); men.forEach((m) => { const [x0, z0] = m.gone ? [m.p.position.x, m.p.position.z] : sq(...m.now), [x1, z1] = sq(...m.home); const moved = m.gone || m.now[0] !== m.home[0] || m.now[1] !== m.home[1]; if (!moved) return; m.p.visible = true; m.p.scale.setScalar(m.gone ? u : 1); m.p.position.set(m.gone ? x1 : x0 + (x1 - x0) * u, TOP + Math.sin(Math.PI * u) * 0.3, m.gone ? z1 : z0 + (z1 - z0) * u); });
      if (u >= 1) { men.forEach((m) => { m.now = [...m.home]; m.gone = false; m.p.scale.setScalar(1); place(m, ...m.now); }); S.fill(0); men.forEach((m) => { S[key(...m.now)] = 1; }); prev.set(S); log = []; best = 'e2e4'; note = 'Reading the board'; ply = 0; clock = -1.6; act = null; dirty = true; }
      return;
    }
    const a = idx(GAME[ply][0]), b = idx(GAME[ply][1]);
    if (!act) { prev.set(S); act = { m: man(...a), kill: man(...b), done: false }; if (act.kill) note = 'A piece is lifted off ' + label(...b) + '.'; dirty = true; }
    const wait = act.kill ? 0.75 : 0, m = act.m;
    if (act.kill && !act.kill.gone) { const u = smooth(clock / 0.65); act.kill.p.position.y = TOP + u * 0.7; act.kill.p.scale.setScalar(Math.max(0.001, 1 - smooth((u - 0.55) / 0.45))); if (u > 0.08) set(...b, 0); if (clock > 0.7) { act.kill.gone = true; act.kill.p.visible = false; } }
    const u = (clock - wait) / 0.95; if (u < 0) return;
    if (u < 1) { const e = smooth(u), [x0, z0] = sq(...a), [x1, z1] = sq(...b), up = Math.min(1, u * 5, (1 - u) * 5); m.p.position.set(x0 + (x1 - x0) * e, TOP + smooth(up) * 0.2 + Math.sin(Math.PI * u) * 0.1, z0 + (z1 - z0) * e); if (u > 0.06 && S[key(...a)]) { set(...a, 0); note = `${label(...a)} went open.`; } }
    else if (!act.done) { act.done = true; place(m, ...b); set(...b, 1); finish(a, b, m); }
    if (clock > wait + 2.7) { ply++; clock = 0; act = null; }
  }
  if (st.reduced) { for (let i = 0; i < 4; i++) { const a = idx(GAME[i][0]), b = idx(GAME[i][1]), m = man(...a); prev.set(S); S[key(...a)] = 0; S[key(...b)] = 1; ply = i; finish(a, b, m); place(m, ...b); } }

  const warm = new THREE.Color(0xffb04a), cold = new THREE.Color(0x3a4048), lit = new THREE.Color(0x67d58c);
  st.onFrame((t, dt, e) => {
    if (!st.reduced) play(dt); scan = st.reduced ? 3 : (t * 9) % 8;
    for (let i = 0; i < 64; i++) { hot[i] = Math.max(0, hot[i] - dt * 0.75); const f = i & 7, r = i >> 3, [x, z] = sq(f, r), near = Math.max(0, 1 - Math.abs(scan - r)); O.position.set(x - 0.052, 0.026, z + 0.052); O.scale.set(1, S[i] ? 1 : 0.4, 1); O.scale.multiplyScalar(1 + hot[i] * 0.9); O.updateMatrix(); dots.setMatrixAt(i, O.matrix); C.copy(S[i] ? lit : cold).lerp(warm, Math.max(hot[i], S[i] ? near * 0.55 : 0)); dots.setColorAt(i, C); }
    dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true;
    for (let i = 0; i < 8; i++) { let a = 0, b = 0; for (let j = 0; j < 8; j++) { a = Math.max(a, hot[key(j, i)]); b = Math.max(b, hot[key(i, j)]); } rows[i].emissiveIntensity = a * 1.6 + Math.max(0, 1 - Math.abs(scan - i)) * 0.22; cols[i].emissiveIntensity = b * 1.6; }
    const v = Math.max(0, 1 - e * 4); loomG.visible = v > 0.01; Object.values(fade).forEach((m) => { m.opacity = v; });
    if (dirty) { dirty = false; paint(); }
  });
  document.fonts?.ready.then(() => { dirty = true; });
  return st.start();
}
