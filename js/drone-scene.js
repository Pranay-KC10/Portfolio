// Scroll-driven exploded view of the capstone drone.
// Loaded lazily by home.js; resolves once the first frame is on screen.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { breathe, easel, fetchPacked, warm, unveil, pace, paused, M, std, plastic, surface, box, block, cyl, group, rot, at, bake, board, chip, shield, pins, smd, usbC, button, mesh, wire } from './parts.js';

// Model axes: x = right wing, y = up, z = tail (the nose points to -z). Units are metres.
// Values are how far each part travels when the airframe comes apart.
const EXPLODE = {
  part_9:  [0, 0, -0.27],      // nose pod
  part_13: [0, 0.15, -0.36],   // nose cover
  part_7:  [0, 0, -0.12],      // forward body
  part_14: [0, 0, 0],          // centre body
  part_10: [0, 0.2, 0],        // hatch
  part_4:  [0, 0, 0.13],       // tail section
  part_8:  [0, 0, 0.27],       // tail mount
  part_3:  [-0.08, 0, 0],      // wing-root ribs
  part_15: [0.08, 0, 0],
  part_2:  [-0.19, 0, 0],      // wing panel
  part_1:  [-0.28, 0, 0],      // outer wing
  part_0:  [-0.37, 0.05, 0],   // winglet
  part_5:  [-0.06, -0.06, -0.2],
  part_6:  [-0.06, 0.08, -0.2],
  part_11: [0.06, -0.06, -0.2],
  part_12: [0.06, 0.08, -0.2],
};
const MIRRORED = ['part_0', 'part_1', 'part_2']; // the CAD only includes one wing

// [part, text, dx, dy, shown on small screens]
const LABELS = [
  ['part_13', 'Nose cover', 0, -58, true],
  ['part_10', 'Hatch', 0, -62, true],
  ['ccu', 'Flight control board', 0, 74, true],
  ['daq', 'RF data board', 0, 66, true],
  ['part_2', 'Wing panel', 0, -56, false],
  ['part_0', 'Winglet', 0, -48, false],
  ['part_15', 'Wing-root rib', 0, -58, false],
  ['lift', 'Lift motor', 0, 52, false],
  ['push', 'Pusher motor', 0, 50, false],
];

// The two boards the team designed, laid out from the Altium renders. Units here are 100 mm.
const yellow = () => plastic(0xf0b51c, 0.4);
async function controlBoard() {
  const y = yellow(), X = (px) => (px - 396) / 682 * 1.7, Z = (py) => (py - 215) / 340 * 0.85, put = (o, px, py, r = 0) => { o.position.set(X(px), 0, Z(py)); o.rotation.y = r; return o; };
  const can = () => group(box(0.09, 0.07, 0.1, M.black, 0, 0.035, 0, 0.006), ...[-0.02, 0.02].map((x) => cyl(0.012, 0.004, M.nickel, x, 0.071, 0, 14)));
  const base = board(1.7, 0.85, 0x1d5a2c, (k) => {
    k.c.fillStyle = '#3f7a35'; k.c.fillRect(k.W * 0.04, k.H * 0.07, k.W * 0.09, k.H * 0.84); k.c.fillRect(k.W * 0.1, k.H * 0.1, k.W * 0.05, k.H * 0.3);
    for (const x of [-0.8, 0.8]) for (const z of [-0.375, 0.375]) { k.pad(x, z, 0.034, 0, 1); k.hole(x, z, 0.022); }
    k.line(X(387), Z(85), 0.14, 0.1); ['CENTRAL', 'CONTROL', 'UNIT'].forEach((s, i) => k.text(s, X(387), Z(74 + i * 11), 0.026)); k.line(X(668), Z(97), 0.17, 0.085); ['FLIGHT', 'CONTROLLER'].forEach((s, i) => k.text(s, X(668), Z(91 + i * 12), 0.027));
    k.text('GPS', X(672), Z(330), 0.026, Math.PI / 2); k.text('DAQ CAN', X(438), Z(333), 0.026); k.text('RADAR CAN', X(250), Z(338), 0.026); k.text('CCU USB', X(313), Z(329), 0.026); k.text('Power USB', X(120), Z(373), 0.026); k.text('FC USB', X(537), Z(113), 0.026); k.text('IMU', X(421), Z(243), 0.024, Math.PI / 2);
    for (let i = 0; i < 9; i++) for (const x of [606, 664]) k.pad(X(x), Z(288 + i * 6.6), 0.012, 0.011);
  }, { ppu: 940, traces: 110, seed: 88 });
  await breathe();
  const parts = [put(chip(0.18, 0.18, 0.018, 18, true), 274, 195), put(chip(0.18, 0.18, 0.018, 18, true), 556, 205), put(chip(0.05, 0.045, 0.014, 4), 383, 181), put(chip(0.05, 0.045, 0.014, 4), 252, 301), put(chip(0.045, 0.045, 0.014, 4), 476, 152), put(chip(0.03, 0.03, 0.012), 396, 215), put(chip(0.03, 0.03, 0.012), 620, 220),
    put(group(box(0.27, 0.13, 0.17, y, 0, 0.065, 0, 0.03), box(0.012, 0.09, 0.13, M.hole, -0.134, 0.065, 0, 0.004)), 72, 235), put(group(box(0.11, 0.08, 0.065, y, 0, 0.04, 0, 0.012), ...[-0.026, 0.026].map((x) => cyl(0.014, 0.004, M.gold, x, 0.081, 0, 16))), 238, 68),
    put(usbC(), 537, 60, Math.PI / 2), put(usbC(), 180, 372, -Math.PI / 2), put(usbC(), 311, 372, -Math.PI / 2), put(can(), 250, 370), put(can(), 440, 370), put(pins(5, { along: 'z', rows: 2 }), 340, 132), put(pins(5, { along: 'z', rows: 2 }), 335, 262), put(pins(5, { along: 'z', rows: 2 }), 505, 152), put(pins(5, { rows: 2 }), 588, 141), put(button(0.034), 277, 105), put(button(0.034), 340, 177), put(button(0.034), 576, 302)];
  await breathe();
  parts.push(smd(150, 1.5, 0.66, 45, [[-0.304, -0.05, 0.24, 0.24], [0.399, -0.025, 0.24, 0.24], [-0.81, 0.05, 0.3, 0.2], [0.598, 0.247, 0.18, 0.18], [-0.02, -0.33, 0.2, 0.16], [0.68, -0.3, 0.24, 0.16], [-0.394, -0.367, 0.14, 0.1], [0.35, -0.38, 0.14, 0.1]]));
  await breathe();
  return bake(group(base, ...parts));
}
function dataBoard() {
  const y = yellow(), X = (px) => (px - 326) / 573 * 0.75, Z = (py) => (py - 330) / 600 * 0.78, put = (o, px, py, r = 0) => { o.position.set(X(px), 0, Z(py)); o.rotation.y = r; return o; };
  return bake(group(board(0.75, 0.78, 0x1d5a2c, (k) => {
    k.c.fillStyle = '#4a7f3d'; k.c.fillRect(k.W * 0.79, k.H * 0.35, k.W * 0.17, k.H * 0.28); k.c.fillRect(k.W * 0.43, k.H * 0.72, k.W * 0.28, k.H * 0.22); k.line(X(530), Z(512), 0.15, 0.105); ['RSSI Data', 'Acquisition', 'Board'].forEach((s, i) => k.text(s, X(530), Z(490 + i * 22), 0.023));
    k.text('SW2', X(323), Z(288), 0.022); k.text('SW1', X(393), Z(288), 0.022); k.text('ANT1', X(517), Z(232), 0.024, -Math.PI / 2);
  }, { ppu: 1700, traces: 40, seed: 52 }), put(group(block(0.29, 0.012, 0.2, std(0x26282b, 0.6), 0, 0.006, 0), at(shield(0.2, 0.18, 0.03), 0.03, 0.012, 0)), 156, 312), put(chip(0.05, 0.055, 0.016, 4), 222, 82, Math.PI / 2), put(chip(0.045, 0.08, 0.02, 3), 270, 495, Math.PI / 2), put(button(0.062), 323, 343), put(button(0.062), 393, 343), put(usbC(), 76, 570, Math.PI),
    put(group(box(0.11, 0.1, 0.13, M.black, 0, 0.05, 0, 0.01), ...[-0.03, 0.03].map((z) => cyl(0.017, 0.004, M.nickel, 0, 0.101, z, 16))), 72, 78), put(group(box(0.12, 0.08, 0.085, y, 0, 0.04, 0, 0.014), ...[-0.03, 0.03].map((x) => cyl(0.014, 0.004, M.gold, x, 0.081, 0, 16))), 406, 612), put(box(0.12, 0.03, 0.1, M.nickel, 0, 0.015, 0, 0.004), 372, 88),
    smd(46, 0.62, 0.66, 64, [[-0.2, -0.02, 0.34, 0.26], [0.04, 0.02, 0.2, 0.12], [0.27, 0.24, 0.2, 0.14], [-0.33, -0.32, 0.16, 0.18], [0.1, 0.36, 0.18, 0.14], [0.06, -0.31, 0.16, 0.14]])));
}

// Lift booms and motors, laid out from photos of the real aircraft: a carbon rod along each wing root with a
// motor at both ends, plus a pusher at the tail. Same 100 mm units as the boards.
const carbon = std(0x17191c, 0.34, 0.3), clamp = surface(std(0xe9ecef, 0.7), { layers: 0.03, amp: 0.25 }), bell = std(0x1f5fae, 0.28, 0.75), blade = std(0x121316, 0.42, 0.1);
function propeller(r) {
  const s = new THREE.Shape(); s.moveTo(0, -0.05); s.bezierCurveTo(r * 0.25, -0.13, r * 0.6, -0.1, r, -0.02); s.lineTo(r * 0.995, 0.03); s.bezierCurveTo(r * 0.6, 0.07, r * 0.25, 0.08, 0, 0.05);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false, curveSegments: 10 }), g = group(cyl(0.075, 0.05, blade, 0, 0, 0, 28), cyl(0.035, 0.09, M.nickel, 0, 0.02, 0, 6));
  for (const a of [0, Math.PI]) { const b = mesh(geo, blade), h = group(b); b.rotation.x = -Math.PI / 2 + 0.24; h.rotation.y = a; g.add(h); }
  const out = bake(g); out.userData.keep = true; return out;
}
function motor(r, prop) { // stands on y = 0, shaft up
  const g = group(cyl(r, 0.035, M.black, 0, 0.018, 0, 40), cyl(r * 0.86, 0.1, M.copper, 0, 0.085, 0, 24), cyl(r, 0.1, bell, 0, 0.165, 0, 48, r * 1.02), cyl(r * 0.72, 0.02, bell, 0, 0.225, 0, 40), cyl(r * 0.5, 0.004, M.hole, 0, 0.236, 0, 32), cyl(0.03, 0.12, M.nickel, 0, 0.28, 0, 20));
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; g.add(rot(at(block(0.012, 0.06, 0.004, M.nickel), Math.cos(a) * r * 1.012, 0.115, Math.sin(a) * r * 1.012), 0, -a + Math.PI / 2, 0)); }
  const p = propeller(prop); p.position.y = 0.33; g.add(p); g.userData.prop = p; return g;
}
function boom(side) {
  const g = group(rot(cyl(0.085, 4.5, carbon, 0, 0, 0, 28), Math.PI / 2, 0, 0)), props = [];
  for (const [z, d] of [[-2.1, 1], [2.1, -1]]) {
    g.add(box(0.3, 0.22, 0.34, clamp, 0, 0.02, z, 0.05), cyl(0.17, 0.05, clamp, 0, 0.14, z, 40)); for (const x of [-0.1, 0.1]) g.add(cyl(0.022, 0.03, M.steel, x, 0.13, z + d * 0.14, 12));
    const m = motor(0.15, 0.92); m.position.set(0, 0.165, z); g.add(m); props.push(m.userData.prop); m.userData.prop.rotation.y = side * z * 0.35 + 0.5;
    for (const x of [-0.045, 0, 0.045]) g.add(wire([x, 0.2, z + d * 0.14], [x * 0.8, 0.085, z + d * 0.46], 0.09, 0x1b1c1f, 0, { r: 0.013, plug: 0 }));
  }
  const mark = new THREE.Object3D(); mark.position.set(0, 0.36, 2.1); mark.userData.keep = true; g.add(mark);
  return { g: bake(g), props, mark };
}
function pusher() {
  const m = motor(0.17, 0.85), g = group(rot(box(0.42, 0.16, 0.36, clamp, 0, 0, 0, 0.05), Math.PI / 2, 0, 0), rot(at(m, 0, 0, 0.08), Math.PI / 2, 0, 0));
  return { g: bake(g), props: [m.userData.prop] };
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ramp = (v, a, b) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

export async function initDrone({ section, stage, canvas, labelLayer, reduced }) {
  const renderer = easel(canvas);

  const scene = new THREE.Scene();
  await breathe();
  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(-1.5, 2.5, -1);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.004; Object.assign(key.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: 0.5, far: 6 });
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 30);

  const gltf = await new GLTFLoader().parseAsync(await fetchPacked('assets/models/drone-parts.glb'), '');
  await breathe();

  // ---- airframe ----
  // foamed LW-PLA is matte with clear layer lines; body sections were printed nose-up, wings on end
  const foam = (axis) => surface(new THREE.MeshStandardMaterial({ roughness: 0.74 }), { layers: 0.008, amp: 0.2, axis }), skins = [foam('z'), foam('x')], trims = [foam('z'), foam('x')];
  const drone = new THREE.Group();
  scene.add(drone);
  const parts = {};
  const movers = [];
  const source = Object.fromEntries(gltf.scene.children.map((n) => [n.name, n]));
  const origin = source.part_14.position.clone();
  origin.z -= 0.1;

  const ACCENTED = new Set(['part_13', 'part_10', 'part_0', 'part_8']);
  for (const [name, off] of Object.entries(EXPLODE)) {
    const mesh = source[name];
    if (!mesh) continue;
    mesh.position.sub(origin);
    mesh.material = (ACCENTED.has(name) ? trims : skins)[/^part_(0|1|2|3|15)$/.test(name) ? 1 : 0]; mesh.castShadow = mesh.receiveShadow = true;
    const far = Math.hypot(...off);
    const add = (m, sx) => {
      drone.add(m);
      const base = m.position.clone();
      const vec = new THREE.Vector3(off[0] * sx, off[1], off[2]);
      movers.push({ m, base, vec, delay: (0.45 - Math.min(far, 0.45)) * 0.9 });
      return m;
    };
    if (MIRRORED.includes(name)) {
      const twin = mesh.clone();
      twin.position.x *= -1;
      twin.scale.x = -1;
      add(twin, -1);
    }
    parts[name] = add(mesh, 1);
  }

  await breathe();
  // boards ride inside the body and lift out under the hatch and the nose cover
  for (const [name, make, pos, vec] of [['ccu', controlBoard, [0, -0.012, 0.09], [0, 0.13, 0]], ['daq', dataBoard, [0, -0.012, -0.17], [0, 0.085, -0.27]]]) {
    await breathe(); const b = await make(); b.scale.setScalar(0.1); b.position.set(...pos); b.rotation.y = Math.PI; drone.add(b); parts[name] = b; movers.push({ m: b, base: b.position.clone(), vec: new THREE.Vector3(...vec), delay: 0.2 });
  }

  const props = [];
  const fit3 = (b, pos, vec, delay) => { b.g.scale.setScalar(0.1); b.g.position.set(...pos); drone.add(b.g); props.push(...b.props); movers.push({ m: b.g, base: b.g.position.clone(), vec: new THREE.Vector3(...vec), delay }); return b; };
  for (const side of [-1, 1]) { await breathe(); const b = fit3(boom(side), [side * 0.207, -0.004, 0.055], [side * 0.05, -0.12, 0], 0.15); if (side < 0) parts.lift = b.mark; }
  await breathe(); parts.push = fit3(pusher(), [-0.004, -0.002, 0.286], [0, 0, 0.36], 0).g;

  // ---- signal field: an illustration of the coverage map, not measured data ----
  const N = innerWidth < 700 ? 80 : 120;
  const grid = new Float32Array(N * N * 3);
  for (let i = 0, k = 0; i < N; i++) for (let j = 0; j < N; j++) {
    grid[k++] = (i / (N - 1) - 0.5) * 5;
    grid[k++] = 0;
    grid[k++] = (j / (N - 1) - 0.5) * 5;
  }
  const fieldGeo = new THREE.BufferGeometry();
  fieldGeo.setAttribute('position', new THREE.BufferAttribute(grid, 3));
  const fieldMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      uT: { value: 0 }, uReveal: { value: 0 }, uPx: { value: 1 }, uNarrow: { value: 0 },
      uLow: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() },
    },
    vertexShader: `
      uniform float uT, uReveal, uPx, uNarrow; varying float vS; varying float vA;
      float bump(vec2 p, vec2 c, float r){ return exp(-dot(p-c,p-c)/(r*r)); }
      void main(){
        vec3 p = position;
        vec2 q = p.xz + vec2(0., -uT*.22);
        float s = .5 + .28*sin(q.x*1.9+.6)*cos(q.y*1.6) + .22*sin(q.x*.8 - q.y*2.3 + 1.7);
        s = clamp(s, 0., 1.);
        float d = length(p.xz);
        float wave = bump(vec2(d,0.), vec2(uReveal*3.4,0.), .22) * (1.-uReveal);
        vA = smoothstep(uReveal*3.6, uReveal*3.6-.7, d) * smoothstep(2.6, 1.1, d) * step(.001,uReveal);
        p.y = -.52 + s*.3*uReveal + wave*.12;
        vS = s;
        vec4 mv = modelViewMatrix * vec4(p,1.);
        gl_Position = projectionMatrix * mv;
        vec2 ndc = gl_Position.xy / gl_Position.w;
        vA *= mix(smoothstep(-.35, .15, ndc.x), smoothstep(-.45, .05, ndc.y), uNarrow); // keep the caption clear
        gl_PointSize = uPx * (5. + 9.*s) / -mv.z;
      }`,
    fragmentShader: `
      uniform vec3 uLow, uHigh; varying float vS; varying float vA;
      void main(){
        float r = length(gl_PointCoord-.5);
        if(r>.5) discard;
        gl_FragColor = vec4(mix(uLow,uHigh,smoothstep(.25,.85,vS)), vA*(.35+.65*vS)*smoothstep(.5,.35,r));
        #include <colorspace_fragment>
      }`,
  });
  const field = new THREE.Points(fieldGeo, fieldMat);
  field.frustumCulled = false;
  scene.add(field);

  // ---- colours follow the site theme ----
  const applyTheme = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    skins.forEach((m) => m.color.set(dark ? 0xcac9c4 : 0xcbc9c3));
    const css = getComputedStyle(document.documentElement), pick = (n) => css.getPropertyValue(n).trim();
    trims.forEach((m) => m.color.set(pick('--model')));
    fieldMat.uniforms.uLow.value.set(pick('--field-lo'));
    fieldMat.uniforms.uHigh.value.set(pick('--field-hi'));
    renderer.exposure = dark ? 0.78 : 0.86;
    dirty = true;
  };
  let dirty = true;
  new MutationObserver(applyTheme).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  applyTheme();

  // ---- labels ----
  const labels = LABELS.map(([part, text, dx, dy, small]) => {
    const el = document.createElement('div');
    el.className = 'dlabel' + (dy > 0 ? ' below' : '') + (small ? '' : ' wide-only');
    el.style.setProperty('--len', Math.abs(dy) + 'px');
    el.innerHTML = `<i></i><span>${text}</span>`;
    labelLayer.append(el);
    return { el, part: parts[part], dx };
  });

  let W = 1, H = 1, narrow = false;
  const resize = () => {
    W = stage.clientWidth; H = stage.clientHeight;
    narrow = W < 860;
    renderer.setSize(W, H);
    camera.aspect = W / H;
    // keep the aircraft clear of the caption: right on desktop, up on phones
    if (narrow) camera.setViewOffset(W, H, 0, H * 0.13, W, H);
    else camera.setViewOffset(W, H, -W * 0.18, 0, W, H);
    camera.updateProjectionMatrix();
    fieldMat.uniforms.uNarrow.value = narrow ? 1 : 0;
    fieldMat.uniforms.uPx.value = renderer.getPixelRatio() * H / 420;
    dirty = true;
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  const captions = [...section.querySelectorAll('.drone-cap')];
  const target = () => {
    if (reduced) return 0.5;
    const r = section.getBoundingClientRect();
    return clamp01(-r.top / Math.max(1, r.height - H));
  };

  let shown = -1; const v = new THREE.Vector3();
  let p = target(), mx = 0, my = 0, cx = 0, cy = 0;
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5;
  });

  function frame(now, dt) {
    const k = 1 - Math.exp(-dt * 7);
    p += (target() - p) * (reduced ? 1 : k);
    cx += (mx - cx) * k; cy += (my - cy) * k;
    const t = reduced ? 0 : now / 1000;

    const out = ramp(p, 0.06, 0.36) * (1 - ramp(p, 0.62, 0.8));
    const fly = ramp(p, 0.74, 0.94);
    for (const { m, base, vec, delay } of movers) {
      const e = ramp(out, delay, delay + 0.6);
      m.position.copy(base).addScaledVector(vec, e);
    }

    drone.rotation.y = mix(mix(-0.65, narrow ? 0.95 : 0.5, ramp(p, 0, 0.42)), 2.7, ramp(p, 0.58, 1)) + cx * 0.35;
    drone.rotation.z = fly * Math.sin(t * 0.9) * 0.07;
    drone.rotation.x = fly * Math.sin(t * 0.7) * 0.03;
    drone.position.y = 0.02 * Math.sin(t * 1.2) * (1 - out) + fly * 0.12;

    if (!reduced) props.forEach((o, i) => { o.rotation.y += dt * (i % 2 ? -1 : 1) * (0.25 * (1 - out) + 26 * fly); });

    const fit = narrow ? Math.max(1, 0.95 / camera.aspect) : Math.max(1, 1.75 / camera.aspect);
    const dist = mix(mix(narrow ? 3.1 : 2.35, narrow ? 3.65 : 3.3, out), 3.1, fly) * (narrow ? 0.9 : 1) * fit;
    const el = mix(mix(0.42, 0.72, out), 0.46, fly) + cy * 0.2;
    camera.position.set(0, Math.sin(el) * dist, Math.cos(el) * dist);
    camera.lookAt(0, 0, 0);

    field.visible = fly > 0.001;
    fieldMat.uniforms.uReveal.value = fly;
    fieldMat.uniforms.uT.value = t;
    renderer.draw(scene, camera); renderer.show();

    const show = ramp(out, 0.82, 1);
    labelLayer.style.opacity = show;
    if (show > 0) {
      scene.updateMatrixWorld();
      for (const l of labels) {
        l.part.getWorldPosition(v).project(camera);
        l.el.style.transform = `translate(${((v.x + 1) / 2 * W + l.dx).toFixed(1)}px, ${((1 - v.y) / 2 * H).toFixed(1)}px)`;
      }
    }
    const active = p < 0.2 ? 0 : p < 0.7 ? 1 : 2;
    if (!reduced && active !== shown) { shown = active; captions.forEach((c, i) => c.classList.toggle('on', i === active)); }
  }

  await warm(renderer, scene, camera);
  await unveil(renderer, scene, camera); await breathe(); frame(performance.now(), 0);
  let visible = false, raf = 0, last = 0;
  const keepUp = pace(renderer, resize);
  const loop = (now) => {
    raf = 0;
    if (!visible) return;
    const gap = Math.max(0, now - last), dt = Math.min(0.05, gap / 1000); last = now; // the first frame can be stamped before the clock started
    if (!paused() && (!reduced || dirty)) { keepUp(gap); frame(now, dt); dirty = false; }
    raf = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }).observe(stage);
}
