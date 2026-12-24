// Research animations.
//  swarm    replays a recorded run of the RAPID simulation
//  dock     two Pololu 3pi+ robots modelled from the lab video
//  network  replays the battery-network simulator recording (49 robots, 10 sinks)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createStage, smooth, isDark } from './stage.js';
import { breathe, fetchPacked, warm, unveil, M, std, printed, plastic, surface, tape, glow, mesh, box, block, cyl, lathe, group, rot, at, bake, board, pcbSkin, chip, shield, pins, sockets, smd, can, inductor, usbC, button, screw, standoff, decal, wire, wireMat, cord, bench, seeded } from './parts.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const O = new THREE.Object3D(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();

async function replay(url) {
  const buf = await fetchPacked(url), n = new DataView(buf).getUint32(0, true);
  return { h: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), buf, at: 4 + n };
}

// ------------------------------------------------------------------ small robot used in crowds
async function crowd(n, scale, parent) {
  const skirt = plastic(0xe9ecef, 0.4), lamp = new THREE.MeshBasicMaterial();
  const face = pcbSkin(0.84, 0.84, M.mask.black, (k) => { for (let i = 0; i < 9; i++) k.pad(-0.2 + i * 0.05, 0.3, 0.02, 0.03); }, { ppu: 300, traces: 26 }); await breathe();
  const proto = bake(group(
    lathe([[0.4, 0.1], [0.47, 0.09], [0.485, 0.13], [0.485, 0.2], [0.46, 0.235], [0.42, 0.235], [0.42, 0.2]], skirt, 40),
    cyl(0.42, 0.05, M.black, 0, 0.17, 0, 40), mesh(new THREE.CircleGeometry(0.42, 40).rotateX(-Math.PI / 2), face, 0, 0.1955, 0),
    [-1, 1].map((s) => rot(cyl(0.17, 0.09, M.tyre, 0, 0.17, s * 0.42, 28), Math.PI / 2, 0, 0)),
    [-1, 1].map((s) => rot(cyl(0.11, 0.092, skirt, 0, 0.17, s * 0.421, 20), Math.PI / 2, 0, 0)),
    at(chip(0.13, 0.13, 0.03), -0.02, 0.2, 0.05), at(box(0.16, 0.05, 0.1, M.black, 0, 0, 0), 0.26, 0.24, 0), rot(cyl(0.03, 0.03, M.nickel, 0.35, 0.24, 0, 16), 0, 0, Math.PI / 2))); await breathe();
  const parts = proto.children.map((m) => { const im = new THREE.InstancedMesh(m.geometry, m.material, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; parent.add(im); return im; });
  const lamps = new THREE.InstancedMesh(new THREE.TorusGeometry(0.33, 0.06, 8, 36).rotateX(-Math.PI / 2), lamp, n); lamps.frustumCulled = false; parent.add(lamps);
  for (let i = 0; i < n; i++) lamps.setColorAt(i, C.set(0xffffff));
  return {
    put(i, x, y, z, yaw) { O.position.set(x, y, z); O.rotation.set(0, yaw, 0); O.scale.setScalar(scale); O.updateMatrix(); parts.forEach((p) => p.setMatrixAt(i, O.matrix)); O.position.y += 0.2 * scale; O.updateMatrix(); lamps.setMatrixAt(i, O.matrix); },
    light(i, c) { lamps.setColorAt(i, c); },
    done() { parts.forEach((p) => { p.instanceMatrix.needsUpdate = true; }); lamps.instanceMatrix.needsUpdate = true; lamps.instanceColor.needsUpdate = true; },
  };
}
const turnTo = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

// ------------------------------------------------------------------ 1. RAPID
async function swarm(st) {
  const g = new THREE.Group(), S = 3.7, HUE = [0x3d7fe0, 0xf0852d, 0xd455b8, 0x1fae9b, 0xe0b021, 0x8a5be0].map((c) => new THREE.Color(c));
  const tileM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, flatShading: true }), MAXV = 50 * 14 * 9;
  const geo = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(new Float32Array(MAXV * 3), 3), ca = new THREE.BufferAttribute(new Float32Array(MAXV * 3), 3);
  geo.setAttribute('position', pa); geo.setAttribute('color', ca);
  const tiles = new THREE.Mesh(geo, tileM); tiles.receiveShadow = tiles.castShadow = true; tiles.frustumCulled = false; g.add(tiles);
  const linkGeo = new THREE.BufferGeometry(), la = new THREE.BufferAttribute(new Float32Array(200 * 6), 3); linkGeo.setAttribute('position', la);
  const linkM = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.4 }), links = new THREE.LineSegments(linkGeo, linkM); links.frustumCulled = false; g.add(links);
  const base = new THREE.Color(); st.onTheme((dark) => { base.set(dark ? 0x2b3442 : 0xdfe5ec); linkM.color.set(dark ? 0xcfe2ff : 0x2b3a4d); });
  await breathe(); const bots = await crowd(50, 0.155, g); await breathe();
  const crates = HUE.map((c) => {
    const m = plastic(c.getHex(), 0.45), k = bake(group(box(0.1, 0.085, 0.1, m, 0, 0.0425, 0, 0.008), box(0.104, 0.012, 0.104, M.black, 0, 0.066, 0, 0.003), box(0.03, 0.088, 0.104, M.tan, 0, 0.0425, 0, 0.002)));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.009, 8, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c }));
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.9, 32, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: c } }, vertexShader: 'varying float v; void main(){ v=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 c; varying float v; void main(){ gl_FragColor=vec4(c, .5*(1.-v)*(1.-v)); }' }));
    g.add(k, ring, beam); return { k, ring, beam, from: 0, to: 0, dest: -1, t0: -9, home: -9 };
  });

  let d = null, pos, dem, car, edg, start = [], clock = 0, first = true;
  const now = Array.from({ length: 50 }, () => ({ x: 0, z: 0, h: 0, yaw: 0, lv: [0, 0, 0, 0, 0, 0] }));
  await replay('assets/data/swarm.bin').then((r) => {
    const h = r.h, P = h.frames * h.n * 2; pos = new Uint16Array(r.buf.slice(r.at, r.at + P * 2)); let o = r.at + P * 2;
    dem = new Uint8Array(r.buf, o, h.counts.length * h.n * h.k); o += dem.length; car = new Uint8Array(r.buf, o, h.frames * h.k * 2); o += car.length; edg = new Uint8Array(r.buf, o);
    let a = 0; start = h.counts.map((c) => { const s = a; a += c * 2; return s; }); d = h; clock = st.reduced ? 6 : 0; first = true;
  }).catch(() => {});

  function tick(t, dt) {
    if (!d) return;
    const len = (d.frames - 1) / d.hz; clock += dt * 1.35; if (clock >= len - 0.01) { clock = 0; first = true; }
    const f = clock * d.hz, i = Math.floor(f), u = f - i, q = clock * d.dhz, qi = Math.min(d.counts.length - 1, Math.floor(q)), qj = Math.min(d.counts.length - 1, qi + 1), qu = q - qi;
    const X = (k, a, b) => pos[(k * d.n + a) * 2 + b] / d.scale / d.size - 0.5;
    for (let a = 0; a < d.n; a++) {
      const w = now[a], x = (X(i, a, 0) * (1 - u) + X(i + 1, a, 0) * u) * S, z = (X(i, a, 1) * (1 - u) + X(i + 1, a, 1) * u) * S;
      const dx = X(i + 1, a, 0) - X(i, a, 0), dz = X(i + 1, a, 1) - X(i, a, 1); w.yaw = first ? Math.atan2(-dz, dx) : turnTo(w.yaw, Math.atan2(-dz, dx), Math.min(1, dt * 5));
      w.x = x; w.z = z; let top = 0; w.r = w.g = w.b = 0; let sum = 0;
      for (let k = 0; k < d.k; k++) { const v = (dem[(qi * d.n + a) * d.k + k] * (1 - qu) + dem[(qj * d.n + a) * d.k + k] * qu) / 255; w.lv[k] = v; const m = v * v * v; sum += m; w.r += HUE[k].r * m; w.g += HUE[k].g * m; w.b += HUE[k].b * m; if (v > top) top = v; }
      const strength = clamp(top * 1.05 - 0.08); w.r = base.r + ((sum ? w.r / sum : 0) - base.r) * strength; w.g = base.g + ((sum ? w.g / sum : 0) - base.g) * strength; w.b = base.b + ((sum ? w.b / sum : 0) - base.b) * strength;
      w.h = 0.03 + 0.3 * top * top;
    }
    // demand landscape: one tile per robot, taller where demand is higher
    let vtx = 0; const p = pa.array, c = ca.array, half = S / 2;
    const push = (x, y, z, w, s) => { p[vtx * 3] = x; p[vtx * 3 + 1] = y; p[vtx * 3 + 2] = z; c[vtx * 3] = w.r * s; c[vtx * 3 + 1] = w.g * s; c[vtx * 3 + 2] = w.b * s; vtx++; };
    for (let a = 0; a < d.n; a++) {
      const A = now[a]; let poly = [[-half, -half], [half, -half], [half, half], [-half, half]];
      for (let b = 0; b < d.n && poly.length > 2; b++) {
        if (a === b) continue; const B = now[b], dx = B.x - A.x, dz = B.z - A.z; if (dx * dx + dz * dz > 2.6) continue;
        const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, out = [], L = Math.hypot(dx, dz), side = (q) => ((q[0] - mx) * dx + (q[1] - mz) * dz) / L + 0.009;
        for (let k = 0; k < poly.length; k++) { const P = poly[k], N = poly[(k + 1) % poly.length], s = side(P), e = side(N); if (s <= 0) out.push(P); if ((s <= 0) !== (e <= 0)) { const v = s / (s - e); out.push([P[0] + v * (N[0] - P[0]), P[1] + v * (N[1] - P[1])]); } }
        poly = out;
      }
      if (poly.length < 3 || vtx + poly.length * 9 > MAXV) continue;
      for (let k = 0; k < poly.length; k++) {
        const P = poly[k], N = poly[(k + 1) % poly.length];
        push(A.x, A.h, A.z, A, 1); push(N[0], A.h, N[1], A, 1); push(P[0], A.h, P[1], A, 1);
        push(P[0], A.h, P[1], A, 0.8); push(N[0], A.h, N[1], A, 0.8); push(N[0], -0.03, N[1], A, 0.8); push(P[0], A.h, P[1], A, 0.8); push(N[0], -0.03, N[1], A, 0.8); push(P[0], -0.03, P[1], A, 0.8);
      }
    }
    geo.setDrawRange(0, vtx); pa.needsUpdate = ca.needsUpdate = true;
    now.forEach((w, a) => { bots.put(a, w.x, w.h, w.z, w.yaw); let k = 0; for (let j = 1; j < d.k; j++) if (w.lv[j] > w.lv[k]) k = j; bots.light(a, C.copy(HUE[k]).lerp(base, 1 - clamp(w.lv[k] * 1.4))); }); bots.done();
    const n = d.counts[qi]; for (let k = 0; k < n; k++) { const A = now[edg[start[qi] + k * 2]], B = now[edg[start[qi] + k * 2 + 1]]; la.array.set([A.x, A.h + 0.045, A.z, B.x, B.h + 0.045, B.z], k * 6); }
    linkGeo.setDrawRange(0, n * 2); la.needsUpdate = true;
    // cargo hops uphill, one robot to the next
    crates.forEach((s, k) => {
      const cr = car[(i * d.k + k) * 2], ds = car[(i * d.k + k) * 2 + 1];
      if (first || ds !== s.dest) { s.from = s.to = cr; s.dest = ds; s.t0 = -9; s.home = -9; s.born = clock; }
      else if (cr !== s.to) { s.from = s.to; s.to = cr; s.t0 = clock; if (cr === ds) s.home = clock; }
      const A = now[s.from], B = now[s.to], v = smooth((clock - s.t0) / 0.62), hop = Math.sin(Math.PI * v) * 0.2, D = now[ds], gone = s.home > 0 ? smooth((clock - s.home - 0.6) / 0.4) : 0;
      s.k.position.set(A.x + (B.x - A.x) * v, A.h + (B.h - A.h) * v + 0.042 + hop, A.z + (B.z - A.z) * v); s.k.rotation.y = v * Math.PI + s.from; s.k.scale.setScalar(Math.max(0.001, smooth((clock - s.born + 0.1) * 3) * (1 - gone)));
      s.ring.position.set(D.x, D.h + 0.05, D.z); s.ring.scale.setScalar(1 + (gone > 0 && gone < 1 ? Math.sin(gone * Math.PI) * 0.9 : 0)); s.beam.position.set(D.x, D.h + 0.48, D.z); s.beam.visible = gone < 1;
    });
    first = false;
  }
  return { g, tick, yaw: 0.5, el: 0.86, far: 8.8, y: -0.1 };
}

// ------------------------------------------------------------------ 2. AprilTag docking
const TAG16 = [0x231b, 0x2ea5, 0x346a, 0x45b9, 0x79a6, 0x7f6b, 0xb358, 0xe745];
function tagTexture(id) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'), m = 34, s = (256 - m * 2) / 6;
  c.fillStyle = '#f6f5f1'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#17171a'; c.fillRect(m, m, s * 6, s * 6); c.fillStyle = '#f6f5f1';
  for (let i = 0; i < 16; i++) if (TAG16[id] >> (15 - i) & 1) c.fillRect(m + (1 + i % 4) * s - 0.5, m + (1 + (i >> 2)) * s - 0.5, s + 1, s + 1);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Pololu 3pi+ with the added ESP32-S3, in units of 100 mm. Drives toward -x, wheels on the z axis.
let shellMat, pololu;
async function threePi({ camera }) {
  shellMat ||= surface(std(0xf0f1f2, 0.38), { grain: 0.12, size: 60 }); const g = new THREE.Group(), R = 0.485, gap = 0.4, turn = Math.PI - gap * 2;
  const prof = [[0.44, 0.055], [0.47, 0.055], [R, 0.075], [R, 0.2], [0.474, 0.232], [0.452, 0.246], [0.425, 0.238], [0.418, 0.2]];
  for (const a of [gap, Math.PI + gap]) g.add(lathe(prof, shellMat, 60, a, turn));
  await breathe();
  // wheel arches
  const arch = new THREE.Shape(); arch.absarc(0, 0, 0.225, -0.12, Math.PI + 0.12, false); arch.absarc(0, 0, 0.183, Math.PI + 0.12, -0.12, true);
  const archG = new THREE.ExtrudeGeometry(arch, { depth: 0.1, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 28 });
  for (const s of [-1, 1]) g.add(mesh(archG, shellMat, 0, 0.16, s > 0 ? 0.355 : -0.455));
  g.add(cyl(0.44, 0.07, M.black, 0, 0.125, 0, 60), cyl(0.05, 0.05, M.nickel, 0.32, 0.03, 0, 20));
  g.add(cyl(0.421, 0.015, std(0x2b2d2f, 0.6), 0, 0.1925, 0, 80));
  await breathe();
  pololu ||= pcbSkin(0.842, 0.842, M.mask.black, (k) => {
    k.text('www.pololu.com', -0.02, -0.14, 0.032); k.text('3pi+', -0.27, 0.13, 0.062, -Math.PI / 2); k.text('32U4 OLED', -0.21, 0.14, 0.024, -Math.PI / 2); k.text('MOTOR POWER', 0.05, 0.33, 0.015);
    for (const [x, y, s] of [[0.27, -0.12, 'VBAT'], [0.3, 0.0, 'GND'], [0.29, 0.1, 'C'], [0.28, 0.2, 'STAT'], [-0.12, 0.38, '3V3  5V  VM  VSW']]) k.text(s, x, y, 0.016, s.length > 6 ? 0 : -1.2);
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.92) k.hole(Math.cos(a) * 0.385, Math.sin(a) * 0.385, 0.009); }
    for (let i = 0; i < 12; i++) for (const x of [-0.13, -0.105]) k.hole(x, -0.2 + i * 0.0254, 0.0085);
    k.ring(0.13, 0.09, 0.062); k.line(0.02, -0.07, 0.1, 0.1); k.line(-0.1, 0.25, 0.13, 0.13); k.line(0.05, 0.25, 0.13, 0.13);
  }, { ppu: 1300, traces: 120, seed: 9 });
  const face = mesh(new THREE.CircleGeometry(0.42, 80).rotateX(-Math.PI / 2), pololu, 0, 0.2006, 0); face.castShadow = false; g.add(face);
  await breathe();
  const on = (o, x, z, ry = 0) => { o.position.set(x, 0.201, z); o.rotation.y = ry; g.add(o); return o; };
  on(chip(0.085, 0.085, 0.014, 11, true), 0.02, -0.07); on(chip(0.05, 0.04, 0.014, 5), 0.17, -0.21); on(chip(0.05, 0.04, 0.014, 5), 0.02, 0.09, Math.PI / 2);
  on(group(cyl(0.05, 0.055, M.black, 0, 0.028, 0, 40), cyl(0.012, 0.002, M.hole, 0, 0.056, 0, 16)), 0.13, 0.09);
  on(can(0.046, 0.075, M.nickel), -0.1, 0.25); on(can(0.046, 0.075, std(0x3aa0dc, 0.4)), 0.05, 0.25);
  on(inductor(0.062, 0.035, '100'), 0.14, 0.2); on(inductor(0.048, 0.03), 0.21, 0.13);
  await breathe();
  on(sockets(12, { along: 'z' }), -0.105, -0.06); on(sockets(8, { along: 'x' }), 0.0, -0.005 - 0.12); on(sockets(10, { along: 'z' }), -0.2, -0.05);
  for (const [x, z] of [[0.24, -0.17], [0.26, 0.14], [-0.02, -0.2]]) on(group(standoff(0.026, 0.075), at(screw(0.024), 0, 0.075, 0)), x, z);
  for (const [x, z] of [[0.32, -0.1], [0.335, -0.02], [0.33, 0.07], [0.29, 0.21]]) on(button(0.038), x, z, 0.3);
  await breathe();
  on(smd(camera ? 95 : 90, 0.62, 0.56, camera ? 21 : 17, [[0.13, 0.09, 0.13, 0.13], [-0.025, 0.25, 0.28, 0.13], [0.02, -0.07, 0.13, 0.13], [-0.15, -0.05, 0.17, 0.34]]), 0, 0.03);
  await breathe();
  // display bracket at the back
  on(group(box(0.2, 0.08, 0.012, shellMat, 0, 0.05, -0.05, 0.004), box(0.2, 0.014, 0.1, shellMat, 0, 0.012, 0, 0.004), ...[-0.09, 0, 0.09].map((x) => box(0.012, 0.06, 0.1, shellMat, x, 0.036, 0, 0.003))), 0.0, -0.31);
  // wheels
  const wheels = [];
  for (const s of [-1, 1]) {
    await breathe();
    const w = new THREE.Group(), hub = new THREE.Shape(); hub.absarc(0, 0, 0.128, 0, Math.PI * 2, false);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, h = new THREE.Path(); h.absarc(0, 0, 0.1, a + 0.16, a + 1.09, false); h.absarc(0, 0, 0.042, a + 0.95, a + 0.3, true); hub.holes.push(h); }
    w.add(mesh(new THREE.ExtrudeGeometry(hub, { depth: 0.03, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 24 }), shellMat, 0, 0, -0.015));
    w.add(rot(lathe([[0.125, -0.034], [0.155, -0.034], [0.161, -0.026], [0.161, 0.026], [0.155, 0.034], [0.125, 0.034], [0.125, -0.034]], M.tyre, 64), Math.PI / 2, 0, 0));
    for (let i = 0; i < 56; i++) { const b = block(0.009, 0.0022, 0.058, M.tyre, 0, 0.1615, 0); const p = group(b); p.rotation.z = i / 56 * Math.PI * 2; w.add(p); }
    w.add(rot(cyl(0.022, 0.05, M.white, 0, 0, 0, 20), Math.PI / 2, 0, 0), rot(cyl(0.011, 0.056, M.nickel, 0, 0, 0, 14), Math.PI / 2, 0, 0));
    bake(w); w.position.set(0, 0.162, s * 0.435); w.userData.keep = true; wheels.push(w);
  }
  await breathe();
  // ESP32-S3 board on its header, hanging off the front
  const esp = group(board(0.22, 0.19, M.mask.black, (k) => { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.pad(-0.078 + i * 0.026, s * 0.082, 0.014, 0.02); k.text('ESP32-S3', 0.03, 0.05, 0.02); }, { ppu: 1600, traces: 24 }),
    at(shield(0.12, 0.1, 0.02), 0.03, 0, -0.01), at(rot(usbC(), 0, Math.PI, 0), 0.07, 0, 0), at(pins(7, { tall: 0.11, down: 0.06 }), 0, 0, 0.082), at(pins(7, { tall: 0.11, down: 0.06 }), 0, 0, -0.082), at(sockets(7), 0, -0.1, 0.082), at(sockets(7), 0, -0.1, -0.082));
  esp.position.set(-0.4, 0.33, 0.03); g.add(esp, box(0.24, 0.02, 0.16, M.black, -0.4, 0.222, 0.03, 0.004));
  const cam = new THREE.Object3D(); cam.position.set(-0.585, 0.205, 0.03);
  if (camera) {
    g.add(at(rot(group(box(0.014, 0.12, 0.11, std(M.mask.black, 0.5)), box(0.05, 0.075, 0.075, M.black, -0.03, 0.005, 0, 0.008), rot(cyl(0.028, 0.03, M.black, -0.066, 0.005, 0, 32), 0, 0, Math.PI / 2), rot(cyl(0.017, 0.004, new THREE.MeshPhysicalMaterial({ color: 0x0c1830, roughness: 0.04, clearcoat: 1 }), -0.083, 0.005, 0, 28), 0, 0, Math.PI / 2)), 0, 0, 0), -0.505, 0.2, 0.03));
    g.add(at(box(0.09, 0.02, 0.09, M.black, 0, 0, 0), -0.46, 0.135, 0.03));
  }
  await breathe();
  // second small board standing at the back right
  const adapter = group(board(0.17, 0.14, M.mask.green, (k) => { for (let i = 0; i < 6; i++) k.hole(-0.064 + i * 0.0254, 0.05, 0.008); }, { ppu: 1300, traces: 14 }), at(chip(0.05, 0.04, 0.012, 4), 0, 0, -0.01), at(pins(6, { tall: 0.09 }), 0, 0, 0.05), at(pins(6, { tall: 0.09 }), 0, 0, -0.05));
  adapter.position.set(0.17, 0.33, -0.27); adapter.rotation.set(0.35, -0.5, 0.35); g.add(adapter);
  await breathe();
  const loom = camera
    ? [[0xe8731c, 0.36, -0.1], [0xe8731c, 0.33, -0.05], [0x138a57, 0.4, -0.12], [0xeeeeee, 0.3, 0.02]] : [[0xf2c010, 0.36, -0.12], [0xf2c010, 0.32, -0.06], [0xe8731c, 0.38, -0.02], [0xeeeeee, 0.3, 0.03]];
  loom.forEach(([c, h, sw], i) => g.add(wire([-0.46 + i * 0.026, 0.33, -0.05], [0.12 + i * 0.026, 0.36, -0.26 + i * 0.012], h, c, sw, { r: 0.0088 })));
  (camera ? [[0xd8232a, 0.42, 0.05], [0xe8731c, 0.34, 0.09], [0xeeeeee, 0.44, 0.0], [0x9b9b9b, 0.26, 0.14]] : [[0xf2c010, 0.4, 0.06], [0xeeeeee, 0.34, 0.1], [0x7f6a58, 0.32, 0.16], [0xe8731c, 0.42, 0.02]])
    .forEach(([c, h, sw], i) => g.add(wire([-0.105, 0.27, -0.08 + i * 0.03], [i < 3 ? 0.13 + i * 0.024 : -0.34, 0.35, i < 3 ? -0.22 : 0.1], h, c, sw, { r: 0.0088 })));
  await breathe();
  if (!camera) g.add(wire([-0.105, 0.27, 0.06], [-0.62, 0.34, 0.16], 0.16, 0xd8232a, 0.05, { r: 0.0088, plug: 0.07 }));
  g.add(cord([[-0.42, 0.2, 0.12], [-0.53, 0.13, 0.2], [-0.45, 0.22, 0.28], [-0.25, 0.23, 0.2], [-0.05, 0.22, 0.14]], 0.011, M.black));
  await breathe();
  if (camera) {
    const wrap = (from, len, color, lo = 0.05, hi = 0.252) => g.add(lathe([[0.47, lo], [R + 0.007, lo + 0.02], [R + 0.007, 0.2], [0.482, hi - 0.018], [0.455, hi + 0.004], [0.42, hi]], tape(color), 40, from, len));
    wrap(Math.PI * 1.5 + 0.18, 0.98, 0xc8161d); wrap(Math.PI + gap, 0.7, 0xc8161d); wrap(gap + 0.02, 0.98, 0x0e4fae, 0.03, 0.262); wrap(1.42, 0.34, 0xe9a50c); wrap(1.76, 0.94, 0x53b82f, 0.05, 0.258);
    g.add(at(box(0.014, 0.008, 0.01, glow(0x3cff5a, 4)), 0.3, 0.206, -0.14), at(box(0.014, 0.008, 0.01, glow(0x3b7bff, 6)), 0.17, 0.206, 0.27));
  }
  await breathe();
  bake(g); g.add(...wheels, cam); g.userData = { wheels, cam };
  await breathe();
  const tags = [];
  if (!camera) [[Math.PI / 2, 0], [Math.PI / 2 - 0.72, 1], [Math.PI / 2 + 0.72, 2], [Math.PI + 0.8, 3], [Math.PI * 1.5, 4], [Math.PI * 2 - 0.72, 5], [0, 6]].forEach(([a, id]) => {
    const w = a === 0, holder = new THREE.Group(); holder.rotation.y = a;
    const m = mesh(new THREE.PlaneGeometry(0.2, 0.2, 6, 1), new THREE.MeshStandardMaterial({ map: tagTexture(id), roughness: 0.82, side: THREE.DoubleSide }), 0, w ? 0.15 : 0.142, w ? 0.478 : 0.497);
    const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, -x * x * 0.55 + (p.getY(i) < 0 ? 0.006 : 0)); } m.geometry.computeVertexNormals(); if (w) m.rotation.z = 0.12;
    holder.add(m); g.add(holder); tags.push(m);
  });
  g.userData.tags = tags;
  return g;
}

// Two fixed wheels and a ball caster: the robot can turn on the spot or roll straight along its wheels, never sideways.
// So the route is a list of moves, a turn or a straight run, and backing out plays the same list in reverse.
// Track coordinates: d = distance left to the docked spot, b = sideways offset, a = heading (0 = facing the tag).
export function dockRoute() {
  // the stops are chosen so the whole tag stays inside the camera picture all the way in
  const stops = [[1.3, 0.26], [0.96, 0.141], [0.65, 0.063], [0.39, 0.018], [0.16, 0], [0, 0]], moves = [];
  let a = 0.6, s = 0, t = 0.7; // starts out looking away from the tag
  const add = (m, time, rest) => { moves.push({ ...m, t0: t, t1: t + time }); t += time + rest; };
  for (let i = 0; i + 1 < stops.length; i++) {
    const [d0, b0] = stops[i], [d1, b1] = stops[i + 1], to = Math.atan2(b1 - b0, d0 - d1), run = Math.hypot(d0 - d1, b1 - b0);
    add({ d0, b0, d1: d0, b1: b0, a0: a, a1: to, s0: s, s1: s }, i ? 0.42 : 1.7, 0.08); a = to;
    add({ d0, b0, d1, b1, a0: a, a1: a, s0: s, s1: s + run }, 0.4 + run * 1.7, 0.12); s += run;
  }
  const docked = t, leave = t + 2.4, quick = 2.1, total = leave + docked / quick + 0.4;
  const at = (u) => { // u = seconds into the loop
    const c = u < leave ? Math.min(u, docked) : Math.max(0, docked - (u - leave) * quick); let m = moves[0];
    for (const n of moves) if (c >= n.t0) m = n;
    const e = smooth((c - m.t0) / (m.t1 - m.t0)), mix = (p, q) => p + (q - p) * e;
    return { d: mix(m.d0, m.d1), b: mix(m.b0, m.b1), a: mix(m.a0, m.a1), s: mix(m.s0, m.s1) };
  };
  return { at, total, docked };
}

async function dock(st) {
  const g = new THREE.Group(), K = 1.7;
  const table = bench(7.4, 6); table.position.y = -0.002; g.add(table);
  await breathe(); const still = await threePi({ camera: false }), mover = await threePi({ camera: true }); still.scale.setScalar(K); mover.scale.setScalar(K); still.position.set(-1.65, 0, 0.12); still.rotation.y = 0.05; g.add(still, mover);
  // USB hub and cable at the back of the bench, as in the video
  g.add(bake(group(box(0.62, 0.16, 0.34, M.black, -2.15, 0.08, -1.42, 0.03), cord([[-1.85, 0.1, -1.4], [-1.3, 0.08, -1.55], [-0.4, 0.06, -1.3], [0.5, 0.05, -1.55], [1.6, 0.05, -1.5], [2.7, 0.05, -1.75], [4.4, 0.05, -1.5]], 0.045, M.black, 90))));
  // pose estimate: rays from the lens to the tag corners, plus the axes solved from them
  const rayGeo = new THREE.BufferGeometry(); rayGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 3), 3));
  const rayM = new THREE.LineBasicMaterial({ color: 0x18b26b, transparent: true, depthTest: true }), rays = new THREE.LineSegments(rayGeo, rayM); rays.frustumCulled = false; g.add(rays);
  const tag = still.userData.tags[0], axes = new THREE.Group(); [[0xe03a3a, 'x'], [0x2fae4f, 'y'], [0x3672e8, 'z']].forEach(([c, a]) => { const r = cyl(0.0055, 0.11, new THREE.MeshBasicMaterial({ color: c }), 0, 0.055, 0, 10), h = group(r, cyl(0.0001, 0.032, r.material, 0, 0.122, 0, 14, 0.013)); if (a === 'x') h.rotation.z = -Math.PI / 2; if (a === 'z') h.rotation.x = Math.PI / 2; axes.add(h); });
  axes.position.set(0, 0, 0.006); tag.add(axes);
  const corner = [[-0.073, -0.073], [0.073, -0.073], [0.073, 0.073], [-0.073, 0.073]], pts = corner.map(() => new THREE.Vector3()), eye = new THREE.Vector3();
  const view = new THREE.PerspectiveCamera(56, 4 / 3, 0.02, 20), sky = new THREE.Color(0x9fa6ad), route = dockRoute();
  const GAP = 2.05, SKEW = -0.03 * K, base = still.rotation.y, nx = Math.cos(base), nz = -Math.sin(base); // docked distance, lens offset, direction the tag faces
  return { g, yaw: -0.2, el: 0.6, far: 7.6, y: 0.22,
    tick(t, dt) {
      const { d, b, a, s } = route.at(st.reduced ? 6 : t % route.total), out = GAP + d, off = b + SKEW;
      mover.position.set(still.position.x + nx * out - nz * off, 0, still.position.z + nz * out + nx * off); mover.rotation.y = base + a;
      mover.userData.wheels.forEach((w, i) => { w.rotation.z = (s - (i ? 1 : -1) * a * 0.435 * K) / (0.161 * K); }); // each wheel turns exactly as far as it travels
      g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(); mover.userData.cam.getWorldPosition(eye).applyMatrix4(inv);
      const p = rayGeo.attributes.position, near = clamp(d / 0.35);
      corner.forEach(([a, b], i) => tag.localToWorld(pts[i].set(a, b, 0.004)).applyMatrix4(inv));
      pts.forEach((q, i) => { const n = pts[(i + 1) % 4]; p.setXYZ(i * 4, eye.x, eye.y, eye.z); p.setXYZ(i * 4 + 1, q.x, q.y, q.z); p.setXYZ(i * 4 + 2, q.x, q.y, q.z); p.setXYZ(i * 4 + 3, n.x, n.y, n.z); }); p.needsUpdate = true;
      V.copy(eye).applyMatrix4(g.matrixWorld); const look = tag.getWorldPosition(new THREE.Vector3()).sub(V), ahead = new THREE.Vector3(-1, 0, 0).applyQuaternion(mover.getWorldQuaternion(new THREE.Quaternion())); look.y = 0;
      const seen = smooth((0.6 - look.angleTo(ahead)) / 0.12); // the tag only counts once it is inside the camera's view
      rayM.opacity = seen * (0.35 + 0.5 * near); axes.scale.setScalar(Math.max(0.001, seen));
    },
    // the little picture in the corner is what the moving robot's camera would see
    inset(ease, scene, W) {
      const w = Math.min(190, W * 0.3), h = w * 0.75, pad = 16; mover.userData.cam.getWorldPosition(view.position); tag.getWorldPosition(V);
      const dir = new THREE.Vector3(-1, -0.1, 0).applyQuaternion(mover.getWorldQuaternion(new THREE.Quaternion())); view.position.addScaledVector(dir, 0.06); view.lookAt(view.position.clone().add(dir));
      const bg = scene.background; scene.background = sky; rays.visible = false; ease.draw(scene, view, [pad, pad, w, h]);
      scene.background = bg; rays.visible = true;
    } };
}

// ------------------------------------------------------------------ 3. battery-aware network
async function network(st) {
  const g = new THREE.Group(), K = 3.5 / 640, X = (x) => (x - 500) * K, Z = (y) => (y - 425) * K;
  const bots = await crowd(49, 0.17, g), net = new THREE.Color(0x4d95dd), junction = new THREE.Color(0xc254d6), move = new THREE.Color(0xf08a24), idle = new THREE.Color(0x8d98a6), spark = new THREE.Color(0xffd35c);
  await breathe(); const linkM = new THREE.MeshBasicMaterial(), links = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.016, 0.03), linkM, 90); links.frustumCulled = false; g.add(links); for (let i = 0; i < 90; i++) links.setColorAt(i, net);
  const foot = printed(0x2f3640, 0.6, 0.011), glass = new THREE.MeshPhysicalMaterial({ color: 0xe8f2fa, roughness: 0.06, transparent: true, opacity: 0.13, depthWrite: false, clearcoat: 1 });
  let sinks = [], d = null, pos, state, on, clock = 0, level = [], levels = null, yaw = new Array(49).fill(0), cache = -1, graph = null;
  const source = bake(group(box(0.44, 0.07, 0.36, foot, 0, 0.035, 0, 0.02), box(0.32, 0.34, 0.16, printed(0x2563a8, 0.5, 0.011), 0, 0.24, -0.06, 0.02), box(0.24, 0.13, 0.01, M.black, 0, 0.28, 0.024, 0.006), box(0.19, 0.09, 0.004, glow(0x58e08a, 1.6), 0, 0.28, 0.029, 0.003), cyl(0.026, 0.05, M.copper, -0.1, 0.09, 0.11, 24), cyl(0.026, 0.05, M.black, 0.1, 0.09, 0.11, 24), at(rot(decal('CHARGE', 0.24, 0.06, 0, 0, 0), Math.PI / 2, 0, 0), 0, 0.165, 0.026))); g.add(source);
  await replay('assets/data/network.bin').then(async (r) => {
    const h = r.h, P = h.frames * h.n * 2; pos = new Uint16Array(r.buf.slice(r.at, r.at + P * 2)); state = new Uint8Array(r.buf, r.at + P * 2, h.frames * h.n); on = new Uint8Array(r.buf, r.at + P * 2 + state.length, h.frames * h.sinks.length);
    levels = [new Float32Array(h.sinks.length)]; for (let f = 1; f < h.frames; f++) levels.push(levels[f - 1].map((v, i) => clamp(on[(f - 1) * h.sinks.length + i] ? v + h.gain : v - h.drain, 0, 100)));
    source.position.set(X(h.source[0]), 0, Z(h.source[1]) + 0.2);
    for (const [x, y] of h.sinks) {
      await breathe();
      const fill = mesh(new THREE.CylinderGeometry(0.082, 0.082, 1, 32), new THREE.MeshStandardMaterial({ roughness: 0.4, emissiveIntensity: 0.35 }));
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.4, 36, 1, true), glass); shell.position.y = 0.25;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.011, 8, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial()); ring.position.y = 0.03;
      const k = group(bake(group(cyl(0.125, 0.05, foot, 0, 0.025, 0, 44, 0.14), cyl(0.104, 0.028, M.nickel, 0, 0.46, 0, 40), cyl(0.036, 0.034, M.brass, 0, 0.49, 0, 24), ...[0, 1, 2].map((i) => { const a = i * 2.094; return cyl(0.006, 0.4, M.nickel, Math.cos(a) * 0.1, 0.25, Math.sin(a) * 0.1, 8); }))), fill, shell, ring);
      k.position.set(X(x), 0, Z(y)); g.add(k); sinks.push({ k, fill, ring, x: X(x), z: Z(y) });
    }
    await breathe(); d = h; clock = st.reduced ? 18 : 0;
  }).catch(() => {});
  function solve(f) { // who touches whom, and how far each robot is from the charger
    const N = d.n + 1 + sinks.length, P = []; for (let a = 0; a < d.n; a++) P.push([pos[(f * d.n + a) * 2] / d.scale, pos[(f * d.n + a) * 2 + 1] / d.scale]); P.push(d.source); d.sinks.forEach((s) => P.push(s));
    const ok = (a) => a >= d.n || state[f * d.n + a] < 2, E = [], adj = Array.from({ length: N }, () => []);
    for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) { if (!ok(a) || !ok(b) || (a > d.n && b > d.n)) continue; const L = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]); if (L < 33) { E.push([a, b]); adj[a].push(b); adj[b].push(a); } }
    const dist = new Array(N).fill(-1), q = [d.n]; dist[d.n] = 0; while (q.length) { const a = q.shift(); for (const b of adj[a]) if (dist[b] < 0) { dist[b] = dist[a] + 1; q.push(b); } }
    return { E, dist };
  }
  return { g, yaw: 0.32, el: 0.84, far: 7, y: 0.02, tick(t, dt) {
    if (!d) return; const end = (d.frames - 1) / d.hz; clock += dt * 0.8; if (clock >= end - 0.01) clock = 0;
    const f = clock * d.hz, i = Math.floor(f), u = f - i, xy = []; if (i !== cache) { cache = i; graph = solve(i); }
    for (let a = 0; a < d.n; a++) {
      const p = (i * d.n + a) * 2, q = ((i + 1) * d.n + a) * 2, x0 = pos[p] / d.scale, y0 = pos[p + 1] / d.scale, dx = pos[q] / d.scale - x0, dy = pos[q + 1] / d.scale - y0, x = X(x0 + dx * u), z = Z(y0 + dy * u), s = state[i * d.n + a]; xy.push([x, z]);
      if (Math.hypot(dx, dy) > 2) yaw[a] = turnTo(yaw[a], Math.atan2(-dy, dx), Math.min(1, dt * 9)); bots.put(a, x, 0, z, yaw[a]);
      const fed = s < 2 && graph.dist[a] >= 0, wave = fed ? Math.pow(0.5 + 0.5 * Math.sin(graph.dist[a] * 0.6 - t * 6), 4) : 0; // charge running outward from the station
      bots.light(a, C.copy(s >= 2 ? move : !fed ? idle : s === 1 ? junction : net).lerp(spark, wave));
    }
    bots.done(); xy.push([X(d.source[0]), Z(d.source[1])]); sinks.forEach((s) => xy.push([s.x, s.z]));
    let n = 0; const dark = isDark();
    for (const [a, b] of graph.E) { if (n >= 90) break; const A = xy[a], B = xy[b], L = Math.hypot(A[0] - B[0], A[1] - B[1]); O.position.set((A[0] + B[0]) / 2, 0.02, (A[1] + B[1]) / 2); O.rotation.set(0, Math.atan2(-(B[1] - A[1]), B[0] - A[0]), 0); O.scale.set(L, 1, 1); O.updateMatrix(); links.setMatrixAt(n, O.matrix);
      const live = graph.dist[a] >= 0, wave = live ? Math.pow(0.5 + 0.5 * Math.sin(Math.min(graph.dist[a], graph.dist[b]) * 0.75 - t * 7), 3) : 0; C.copy(live ? net : idle).lerp(new THREE.Color(dark ? 0xeaf6ff : 0xffc24a), wave * 0.95); links.setColorAt(n++, C); }
    links.count = n; links.instanceMatrix.needsUpdate = true; links.instanceColor.needsUpdate = true;
    sinks.forEach((s, k) => { const v = levels[i][k] / 100, live = on[i * sinks.length + k], h = 0.012 + v * 0.375; s.fill.scale.y = h; s.fill.position.y = 0.055 + h / 2; s.fill.material.color.setHSL(0.01 + v * 0.36, 0.85, 0.36); s.fill.material.emissive.copy(s.fill.material.color); s.ring.material.color.set(live ? 0x36c46a : dark ? 0x5a6675 : 0xa9b4c0); s.ring.scale.setScalar(live ? 1 + 0.05 * Math.sin(t * 5) : 1); });
  } };
}

export async function research(opts) {
  const st = createStage({ ...opts, side: 'center', view: { yaw: 0.4, el: 0.7, dist: 6.4, y: 0 } });
  const acts = [], made = [];
  // each act is built once, in the background, and handed to the graphics card before it is needed
  const get = (i) => (made[i] ||= (async () => {
    const a = await [swarm, dock, network][i](st); a.g.visible = i === 0; st.root.add(a.g);
    if (i) { await warm(st.renderer, st.scene, st.camera); await unveil(st.renderer, st.scene, st.camera, a.g); }
    return (acts[i] = a);
  })());
  const floorM = new THREE.ShadowMaterial({ opacity: 0.2 }), floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), floorM); floor.position.y = -0.035; floor.receiveShadow = true; st.scene.add(floor); st.onTheme((d) => { floorM.opacity = d ? 0.45 : 0.2; });
  let cur = -1, grow = 1, want = -1;
  st.show = async (i) => {
    want = i; const a = acts[i] || await get(i), jump = cur < 0; if (want !== i || i === cur) return; if (cur >= 0) acts[cur].g.visible = false; cur = i; a.g.visible = true; grow = st.reduced ? 1 : 0; floor.visible = i !== 1;
    if (jump) st.view.el = a.el; st.toggle(false);
  };
  st.onFrame((t, dt) => {
    const a = acts[cur]; if (!a) return; grow = Math.min(1, grow + dt * 1.8); const s = 0.9 + 0.1 * (1 - (1 - grow) ** 3); a.g.scale.setScalar(s); const k = st.reduced ? 1 : Math.min(1, dt * 6);
    st.view.yaw = st.view.outYaw = a.yaw + Math.sin(t * 0.25) * 0.12; st.view.el += (a.el - st.view.el) * k; st.view.dist = st.view.outDist = a.far; st.view.y = st.view.outY = a.y; a.tick(t, dt);
  });
  st.after((r, W, H) => acts[cur]?.inset?.(r, st.scene, W, H));
  st.prepare = get;
  await st.show(0);
  return st.start();
}
