// Materials, textures and small hardware shared by every model on the site.
// Everything is generated here: no downloaded textures or CAD.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ------------------------------------------------------------------ keeping the page smooth
// Long builds are cut into slices: once a slice has used its share of a frame, the page gets to draw and scroll.
// Slices are short, unless the visitor is looking at a section whose model is not there yet (home.js sets PKCHurry) and is not scrolling.
let slice = 0, moved = -1e4;
addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });
export const breathe = () => (performance.now() - slice < (window.PKCHurry && performance.now() - moved > 250 ? 24 : 7) ? null : new Promise((go) => (document.hidden ? setTimeout : requestAnimationFrame)(() => setTimeout(() => { slice = performance.now(); go(); }))));
// Waits until the graphics card has finished what it was given, without blocking the page.
function idle(renderer) {
  const g = renderer.getContext(), mark = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0), t0 = performance.now(); g.flush();
  return new Promise((go) => { const look = () => { if (!mark || g.getSyncParameter(mark, g.SYNC_STATUS) === g.SIGNALED || performance.now() - t0 > 1500) { g.deleteSync(mark); slice = performance.now(); go(); } else setTimeout(look, 4); }; setTimeout(look); });
}
// Compiles shaders in the background and uploads textures one by one, so the first picture does not freeze the page.
export async function warm(ease, scene, camera) {
  scene.environment = await studio(); const renderer = ease.gl;
  const jobs = [], maps = new Set(), seen = new Set(), list = []; scene.traverse((o) => { const key = o.material && o.material.uuid + !!o.isInstancedMesh; if (key && !seen.has(key)) { seen.add(key); list.push(o); } });
  for (const o of list) { await breathe(); jobs.push(renderer.compileAsync(o, camera, scene)); } // one material at a time
  await Promise.all(jobs); await idle(renderer);
  scene.traverse((o) => { for (const m of [o.material].flat()) for (const k of ['map', 'alphaMap', 'roughnessMap', 'metalnessMap']) if (m?.[k]) maps.add(m[k]); });
  for (const t of maps) { await breathe(); renderer.initTexture(t); await idle(renderer); }
  await breathe();
}
// Sends the shapes to the graphics card a few at a time, by drawing them off screen in small groups before the scene is shown.
const drawn = new Set();
export async function unveil(ease, scene, camera, root = scene) {
  const all = [], first = [], side = new THREE.Scene(); let sun = null; side.environment = scene.environment; root.traverse((o) => { if (!o.isMesh) return; const key = ease.gl.properties.get(o.material).currentProgram?.id + '-' + !!o.isInstancedMesh + o.castShadow + o.material.transparent; (drawn.has(key) ? all : first).push(o); drawn.add(key); });
  scene.traverse((o) => { if (o.isDirectionalLight) { sun = new THREE.DirectionalLight().copy(o); side.add(sun); } });
  const groups = first.map((o) => [o]); let room = 0; // a shader's first use is the slow one, so those go alone
  for (const o of all) { const n = o.geometry.attributes.position.count; if (room < n) { groups.push([]); room = 30000; } groups.at(-1).push(o); room -= n; }
  for (const g of groups) {
    const few = g.map((o) => { const c = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, o.material, 1) : new THREE.Mesh(o.geometry, o.material); c.castShadow = o.castShadow; c.receiveShadow = o.receiveShadow; c.frustumCulled = false; if (o.instanceColor) c.setColorAt(0, new THREE.Color(1, 1, 1)); return c; });
    await breathe(); side.add(...few); ease.draw(side, camera); side.remove(...few); few.forEach((c) => c.dispose?.()); await idle(ease.gl);
  }
  sun?.shadow.map?.dispose(); await breathe();
}
// One graphics context draws every 3D view on the page, so shaders and lighting are prepared once instead of once per view.
// Each view has an easel: it draws in the shared context and copies the picture onto its own canvas.
let gl = null, room = null, bw = 1, bh = 1;
function context() {
  if (gl) return gl;
  gl = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.setScissorTest(true);
  gl.debug.checkShaderErrors = false; // the check makes the page wait for the graphics card
  return gl;
}
async function studio() { // soft studio lighting, shared by every view
  room ||= (async () => {
    const g = context(), set = new RoomEnvironment(), tone = g.toneMapping, spot = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }); await idle(g);
    // compile the little lighting room under the same settings it is drawn with, in the background
    g.toneMapping = THREE.NoToneMapping; g.setRenderTarget(spot); const compiled = g.compileAsync(set, new THREE.PerspectiveCamera()); g.setRenderTarget(null); g.toneMapping = tone;
    await compiled; await idle(g); await breathe(); const light = new THREE.PMREMGenerator(g).fromScene(set, 0.04).texture; spot.dispose(); await idle(g); return light;
  })();
  return room;
}
export function easel(canvas) {
  const paper = canvas.getContext('2d'), g = context(); let ratio = Math.min(devicePixelRatio, 1.75), w = 1, h = 1, W = 1, H = 1;
  const fit = () => { w = Math.max(1, Math.round(W * ratio)); h = Math.max(1, Math.round(H * ratio)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } };
  return {
    gl: g, exposure: 1,
    getPixelRatio: () => ratio, setPixelRatio(r) { ratio = r; fit(); }, setSize(a, b) { W = a; H = b; fit(); },
    draw(scene, camera, box) { // box = [x, y, width, height] from the bottom left, for a picture in the picture
      if (w > bw || h > bh) { bw = Math.max(bw, w); bh = Math.max(bh, h); g.setSize(bw, bh, false); }
      const b = box ? box.map((n) => Math.round(n * ratio)) : [0, 0, w, h];
      g.toneMappingExposure = this.exposure; g.setViewport(...b); g.setScissor(...b); g.render(scene, camera);
    },
    show() { paper.globalCompositeOperation = 'copy'; paper.drawImage(g.domElement, 0, bh - h, w, h, 0, 0, w, h); },
  };
}
// Downloads the compressed copy of a data file and unpacks it here; older browsers get the plain file.
export async function fetchPacked(path) {
  const url = new URL(path, document.baseURI).href;
  if ('DecompressionStream' in globalThis) try { const r = await fetch(url + '.gz'); if (r.ok) return await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); } catch { /* use the plain file */ }
  const r = await fetch(url); if (!r.ok) throw new Error(path + ' ' + r.status); return r.arrayBuffer();
}
// Lowers the drawing resolution a step when the computer cannot keep up. If a step does not help, it is undone.
export function pace(renderer, resize) {
  let n = 0, sum = 0, before = 0, was = 0, done = false;
  const use = (r) => { renderer.setPixelRatio(r); resize(); };
  return (ms) => {
    if (done) return; if (ms > 200) { n = sum = 0; return; }
    sum += ms; if (++n < 45) return; const avg = sum / n, r = renderer.getPixelRatio(); n = sum = 0;
    if (was && avg > before * 0.92) { use(was); done = true; return; }
    if (avg < 21 || r <= 0.9) { was = 0; return; }
    before = avg; was = r; use(Math.max(0.9, r * 0.78));
  };
}
export const paused = () => document.documentElement.classList.contains('modal'); // a popup is open

// ------------------------------------------------------------------ surfaces
// Adds real-looking surface detail in the shader, so it stays sharp at any size:
// layers = distance between 3D-print layer lines, grain = moulded-plastic or rubber texture, wrinkle = creased tape.
const NOISE = `
  varying vec3 vOp; varying vec3 vUpN; varying mat3 vNm;
  float h3(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  vec3 slope(vec3 p){ float a=n3(p); return vec3(n3(p+vec3(.4,0,0))-a, n3(p+vec3(0,.4,0))-a, n3(p+vec3(0,0,.4))-a); }`;

// Every setting is handed to the shader as a number, so all printed parts share one shader and all moulded parts another.
export function surface(m, { layers = 0, amp = 0.3, grain = 0, size = 70, wrinkle = 0, axis = 'y' } = {}) { // axis = the way the part stood on the printer
  const up = new THREE.Vector3(+(axis === 'x'), +(axis === 'y'), +(axis === 'z'));
  const own = { sUp: { value: up }, sLay: { value: new THREE.Vector3(layers ? 6.28318 / layers : 0, layers ? 4.4 / layers : 0, amp) }, sGrain: { value: new THREE.Vector3(grain, size, wrinkle) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 sUp; varying vec3 vOp; varying vec3 vUpN; varying mat3 vNm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp = position; vUpN = normalMatrix * sUp; vNm = normalMatrix;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 sUp; uniform vec3 sLay; uniform vec3 sGrain;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${layers ? `{ float ph = dot(vOp, sUp) * sLay.x; float keep = 1. - smoothstep(.8, 2.6, fwidth(ph));
          float wall = 1. - smoothstep(.55, .9, abs(dot(normalize(vNormal), normalize(vUpN))));
          diffuseColor.rgb *= 1. - .16 * keep * wall * (.5 + .5 * sin(ph)); }` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (n3(vOp * 9.) - .5) * .16, .04, 1.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 upv = normalize(vUpN);
        ${layers ? `float ph = dot(vOp, sUp) * sLay.x, keep = 1. - smoothstep(.8, 2.6, fwidth(ph));
          float flatness = smoothstep(.75, .96, abs(dot(normal, upv)));
          float ph2 = (vOp.x + vOp.z) * sLay.y, keep2 = 1. - smoothstep(.8, 2.6, fwidth(ph2));
          normal = normalize(normal + upv * cos(ph) * sLay.z * keep * (1. - flatness) + vNm * vec3(.7,0.,.7) * cos(ph2) * sLay.z * .34 * keep2 * flatness);` : ''}
        ${grain ? 'float kg = 1. - smoothstep(.5, 1.6, length(fwidth(vOp * sGrain.y))); normal = normalize(normal + vNm * slope(vOp * sGrain.y) * sGrain.x * kg);' : ''}
        ${wrinkle ? 'normal = normalize(normal + vNm * (slope(vOp * vec3(9., 4., 9.)) + .5 * slope(vOp * vec3(26., 9., 26.))) * sGrain.z);' : ''} }`);
  };
  m.customProgramCacheKey = () => ['surf', !!layers, !!grain, !!wrinkle].join();
  return m;
}

export const std = (color, roughness = 0.6, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export const printed = (color, roughness = 0.55, pitch = 0.013) => surface(std(color, roughness), { layers: pitch });
export const plastic = (color, roughness = 0.5) => surface(std(color, roughness), { grain: 0.2, size: 90 });
export const rubber = (color = 0x17181a) => surface(std(color, 0.88), { grain: 0.55, size: 60 });
export const tape = (color) => surface(new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25 }), { wrinkle: 1.5 });

export const M = {
  steel: std(0xc9ced4, 0.3, 0.92), nickel: std(0xdadde0, 0.22, 0.95), alu: surface(std(0xd3d7db, 0.36, 0.9), { grain: 0.35, size: 160 }),
  gold: std(0xe0b54e, 0.3, 0.9), copper: std(0xc07a4c, 0.34, 0.85), brass: std(0xc9a24a, 0.35, 0.85),
  black: plastic(0x1b1d20, 0.55), epoxy: surface(std(0x202226, 0.62), { grain: 0.35, size: 130 }), socket: plastic(0x141517, 0.7), hole: std(0x050506, 0.95),
  white: plastic(0xeceef0, 0.42), tyre: rubber(), term: plastic(0x2370c9, 0.45), tan: std(0xb08a5c, 0.6), ceramic: std(0x3a3f47, 0.5),
  mask: { blue: 0x12386f, green: 0x14552f, black: 0x15171a, purple: 0x3c1d66 },
};
export const glow = (color, power = 2.4) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: power, roughness: 0.4 });

// ------------------------------------------------------------------ shapes
export const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
export const box = (w, h, d, m, x, y, z, r = 0.012) => mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z);
export const block = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z); // sharp edges, for the tiny parts
export const cyl = (r, h, m, x, y, z, seg = 40, r2 = r) => mesh(new THREE.CylinderGeometry(r, r2, h, seg), m, x, y, z);
// profile points run up the outside of the shape, bottom to top
export const lathe = (pts, m, seg = 64, from = 0, len = Math.PI * 2) => mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg, from, len), m);
export const group = (...kids) => { const g = new THREE.Group(); g.add(...kids.flat(3)); return g; };
export const rot = (o, x, y, z) => { o.rotation.set(x, y, z); return o; };
export const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

// Merges a finished part into one mesh per material, so detail stays cheap to draw.
// Anything marked userData.keep (moving or instanced parts) is carried over untouched.
const flat = new WeakMap(); // the same shape used many times is only unpacked once
const unpack = (q) => { if (!q.index) return q.clone(); if (!flat.has(q)) flat.set(q, q.toNonIndexed()); return flat.get(q).clone(); };
export function bake(g) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), by = new Map(), kept = [];
  const walk = (o) => {
    if (o !== g && (o.userData.keep || o.isInstancedMesh)) { kept.push([o, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)]); return; }
    if (o.isMesh) {
      const q = unpack(o.geometry);
      for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k);
      if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
      q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      const e = by.get(o.material) || { list: [], cast: false }; e.list.push(q); e.cast ||= o.castShadow; by.set(o.material, e);
    }
    o.children.forEach(walk);
  };
  walk(g); g.clear();
  for (const [m, e] of by) { const o = mesh(mergeGeometries(e.list), m); o.castShadow = e.cast; g.add(o); }
  for (const [o, m] of kept) { m.decompose(o.position, o.quaternion, o.scale); g.add(o); }
  return g;
}

// ------------------------------------------------------------------ circuit boards
const css = (hex) => '#' + new THREE.Color(hex).getHexString();
// Paints a board: copper traces under the solder mask, plated vias and pads, silkscreen.
// draw(k) gets { c, W, H, pad, text, line, u } with positions in board units from the centre.
export function pcbSkin(w, h, color, draw, { ppu = 760, traces = 46, seed = 5, round = false } = {}) {
  const W = Math.min(1600, Math.round(w * ppu)), H = Math.round(W * h / w), u = W / w, rnd = seeded(seed);
  const cv = document.createElement('canvas'), orm = document.createElement('canvas'); cv.width = orm.width = W; cv.height = orm.height = H;
  const c = cv.getContext('2d'), o = orm.getContext('2d'), base = new THREE.Color(color), lift = base.clone().lerp(new THREE.Color(0xffffff), 0.13);
  c.fillStyle = css(base); c.fillRect(0, 0, W, H); o.fillStyle = 'rgb(0,104,24)'; o.fillRect(0, 0, W, H);
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = css(lift);
  const via = (x, y, r) => { c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#101010'; c.beginPath(); c.arc(x, y, r * 0.48, 0, 7); c.fill(); o.fillStyle = 'rgb(0,80,220)'; o.beginPath(); o.arc(x, y, r, 0, 7); o.fill(); };
  const vias = [];
  for (let i = 0; i < traces; i++) {
    let x = rnd() * W, y = rnd() * H, a = Math.floor(rnd() * 8) * Math.PI / 4; const lanes = 1 + (rnd() * 4 | 0), lw = Math.max(1.4, u * 0.0045);
    const run = [[x, y]]; for (let s = 0; s < 4; s++) { const L = u * (0.05 + rnd() * 0.22); x += Math.cos(a) * L; y += Math.sin(a) * L; run.push([x, y]); a += (rnd() < 0.5 ? 1 : -1) * Math.PI / 4; }
    c.lineWidth = lw; for (let l = 0; l < lanes; l++) { c.beginPath(); run.forEach(([px, py], j) => c[j ? 'lineTo' : 'moveTo'](px + l * lw * 2.6, py + l * lw * 2.6)); c.stroke(); }
    if (rnd() < 0.7) vias.push([x, y]);
  }
  vias.forEach(([x, y]) => via(x, y, u * 0.0085));
  const X = (x) => W / 2 + x * u, Y = (y) => H / 2 + y * u;
  draw?.({ c, W, H, u,
    pad(x, y, a, b = a, r = 0) { for (const [k, s] of [[c, '#d8b35a'], [o, 'rgb(0,76,230)']]) { k.fillStyle = s; k.beginPath(); if (r) k.arc(X(x), Y(y), a * u, 0, 7); else k.rect(X(x - a / 2), Y(y - b / 2), a * u, b * u); k.fill(); } },
    hole(x, y, r) { via(X(x), Y(y), r * u); },
    text(s, x, y, size, turn = 0, align = 'center') { c.save(); c.translate(X(x), Y(y)); c.rotate(turn); c.fillStyle = 'rgba(244,246,248,.92)'; c.font = `600 ${size * u}px "JetBrains Mono", Consolas, monospace`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, 0, 0); c.restore(); },
    line(x, y, a, b) { c.strokeStyle = 'rgba(244,246,248,.8)'; c.lineWidth = Math.max(1.2, u * 0.004); c.strokeRect(X(x - a / 2), Y(y - b / 2), a * u, b * u); },
    ring(x, y, r) { c.strokeStyle = 'rgba(244,246,248,.8)'; c.lineWidth = Math.max(1.2, u * 0.004); c.beginPath(); c.arc(X(x), Y(y), r * u, 0, 7); c.stroke(); },
  });
  const map = new THREE.CanvasTexture(cv), rm = new THREE.CanvasTexture(orm); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = rm.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1 });
}
// flat board, components go on y = 0
export function board(w, h, color, draw, opts = {}) {
  const t = opts.t ?? 0.016, edge = std(new THREE.Color(color).lerp(new THREE.Color(0xc9b27a), 0.35), 0.6);
  const top = mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), pcbSkin(w, h, color, draw, opts), 0, 0.0006, 0); top.castShadow = false;
  return group(block(w, t, h, edge, 0, -t / 2, 0), top);
}

// ------------------------------------------------------------------ components (sitting on y = 0)
export function chip(w, d, h = 0.016, legs = 0, four = false) { // legs per side
  const g = group(block(w, h, d, M.epoxy, 0, h / 2 + 0.003, 0), cyl(Math.min(w, d) * 0.06, 0.0012, M.ceramic, -w * 0.36, h + 0.0036, -d * 0.34, 12));
  const p = legs ? Math.min(w, four ? d : w) / (legs + 0.6) : 0;
  for (let i = 0; i < legs; i++) for (const s of [-1, 1]) {
    const k = (i - (legs - 1) / 2) * p;
    g.add(block(p * 0.42, 0.005, 0.02, M.nickel, k, 0.0035, s * (d / 2 + 0.008)));
    if (four) g.add(block(0.02, 0.005, p * 0.42, M.nickel, s * (w / 2 + 0.008), 0.0035, k * d / w));
  }
  return g;
}
export function shield(w, d, h = 0.028) { return group(box(w, h, d, M.nickel, 0, h / 2 + 0.002, 0, 0.005), block(w * 0.9, 0.001, d * 0.9, M.steel, 0, h + 0.0024, 0)); }
export function pins(n, { along = 'x', rows = 1, tall = 0.075, down = 0 } = {}) { // male header
  const p = 0.0254, g = new THREE.Group();
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * p, b = (r - (rows - 1) / 2) * p, [x, z] = along === 'x' ? [a, b] : [b, a];
    g.add(block(p * 0.94, 0.024, p * 0.94, M.socket, x, 0.012, z), block(0.0068, tall + down, 0.0068, M.gold, x, (tall - down) / 2, z));
  }
  return g;
}
export function sockets(n, { along = 'x', rows = 1, h = 0.085 } = {}) { // female header
  const p = 0.0254, L = n * p, D = rows * p, g = group(along === 'x' ? box(L, h, D, M.socket, 0, h / 2, 0, 0.002) : box(D, h, L, M.socket, 0, h / 2, 0, 0.002));
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * p, b = (r - (rows - 1) / 2) * p, [x, z] = along === 'x' ? [a, b] : [b, a];
    g.add(block(0.011, 0.0012, 0.011, M.hole, x, h + 0.0004, z));
  }
  return g;
}
export function smd(n, w, d, seed = 3, avoid = []) { // scattered resistors, capacitors, LEDs
  const rnd = seeded(seed), g = new THREE.Group(); let guard = 0;
  while (g.children.length < n * 3 && guard++ < n * 30) {
    const x = (rnd() - 0.5) * w, z = (rnd() - 0.5) * d;
    if (avoid.some(([ax, az, aw, ad]) => Math.abs(x - ax) < aw / 2 + 0.02 && Math.abs(z - az) < ad / 2 + 0.02)) continue;
    const big = rnd() < 0.25 ? 1.6 : 1, turn = rnd() < 0.5, l = 0.017 * big, k = 0.009 * big, y = 0.0045 * big, body = rnd() < 0.55 ? M.tan : M.ceramic;
    const put = (a, dx, m) => g.add(turn ? block(k, y * 2, a, m, x, y, z + dx) : block(a, y * 2, k, m, x + dx, y, z));
    put(l * 0.6, 0, body); put(l * 0.22, -l * 0.41, M.nickel); put(l * 0.22, l * 0.41, M.nickel);
  }
  return g;
}
export function can(r, h, cap = M.nickel) { // electrolytic capacitor
  return group(block(r * 2.1, 0.014, r * 2.1, M.black, 0, 0.007, 0), lathe([[r, 0.012], [r, h * 0.18], [r * 0.93, h * 0.25], [r, h * 0.3], [r, h - r * 0.16], [r * 0.86, h], [0, h]], M.steel, 32),
    mesh(new THREE.CircleGeometry(r * 0.84, 32).rotateX(-Math.PI / 2), cap, 0, h + 0.001, 0), mesh(new THREE.CircleGeometry(r * 0.84, 20, Math.PI * 0.72, Math.PI * 0.56).rotateX(-Math.PI / 2), M.black, 0, h + 0.002, 0));
}
export function inductor(s, h, text) { return group(box(s, h, s, M.ceramic, 0, h / 2, 0, 0.012), box(s * 0.3, h * 0.3, s * 1.03, M.nickel, 0, h * 0.16, 0, 0.004), text ? decal(text, s * 0.8, s * 0.4, 0, h + 0.001, 0, '#c9cdd2') : []); }
export function usbC() { return group(box(0.09, 0.032, 0.073, M.nickel, 0, 0.018, 0, 0.014), box(0.012, 0.02, 0.055, M.hole, 0.041, 0.018, 0, 0.008)); }
export function button(s = 0.05) { return group(box(s, 0.02, s, M.nickel, 0, 0.01, 0, 0.004), cyl(s * 0.27, 0.014, M.black, 0, 0.026, 0, 20)); }
export function screw(r = 0.03, hex = false) {
  const g = group(cyl(r, r * 0.55, M.steel, 0, r * 0.27, 0, 28, r * 1.02));
  if (hex) g.add(cyl(r * 0.5, 0.002, M.hole, 0, r * 0.55, 0, 6)); else g.add(block(r * 1.25, 0.002, r * 0.26, M.hole, 0, r * 0.55, 0), block(r * 0.26, 0.002, r * 1.25, M.hole, 0, r * 0.55, 0));
  return g;
}
export const standoff = (r, h, m = M.alu) => cyl(r, h, m, 0, h / 2, 0, 6);

// printed or laser-etched text lying flat on a part
export function decal(text, w, h, x, y, z, color = '#e8eaed', font = '600 {}px "Helvetica Neue", Arial, sans-serif') {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); const c = cv.getContext('2d'), lines = text.split('\n');
  let s = cv.height / lines.length * 0.8; c.font = font.replace('{}', s); const wide = Math.max(...lines.map((l) => c.measureText(l).width)); if (wide > 490) s *= 490 / wide;
  c.font = font.replace('{}', s); c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach((l, i) => c.fillText(l, 256, cv.height * (i + 0.5) / lines.length));
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const o = mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), x, y, z); o.castShadow = false; return o;
}

// jumper wire with the black plug on each end
const wires = {};
export const wireMat = (color) => (wires[color] ||= std(color, 0.46));
export function wire(a, b, lift, color, sway = 0, { r = 0.0085, plug = 0.09, mat, plugMat = M.socket, tipMat = M.nickel } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), up = plug * 0.9, A1 = A.clone().setY(A.y + up), B1 = B.clone().setY(B.y + up);
  const c = new THREE.CatmullRomCurve3([A1, A1.clone().add(new THREE.Vector3(0, lift * 0.5, sway * 0.25)), A1.clone().lerp(B1, 0.5).add(new THREE.Vector3(0, lift, sway)), B1.clone().add(new THREE.Vector3(0, lift * 0.42, sway * 0.35)), B1]);
  const g = group(mesh(new THREE.TubeGeometry(c, 44, r, 8), mat || wireMat(color)));
  if (plug) for (const p of [A, B]) g.add(box(0.024, plug, 0.024, plugMat, p.x, p.y + plug / 2, p.z, 0.003), block(0.012, plug * 0.3, 0.0246, tipMat, p.x, p.y + plug * 0.55, p.z));
  return g;
}
export const cord = (pts, r, m, seg = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 12), m);

// pale workbench that fades out at the edges
export function bench(w, d) {
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), rnd = seeded(77);
  c.fillStyle = '#dcc9a6'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    const y = rnd() * S, amp = 2 + rnd() * 9, ph = rnd() * 6, L = 200 + rnd() * 900, x0 = rnd() * S - 200;
    c.strokeStyle = rnd() < 0.6 ? `rgba(150,112,66,${0.03 + rnd() * 0.09})` : `rgba(255,244,220,${0.05 + rnd() * 0.12})`; c.lineWidth = 0.6 + rnd() * 2.6;
    c.beginPath(); for (let k = 0; k <= 12; k++) c.lineTo(x0 + L * k / 12, y + Math.sin(ph + k * 0.5) * amp); c.stroke();
  }
  for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(70,48,28,${0.1 + rnd() * 0.25})`; c.beginPath(); c.ellipse(rnd() * S, rnd() * S, 1 + rnd() * 4, 0.7 + rnd() * 1.5, rnd() * 3, 0, 7); c.fill(); }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const f = document.createElement('canvas'); f.width = f.height = 256; const k = f.getContext('2d'), gr = k.createRadialGradient(128, 128, 60, 128, 128, 127); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); k.fillStyle = gr; k.fillRect(0, 0, 256, 256);
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, alphaMap: new THREE.CanvasTexture(f), transparent: true, roughness: 0.55, depthWrite: false }));
  o.receiveShadow = true; o.renderOrder = -1; return o;
}
