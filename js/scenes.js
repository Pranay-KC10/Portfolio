// The two hardware projects, rebuilt in code from photos of the real builds. Units: 1 = 100 mm.
import * as THREE from 'three';
import { createStage, isDark } from './stage.js';
import { breathe, M, std, printed, plastic, rubber, glow, mesh, box, block, cyl, lathe, group, rot, at, bake, board, chip, shield, pins, sockets, smd, can, inductor, usbC, button, screw, standoff, decal, wire, cord } from './parts.js';

const HALF = Math.PI / 2;
function shadowFloor(st, y) {
  const m = new THREE.ShadowMaterial({ opacity: 0.2 }), f = new THREE.Mesh(new THREE.PlaneGeometry(14, 14).rotateX(-HALF), m);
  f.position.y = y; f.receiveShadow = true; st.scene.add(f);
  st.onFrame((t, dt, e) => { f.visible = e < 0.98; m.opacity = (isDark() ? 0.45 : 0.2) * (1 - e); });
}
// wires that fade away when the model comes apart need their own see-through materials
function looms() {
  const mats = {}, soft = (c, r = 0.46, m = 0) => (mats[c] ||= std(c, r, m, { transparent: true }));
  const opts = () => ({ plugMat: soft(0x141517, 0.7), tipMat: soft(0xdadde0, 0.22, 0.95) }), list = [];
  return {
    add(a, b, lift, color, sway = 0, o = {}) { list.push(wire(a, b, lift, color, sway, { mat: soft(color), ...opts(), ...o })); }, soft, list,
    bake(parent) { this.g = bake(group(...list)); parent.add(this.g); }, fade(v) { this.g.visible = v > 0.01; Object.values(mats).forEach((m) => { m.opacity = v; }); },
  };
}
const TERM = plastic(0x1f62c2, 0.45);
const terminal = () => group(box(0.1, 0.1, 0.1, TERM, 0, 0.05, 0, 0.006), ...[-0.024, 0.024].flatMap((x) => [cyl(0.015, 0.004, M.nickel, x, 0.101, 0, 18), block(0.024, 0.002, 0.005, M.hole, x, 0.1035, 0), block(0.03, 0.036, 0.004, M.hole, x, 0.03, 0.0505)]));
const usbA = (blue) => group(box(0.13, 0.066, 0.145, M.nickel, 0, 0.033, 0, 0.004), block(0.006, 0.05, 0.124, M.hole, 0.064, 0.033, 0), block(0.012, 0.014, 0.1, blue ? std(0x2b63c4, 0.4) : M.white, 0.064, 0.04, 0));

// ------------------------------------------------------------------ RF mapping robot
const PLATE = () => printed(0x646b76, 0.56, 0.0115);
function dogbone(L, D, waist, t, m, hole) {
  const x = L / 2, z = D / 2, r = 0.09, s = new THREE.Shape();
  s.moveTo(-x + r, -z);
  s.lineTo(-x * 0.72, -z); s.bezierCurveTo(-x * 0.48, -z, -x * 0.55, -waist, -x * 0.3, -waist);
  s.lineTo(x * 0.3, -waist); s.bezierCurveTo(x * 0.55, -waist, x * 0.48, -z, x * 0.72, -z);
  s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z);
  s.lineTo(x * 0.72, z); s.bezierCurveTo(x * 0.48, z, x * 0.55, waist, x * 0.3, waist);
  s.lineTo(-x * 0.3, waist); s.bezierCurveTo(-x * 0.55, waist, -x * 0.48, z, -x * 0.72, z);
  s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z);
  if (hole) { const h = new THREE.Path(), [a, b] = hole; h.moveTo(-a, -b); h.lineTo(-a, b); h.lineTo(a, b); h.lineTo(a, -b); h.closePath(); s.holes.push(h); }
  for (const sx of [-1, 1]) { const h = new THREE.Path(); h.absarc(sx * (x - 0.05), 0, 0.022, 0, Math.PI * 2, true); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 16 });
  g.rotateX(-HALF); g.translate(0, -t / 2, 0); return mesh(g, m);
}
const PX = 0.57, PZ = 0.23, corners = [[-PX, -PZ], [PX, -PZ], [-PX, PZ], [PX, PZ]];
// flared sockets that hold the rods
const collars = (y, m) => corners.map(([x, z]) => at(lathe([[0.1, 0], [0.092, 0.02], [0.074, 0.04], [0.07, 0.095], [0.064, 0.1], [0.045, 0.1], [0.045, 0.06]], m, 36), x, y, z));

function wheel(sign, yellow) {
  const g = new THREE.Group(), turn = (o) => rot(o, 0, 0, HALF);
  g.add(turn(lathe([[0.2, -0.13], [0.3, -0.13], [0.318, -0.118], [0.326, -0.09], [0.328, 0], [0.326, 0.09], [0.318, 0.118], [0.3, 0.13], [0.2, 0.13]], M.tyre, 72)));
  // chunky off-road tread: staggered blocks with a lug on each shoulder
  const lugs = [[-0.043, 0.074, 0], [0.043, 0.074, 0.5], [-0.106, 0.04, 0.5], [0.106, 0.04, 0]].map(([x, w, o]) => [at(box(w, 0.02, 0.054, M.tyre, 0, 0, 0, 0.004), x, 0.336, 0), o]);
  for (let i = 0; i < 26; i++) for (const [lug, o] of lugs) { const p = group(lug.clone()); p.rotation.x = (i + o) / 26 * Math.PI * 2; g.add(p); }
  for (const s of [-1, 1]) g.add(turn(at(mesh(new THREE.TorusGeometry(0.262, 0.004, 6, 64).rotateX(HALF), M.tyre), s * 0.131, 0, 0)));
  g.add(turn(lathe([[0.165, -0.125], [0.205, -0.128], [0.213, -0.118], [0.205, -0.1], [0.205, 0.1], [0.213, 0.118], [0.205, 0.128], [0.165, 0.125]], yellow, 60)));
  g.add(turn(lathe([[0.168, 0.12], [0.165, -0.12]], yellow, 60)));
  g.add(turn(cyl(0.05, 0.24, yellow, 0, 0, 0)), turn(cyl(0.066, 0.05, yellow, sign * 0.05, 0, 0)));
  for (let i = 0; i < 6; i++) { const s = group(at(box(0.05, 0.135, 0.052, yellow, 0, 0, 0, 0.012), sign * 0.05, 0.112, 0)); s.rotation.x = i / 6 * Math.PI * 2; g.add(s); }
  g.add(rot(at(screw(0.03), sign * 0.124, 0, 0), 0, 0, -sign * HALF)); return bake(g);
}

export async function robot(opts) {
  const st = createStage({ ...opts, side: 'right', view: { yaw: -0.55, outYaw: 0.5, el: 0.3, dist: 5, outDist: 8.8, y: 0.27, outY: 0.86 } });
  await breathe();
  const bot = new THREE.Group(), plate = PLATE(), yellow = plastic(0xf2c40d, 0.42), rod = printed(0x1a42bd, 0.42, 0.0095); st.root.add(bot); bot.position.y = -0.32;
  const wheels = [], tyre = wheel(1, yellow); for (const s of [-1, 1]) { await breathe(); const w = at(group(rot(tyre.clone(), 0, s < 0 ? Math.PI : 0, 0)), s * 0.86, 0, 0); bot.add(w); wheels.push(st.part(w, [s * 0.5, -0.1, 0])); }

  await breathe();
  // yellow gear motors with the metal can standing up through the deck
  const motors = [-1, 1].map((s) => {
    const m = at(bake(group(box(0.19, 0.5, 0.225, yellow, 0, 0.02, 0, 0.03), box(0.194, 0.012, 0.229, yellow, 0, -0.04, 0, 0.004), box(0.194, 0.008, 0.231, plastic(0xd8ab08, 0.5), 0, 0.12, 0, 0.003),
      cyl(0.1, 0.23, M.steel, 0, 0.38, 0, 48), cyl(0.104, 0.045, yellow, 0, 0.27, 0, 48), cyl(0.085, 0.02, M.black, 0, 0.505, 0, 40), cyl(0.03, 0.035, M.nickel, 0, 0.525, 0, 24), block(0.05, 0.05, 0.004, M.copper, 0.03, 0.52, 0.05), block(0.05, 0.05, 0.004, M.copper, -0.03, 0.52, -0.05),
      box(0.206, 0.014, 0.05, std(0xe8ecef, 0.3, 0, { transparent: true, opacity: 0.55 }), 0, 0.4, 0.075, 0.004), rot(cyl(0.027, 0.24, M.white, s * 0.1, 0, 0, 24), 0, 0, HALF),
      ...[[-0.17, 0.085], [-0.17, -0.085], [0.2, 0.085], [0.2, -0.085]].map(([y, z]) => rot(at(screw(0.017), s * 0.096, y, z), 0, 0, -s * HALF)))), s * 0.6, 0, 0);
    bot.add(m); return st.part(m, [s * 0.36, -0.1, 0], 0.08);
  });

  await breathe();
  const base = at(bake(group(dogbone(1.42, 0.64, 0.25, 0.07, plate, [0.36, 0.13]), collars(0.035, plate), [-1, 1].map((s) => [box(0.26, 0.2, 0.05, plate, s * 0.6, -0.1, 0.15), box(0.26, 0.2, 0.05, plate, s * 0.6, -0.1, -0.15), ...[-0.07, 0.07].map((x) => rot(at(screw(0.022, true), s * 0.6 + x, -0.12, 0.176), HALF, 0, 0))]),
    [-0.42, 0.42].map((x) => box(0.03, 0.02, 0.5, M.black, x, 0.046, 0, 0.004)))), 0, 0.24, 0);
  bot.add(base); st.part(base, [0, -0.05, 0], 0.05);

  await breathe();
  // step-down converter, matching the board in the photo
  const buck = at(bake(group(board(0.66, 0.28, M.mask.blue, (k) => { for (const x of [-0.3, 0.3]) for (const y of [-0.11, 0.11]) k.hole(x, y, 0.016); k.text('IN+', -0.2, 0.11, 0.022); k.text('OUT+', 0.16, 0.115, 0.022); k.text('5V  3A', 0.02, -0.115, 0.022); k.pad(-0.05, 0.02, 0.1, 0.08); }, { ppu: 1400, traces: 30, seed: 41 }),
    at(inductor(0.14, 0.085, '330'), 0.08, 0, -0.01), at(can(0.042, 0.115), -0.13, 0, 0.055), at(can(0.042, 0.115), 0.19, 0, -0.075), at(terminal(), -0.24, 0, -0.05), at(terminal(), 0.28, 0, -0.08), at(rot(usbA(false), 0, 0, 0), 0.265, 0, 0.065),
    at(chip(0.07, 0.055, 0.02, 4), -0.045, 0, 0.0), smd(20, 0.4, 0.2, 13, [[0.08, -0.01, 0.16, 0.16], [-0.13, 0.055, 0.1, 0.1], [0.19, -0.075, 0.1, 0.1], [-0.045, 0, 0.1, 0.1]]))), 0, 0.31, 0.02);
  bot.add(buck); st.part(buck, [0, 0.12, 0], 0.12);

  await breathe();
  const wrap = plastic(0x2a9d5c, 0.32), battery = at(bake(group(box(0.84, 0.03, 0.44, M.black, 0, 0.08, 0, 0.008), box(0.84, 0.17, 0.02, M.black, 0, 0, 0.21, 0.006), box(0.84, 0.17, 0.02, M.black, 0, 0, -0.21, 0.006), box(0.02, 0.17, 0.44, M.black, 0.41, 0, 0, 0.006), box(0.02, 0.17, 0.44, M.black, -0.41, 0, 0, 0.006),
    [-0.1, 0.1].map((z, i) => [rot(cyl(0.09, 0.65, wrap, 0, -0.03, z, 48), 0, 0, HALF), rot(cyl(0.086, 0.012, M.nickel, 0.33, -0.03, z, 40), 0, 0, HALF), rot(cyl(0.034, 0.025, M.nickel, i ? 0.342 : -0.342, -0.03, z, 28), 0, 0, HALF), rot(decal('18650  3.7V', 0.42, 0.07, 0, -0.1216, z, '#eafff2'), Math.PI, 0, 0)]))), 0, 0.08, 0);
  bot.add(battery); st.part(battery, [0, -0.42, 0], 0.1);

  await breathe();
  const rods = (h) => bake(group(corners.map(([x, z]) => cyl(0.042, h, rod, x, 0, z, 32))));
  const lower = at(rods(0.5), 0, 0.53, 0); bot.add(lower); st.part(lower, [0, 0.16, 0], 0.1);
  const mid = at(bake(group(dogbone(1.34, 0.6, 0.2, 0.06, plate), collars(0.03, plate))), 0, 0.76, 0); bot.add(mid); st.part(mid, [0, 0.4, 0], 0.08);

  await breathe();
  // ESP32 board in the long format of the photo: tall sockets on both edges and a big USB port
  const esp = at(bake(group(board(0.7, 0.5, M.mask.blue, (k) => { for (const x of [-0.31, 0.3]) for (const y of [-0.2, 0.2]) k.hole(x, y, 0.016); k.text('ESP32', -0.02, 0.07, 0.05); k.text('DIGITAL', 0.02, -0.165, 0.02); k.text('POWER   ANALOG', 0.04, 0.165, 0.02); k.line(-0.1, -0.02, 0.2, 0.17); }, { ppu: 1300, traces: 70, seed: 23 }),
    at(sockets(10), -0.02, 0, -0.215), at(sockets(8), 0.2, 0, -0.215), at(sockets(8), -0.0, 0, 0.215), at(sockets(6), 0.21, 0, 0.215), at(group(shield(0.17, 0.15, 0.03), block(0.05, 0.004, 0.15, std(M.mask.black, 0.6), 0.11, 0.004, 0), decal('ESP32-WROOM', 0.13, 0.03, 0, 0.0332, 0, '#5b6066')), -0.1, 0, -0.02),
    at(chip(0.06, 0.06, 0.014, 6, true), 0.1, 0, 0.02), at(group(box(0.16, 0.11, 0.12, M.nickel, 0, 0.055, 0, 0.006), box(0.006, 0.07, 0.07, M.hole, -0.079, 0.055, 0, 0.002)), -0.31, 0, 0.09), at(group(box(0.14, 0.11, 0.09, M.black, 0, 0.055, 0, 0.01)), -0.3, 0, -0.14), at(group(box(0.05, 0.022, 0.05, M.nickel, 0, 0.011, 0, 0.004), cyl(0.014, 0.014, plastic(0xe0592a, 0.4), 0, 0.028, 0, 20)), -0.31, 0, -0.02),
    at(can(0.026, 0.055), 0.24, 0, -0.05), at(can(0.026, 0.055), 0.24, 0, 0.03), smd(34, 0.5, 0.3, 29, [[-0.1, -0.02, 0.26, 0.17], [0.1, 0.02, 0.1, 0.1], [0.24, -0.01, 0.08, 0.16]]), at(box(0.014, 0.01, 0.01, glow(0x46ff6a, 5)), 0.17, 0.006, -0.1))), 0.06, 0.822, 0);
  bot.add(esp); st.part(esp, [0, 0.62, 0], 0.14);

  await breathe();
  const driver = at(bake(group(board(0.2, 0.26, 0x6b2a1e, (k) => { for (let i = 0; i < 8; i++) for (const s of [-1, 1]) k.hole(s * 0.085, -0.09 + i * 0.0254, 0.008); k.text('MOTOR', 0, 0.1, 0.02); }, { ppu: 1600, traces: 14, seed: 3 }), at(chip(0.08, 0.06, 0.016, 8), 0, 0, 0), at(pins(8, { along: 'z', tall: 0.09, down: 0.07 }), -0.085, 0, 0), at(pins(8, { along: 'z', tall: 0.09, down: 0.07 }), 0.085, 0, 0), smd(6, 0.1, 0.16, 7, [[0, 0, 0.1, 0.1]]))), -0.47, 0.86, 0.02);
  bot.add(driver); st.part(driver, [-0.3, 0.62, 0.1], 0.14);

  await breathe();
  // the 2.4 GHz copper antenna on the corner of the middle deck
  const cu = std(0xcf8253, 0.3, 0.9), fr4 = std(0xc9b98a, 0.62);
  const antenna = at(bake(group(box(0.26, 0.28, 0.014, fr4, 0, 0.02, 0, 0.002), box(0.256, 0.17, 0.004, cu, 0, -0.033, 0.0085, 0.001), box(0.15, 0.016, 0.004, cu, 0.03, 0.13, 0.0085, 0.001), box(0.014, 0.09, 0.004, cu, -0.04, 0.092, 0.0085, 0.001), box(0.012, 0.09, 0.004, cu, -0.008, 0.092, 0.0085, 0.001),
    rot(cyl(0.032, 0.07, M.gold, -0.008, -0.02, -0.045, 24), HALF, 0, 0), rot(cyl(0.05, 0.02, M.gold, -0.008, -0.02, -0.02, 6), HALF, 0, 0), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => rot(cyl(0.007, 0.018, M.nickel, -0.008 + a * 0.024, -0.02 + b * 0.024, 0.01, 12), HALF, 0, 0)))), 0.5, 0.95, 0.2);
  antenna.rotation.y = 0.35; bot.add(antenna); st.part(antenna, [0.42, 0.62, 0.2], 0.12);

  await breathe();
  const upper = at(rods(0.42), 0, 1.0, 0); bot.add(upper); st.part(upper, [0, 0.92, 0], 0.06);
  const top = at(bake(group(dogbone(1.34, 0.6, 0.2, 0.06, plate), collars(-0.12, plate), box(0.34, 0.012, 0.42, std(0x9aa0a8, 0.55, 0.25), 0.1, 0.045, 0, 0.004), corners.map(([x, z]) => at(screw(0.036), x, 0.038, z)))), 0, 1.2, 0);
  bot.add(top); st.part(top, [0, 1.3, 0]);
  await breathe();
  const imu = at(bake(group(rot(group(board(0.21, 0.16, M.mask.blue, (k) => { for (let i = 0; i < 8; i++) k.hole(-0.089 + i * 0.0254, 0.062, 0.008); for (const x of [-0.08, 0.08]) k.hole(x, -0.05, 0.016); k.text('MPU-6050', 0, 0.03, 0.02); }, { ppu: 1700, traces: 18, seed: 15 }), at(chip(0.045, 0.045, 0.012, 6, true), 0, 0, -0.02), smd(7, 0.16, 0.06, 5, [[0, -0.02, 0.08, 0.08]]), at(pins(8, { tall: 0.1 }), 0, 0, 0.062)), Math.PI, 0, 0))), 0.22, 1.13, 0.05);
  bot.add(imu); st.part(imu, [0, 1.1, 0.05], 0.08);

  await breathe();
  const loom = looms(), D = 0.9, H = 0.9;
  [[-0.555, 0.07, -0.13, 0.62, 0x6a35b5, 0.1], [-0.555, 0.045, -0.105, 0.72, 0x9b9b9b, 0.16], [-0.555, 0.02, -0.08, 0.68, 0x168a62, 0.2], [-0.555, -0.005, -0.055, 0.6, 0x2450c4, 0.24], [-0.385, 0.07, -0.03, 0.66, 0xd8232a, 0.14], [-0.385, 0.045, 0.0, 0.58, 0xe07a1f, 0.06], [-0.385, 0.02, 0.025, 0.5, 0x7a4a24, 0.2], [-0.385, -0.03, 0.05, 0.55, 0xeeeeee, 0.26]]
    .forEach(([x, z, bx, lift, c, sw]) => loom.add([x, D, z], [bx, H, 0.215], lift, c, sw));
  loom.add([-0.555, D, -0.05], [0.02, H, -0.215], 0.66, 0xe07a1f, -0.16); loom.add([-0.385, D, -0.055], [0.05, H, -0.215], 0.6, 0x7a4a24, -0.22); loom.add([-0.385, D, 0.095], [0.1, H, -0.215], 0.7, 0x2450c4, -0.1);
  loom.add([0.3, 0.4, -0.06], [0.22, H, -0.215], 0.18, 0xd8232a, -0.3); loom.add([0.16, 1.02, 0.11], [0.2, H, 0.215], 0.02, 0x168a62, 0.14); loom.add([0.21, 1.02, 0.11], [0.24, H, 0.215], 0.03, 0x2450c4, 0.18); loom.add([0.26, 1.02, 0.11], [0.28, H, 0.215], 0.02, 0xf2c010, 0.12);
  const bare = { plug: 0 }; loom.add([-0.22, 0.41, 0.0], [-0.63, 0.53, 0.05], 0.12, 0xd8232a, 0.18, bare); loom.add([-0.26, 0.41, 0.0], [-0.57, 0.53, -0.05], 0.1, 0x1c1c1e, 0.26, bare); loom.add([0.26, 0.41, -0.04], [0.63, 0.53, 0.05], 0.12, 0xd8232a, 0.24, bare); loom.add([0.3, 0.41, -0.04], [0.57, 0.53, -0.05], 0.1, 0x1c1c1e, 0.3, bare);
  loom.bake(bot);

  await breathe();
  shadowFloor(st, -0.67);
  st.label(top, 'Printed frame', -50, false); st.label(imu, 'IMU', -30, true); st.label(antenna, 'PIFA antenna', -58, true); st.label(esp, 'ESP32', -40, true);
  st.label(driver, 'Motor driver', -54, false); st.label(buck, 'Buck converter', -50, false); st.label(battery, 'Battery pack', 48, true); st.label(motors[1], 'Geared motor', 74, false);

  // assembled, it does what the real one does: catches itself and rolls to stay upright
  st.onFrame((t, dt, e) => {
    const k = 1 - e, lean = (Math.sin(t * 1.7) * 0.05 + Math.sin(t * 2.9 + 1) * 0.025) * k;
    bot.rotation.x = lean; bot.position.z = -Math.sin(t * 1.7 - 0.5) * 0.09 * k;
    wheels.forEach((w) => { w.rotation.x = bot.position.z / 0.33 - lean; }); loom.fade(Math.max(0, 1 - e * 3.5));
  });
  return st.start();
}

// ------------------------------------------------------------------ object-tracking camera
export async function tracker(opts) {
  const st = createStage({ ...opts, side: 'left', view: { yaw: 0.5, outYaw: 0.62, el: 0.42, dist: 5, outDist: 7.6, y: 0.05 } });
  await breathe();
  const rig = new THREE.Group(); st.root.add(rig); rig.position.y = -0.55;
  const shell = plastic(0x202225, 0.62), slate = printed(0x39444f, 0.55, 0.0105), blue = std(0x2b63c4, 0.42);

  // Raspberry Pi 5 in its open case
  const pi = at(new THREE.Group(), 0.12, 0, 0.42); rig.add(pi);
  const L = 1.0, D = 0.7, h = 0.3, w = 0.035;
  const tray = bake(group(box(L, w, D, shell, 0, w / 2, 0), box(L, h, w, shell, 0, h / 2, D / 2 - w / 2), box(L, h, w, shell, 0, h / 2, -D / 2 + w / 2), box(w, h, D, shell, L / 2 - w / 2, h / 2, 0), box(L + 0.012, 0.012, D + 0.012, shell, 0, h * 0.62, 0, 0.004),
    ...[-0.2, 0.05, 0.22].map((x, i) => box([0.1, 0.09, 0.09][i], [0.045, 0.05, 0.05][i], 0.004, M.nickel, x, 0.13, D / 2 + 0.001, 0.002)), ...[-0.2, 0.05, 0.22].map((x, i) => box([0.078, 0.066, 0.066][i], 0.024, 0.004, M.hole, x, 0.13, D / 2 + 0.003, 0.001))));
  await breathe();
  const cap = bake(group(box(0.24, h + 0.02, D + 0.01, shell, -L / 2 + 0.1, h / 2, 0, 0.02), ...[['ETHERNET', -0.22], ['USB', 0.0], ['USB', 0.2]].map(([s, z]) => rot(decal(s, 0.15, 0.04, -L / 2 + 0.12, 0.3112, z, '#565b61'), 0, HALF, 0)),
    [0.02, 0.22].map((z) => [box(0.02, 0.17, 0.155, M.nickel, -L / 2 - 0.02, 0.15, z, 0.004), ...[0.11, 0.19].flatMap((y) => [box(0.008, 0.062, 0.128, M.hole, -L / 2 - 0.029, y, z, 0.003), box(0.006, 0.02, 0.1, blue, -L / 2 - 0.0335, y + 0.012, z, 0.002)])]),
    box(0.02, 0.16, 0.17, M.nickel, -L / 2 - 0.02, 0.145, -0.21, 0.004), box(0.008, 0.11, 0.12, M.hole, -L / 2 - 0.029, 0.135, -0.21, 0.003), box(0.006, 0.014, 0.02, glow(0x46e06a, 3), -L / 2 - 0.031, 0.21, -0.16, 0.002), box(0.006, 0.014, 0.02, glow(0xffb02e, 3), -L / 2 - 0.031, 0.21, -0.26, 0.002)));
  await breathe();
  const boardP = at(bake(group(board(0.85, 0.56, 0x17603a, (k) => { for (const x of [-0.385, 0.2]) for (const y of [-0.245, 0.245]) { k.pad(x, y, 0.028, 0, 1); k.hole(x, y, 0.017); } k.text('Raspberry Pi 5', 0.02, 0.2, 0.034); k.text('© 2023', 0.3, 0.2, 0.018); k.line(-0.02, 0, 0.2, 0.2); }, { ppu: 1300, traces: 90, seed: 61 }),
    at(pins(20, { rows: 2, tall: 0.085 }), 0.06, 0, -0.245), at(shield(0.17, 0.17, 0.03), -0.02, 0, 0.01), at(chip(0.13, 0.09, 0.014), 0.14, 0, 0.01), at(chip(0.1, 0.1, 0.014, 8, true), -0.22, 0, 0.0), at(group(shield(0.12, 0.1, 0.02)), 0.33, 0, -0.14), at(group(box(0.025, 0.05, 0.2, M.white, 0, 0.025, 0, 0.003), box(0.012, 0.012, 0.2, M.black, 0.005, 0.055, 0, 0.002)), -0.19, 0, 0.15), at(rot(usbC(), 0, HALF, 0), 0.32, 0, 0.24),
    smd(60, 0.7, 0.36, 71, [[-0.02, 0.01, 0.2, 0.2], [0.14, 0.01, 0.16, 0.12], [-0.22, 0, 0.14, 0.14], [0.33, -0.14, 0.15, 0.13], [-0.19, 0.15, 0.06, 0.22]]))), 0.02, 0.09, 0);

  await breathe();
  // aluminium active cooler with a real blower
  const cooler = new THREE.Group(); at(cooler, 0.12, 0.2, 0.02); const cool = [box(0.56, 0.03, 0.44, M.alu, 0, 0, 0)];
  for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) if (i > 4) cool.push(box(0.022, 0.1, 0.066, M.alu, -0.24 + i * 0.05, 0.06, -0.172 + j * 0.086, 0.004));
  cool.push(box(0.28, 0.07, 0.31, M.alu, -0.13, 0.045, 0, 0.03), lathe([[0.122, 0], [0.122, 0.038], [0.114, 0.04], [0.112, 0.02]], M.alu, 60).translateX(-0.13).translateY(0.046), cyl(0.112, 0.06, M.hole, -0.13, 0.052, 0, 56), ...[[-0.24, -0.13], [-0.02, 0.13]].map(([x, z]) => at(group(cyl(0.02, 0.02, M.white, 0, 0.01, 0, 20)), x, 0.08, z)));
  const fan = at(new THREE.Group(), -0.13, 0.084, 0), fm = plastic(0x2c3036, 0.5); fan.add(lathe([[0.046, -0.01], [0.046, 0.006], [0.04, 0.011], [0, 0.011]], fm, 40), mesh(new THREE.CircleGeometry(0.03, 32).rotateX(-HALF), M.nickel, 0, 0.0116, 0));
  for (let i = 0; i < 13; i++) { const s = new THREE.Shape(); s.moveTo(0.04, -0.004); s.quadraticCurveTo(0.075, 0.018, 0.107, 0.002); s.lineTo(0.106, 0.008); s.quadraticCurveTo(0.074, 0.026, 0.04, 0.004); const b = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: false }).rotateX(-HALF).translate(0, -0.013, 0), fm); b.rotation.y = i / 13 * Math.PI * 2; fan.add(b); }
  bake(fan); fan.userData.keep = true; cooler.add(...cool, fan); bake(cooler);
  pi.add(tray, cap, boardP, cooler);
  st.part(tray, [0, -0.35, 0]); st.part(cap, [-0.4, -0.35, 0], 0.05); st.part(boardP, [0, -0.02, 0], 0.08); st.part(cooler, [0, 0.36, 0], 0.12);

  await breathe();
  // pan-tilt head
  const stand = at(new THREE.Group(), -0.1, 0, -0.5); rig.add(stand);
  const disc = bake(group(lathe([[0.33, 0], [0.33, 0.03], [0.31, 0.055], [0.13, 0.06], [0.12, 0.1], [0, 0.1]], slate, 64), ...[0, 1, 2, 3].map((i) => at(screw(0.024), Math.cos(i * HALF + 0.8) * 0.24, 0.058, Math.sin(i * HALF + 0.8) * 0.24)))); stand.add(disc); st.part(disc, [0, -0.3, 0]);
  const servoM = plastic(0x17191c, 0.4);
  const servo = () => bake(group(box(0.23, 0.225, 0.12, servoM, 0, 0, 0, 0.01), box(0.33, 0.026, 0.12, servoM, 0, 0.06, 0, 0.006), box(0.232, 0.004, 0.122, M.hole, 0, 0.022, 0, 0.001), box(0.232, 0.004, 0.122, M.hole, 0, -0.07, 0, 0.001), cyl(0.056, 0.05, servoM, -0.05, 0.13, 0, 36), cyl(0.026, 0.04, servoM, 0.02, 0.125, 0, 24),
    cyl(0.024, 0.03, M.brass, -0.05, 0.168, 0, 20), lathe([[0.034, 0.17], [0.034, 0.188], [0, 0.188]], M.white, 28).translateX(-0.05), box(0.16, 0.014, 0.036, M.white, -0.05, 0.181, 0, 0.007), at(screw(0.014), -0.05, 0.188, 0), ...[-0.142, 0.142].map((x) => at(screw(0.013), x, 0.073, 0)), rot(decal('9g MICRO SERVO', 0.17, 0.05, 0, -0.02, 0.0612, '#c9a24a'), HALF, 0, 0)));
  await breathe();
  const panServo = at(servo(), 0.05, 0.22, 0); stand.add(panServo); st.part(panServo, [0, -0.06, 0], 0.08);
  const pan = at(new THREE.Group(), 0, 0.42, 0); stand.add(pan);
  await breathe();
  const ear = new THREE.Shape(); ear.moveTo(-0.12, 0); ear.lineTo(0.12, 0); ear.lineTo(0.12, 0.26); ear.absarc(0, 0.31, 0.12, -0.42, Math.PI + 0.42, false); ear.lineTo(-0.12, 0); const eh = new THREE.Path(); eh.absarc(0, 0.13, 0.045, 0, Math.PI * 2, true); ear.holes.push(eh);
  const earG = new THREE.ExtrudeGeometry(ear, { depth: 0.036, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 24 }).rotateY(HALF);
  const fork = bake(group(box(0.53, 0.045, 0.28, slate, 0, 0.02, 0), mesh(earG, slate, -0.262, 0.02, 0), mesh(earG, slate, 0.226, 0.02, 0), ...[-1, 1].map((s) => rot(at(screw(0.036), s * 0.267, 0.3, 0), 0, 0, -s * HALF)), ...[-0.1, 0.1].map((x) => at(screw(0.02), x, 0.043, 0.08))));
  pan.add(fork); st.part(fork, [0, 0.3, 0], 0.1);
  await breathe();
  const tilt = at(new THREE.Group(), 0, 0.32, 0); pan.add(tilt);
  const tiltServo = at(servo(), 0, 0, -0.04); tiltServo.rotation.z = HALF; tilt.add(tiltServo); st.part(tiltServo, [0, 0.72, -0.1], 0.1);
  await breathe();
  const side = new THREE.Shape(); side.moveTo(0.1, -0.18); side.lineTo(0.145, -0.18); side.lineTo(0.145, 0.16); side.lineTo(0.27, 0.19); side.lineTo(0.27, 0.225); side.lineTo(0.1, 0.225); side.closePath();
  const sideG = new THREE.ExtrudeGeometry(side, { depth: 0.022, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 }).rotateY(-HALF);
  const hood = bake(group(box(0.45, 0.4, 0.045, slate, 0, 0.02, 0.12), box(0.45, 0.034, 0.17, slate, 0, 0.205, 0.185, 0.008), mesh(sideG, slate, 0.226, 0, 0), mesh(sideG, slate, -0.204, 0, 0), ...[[-0.1, -0.1], [0.1, -0.1]].map(([x, y]) => rot(at(screw(0.016), x, y, 0.143), HALF, 0, 0))));
  tilt.add(hood); st.part(hood, [0, 0.72, 0.2], 0.08);
  await breathe();
  const face = (o) => rot(o, HALF, 0, 0), lensG = new THREE.MeshPhysicalMaterial({ color: 0x0a1428, roughness: 0.03, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.7, iridescenceIOR: 1.6 });
  const cam = at(bake(group(face(group(board(0.25, 0.24, 0x1a5c3a, (k) => { for (const x of [-0.105, 0.105]) for (const y of [-0.02, 0.1]) { k.pad(x, y, 0.017, 0, 1); k.hole(x, y, 0.011); } k.text('Pi Camera', 0, -0.1, 0.022); }, { ppu: 1700, traces: 26, seed: 81 }), at(box(0.21, 0.026, 0.05, M.black, 0, 0.013, 0, 0.004), 0, 0, 0.09), smd(12, 0.2, 0.14, 9, [[0, -0.01, 0.14, 0.14]]),
    at(group(box(0.125, 0.045, 0.125, M.black, 0, 0.022, 0, 0.006), lathe([[0.052, 0.04], [0.052, 0.074], [0.046, 0.08], [0.036, 0.08], [0.03, 0.068]], servoM, 48), lathe([[0.034, 0.0665], [0.028, 0.073], [0.016, 0.077], [0, 0.078]], lensG, 40)), 0, 0, -0.01))))), 0, 0, 0.155);
  tilt.add(cam); st.part(cam, [0, 0.72, 0.62], 0.05);

  await breathe();
  // orange flex cable, re-shaped every frame so it follows the head
  const SEG = 32, ribbonGeo = new THREE.BufferGeometry(); ribbonGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3)); const uv = []; for (let i = 0; i <= SEG; i++) uv.push(0, i / SEG, 1, i / SEG); ribbonGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  ribbonGeo.setIndex(Array.from({ length: SEG }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
  const fc = document.createElement('canvas'); fc.width = 128; fc.height = 8; const fx = fc.getContext('2d'); fx.fillStyle = '#b8620f'; fx.fillRect(0, 0, 128, 8); fx.fillStyle = '#e39a3c'; for (let i = 0; i < 15; i++) fx.fillRect(8 + i * 7.8, 0, 4, 8); const ftx = new THREE.CanvasTexture(fc); ftx.colorSpace = THREE.SRGBColorSpace;
  const ribbonMat = std(0xffffff, 0.32, 0.25, { map: ftx, side: THREE.DoubleSide, transparent: true }), ribbon = new THREE.Mesh(ribbonGeo, ribbonMat); ribbon.castShadow = true; ribbon.frustumCulled = false; rig.add(ribbon);
  const a = new THREE.Vector3(), q = new THREE.Vector3(), curve = new THREE.CubicBezierCurve3(...[0, 1, 2, 3].map(() => new THREE.Vector3()));

  await breathe();
  // servo leads to the header, and the yellow ethernet cable with its moulded plug
  const loom = looms();
  const lead = (pts, c, end) => loom.list.push(cord([...pts, [end[0], end[1] + 0.22, end[2]], [end[0], end[1] + 0.07, end[2]]], 0.0078, loom.soft(c), 70), box(0.024, 0.08, 0.024, loom.soft(0x141517, 0.7), end[0], end[1] + 0.04, end[2], 0.003));
  [[0xe07a1f, 0xf2c010], [0xd8232a, 0xe8864a], [0x6b3b1a, 0x3f8a86]].forEach(([c, c2], i) => { const d = i * 0.026;
    lead([[0.06, 0.16 + d * 0.5, -0.5], [0.2, 0.17 + d, -0.52], [0.36 + d, 0.36, -0.38], [0.36 + d, 0.52, -0.08]], c, [0.28 + d, 0.24, 0.175]);
    lead([[-0.08, 0.7 + d * 0.6, -0.6], [0.02, 0.72 + d, -0.76], [0.26, 0.92 + d, -0.72], [0.52 + d, 0.86, -0.36], [0.54 + d, 0.62, 0.0]], c2, [0.42 + d, 0.24, 0.175]); });
  await breathe();
  const ym = loom.soft(0xe8c413, 0.48); loom.list.push(group(cord([[-0.52, 0.14, 0.21], [-0.72, 0.15, 0.22], [-1.0, 0.12, 0.34], [-1.3, 0.05, 0.75], [-1.5, 0.036, 1.4]], 0.036, ym, 70), lathe([[0.062, 0], [0.06, 0.06], [0.044, 0.16], [0.04, 0.2]], ym, 24).rotateZ(HALF).translateY(0.42).translateX(0.14).translateZ(0.21), at(box(0.13, 0.1, 0.11, loom.soft(0xd9dde0, 0.2), 0, 0, 0, 0.01), -0.42, 0.14, 0.21)));
  await breathe();
  loom.bake(rig);

  shadowFloor(st, -0.55);
  st.label(cam, 'Camera module', -52, true); st.label(tiltServo, 'Tilt servo', -76, true); st.label(fork, 'Printed bracket', -44, false, 0); st.label(panServo, 'Pan servo', 62, false); st.label(cooler, 'Active cooler', -58, false); st.label(boardP, 'Raspberry Pi 5', 62, true);

  let px = 0, py = 0;
  st.onFrame((t, dt, e) => {
    // looks at the cursor; on touch screens it sweeps by itself
    const live = st.pointer.active, gx = live ? (st.pointer.x + (st.narrow ? 0 : 0.34)) * 1.15 : Math.sin(t * 0.7) * 0.7, gy = live ? st.pointer.y * 0.55 : Math.sin(t * 1.1) * 0.18, k = 1 - Math.exp(-dt * 5);
    px += (gx - px) * k; py += (gy - py) * k; pan.rotation.y = (px - st.root.rotation.y) * (1 - e); tilt.rotation.x = -py * (1 - e); fan.rotation.y -= dt * 14 * (1 - e * 0.8);
    const vis = Math.max(0, 1 - e * 4); loom.fade(vis); ribbon.visible = vis > 0.01; ribbonMat.opacity = vis; if (!ribbon.visible) return;
    rig.updateMatrixWorld(); rig.worldToLocal(cam.localToWorld(a.set(0, -0.12, 0.02)));
    curve.v0.copy(a); curve.v1.copy(a).add(q.set(-0.3, -0.35, 0.28)); curve.v2.set(-0.42, 0.75, 0.28); curve.v3.set(-0.08, 0.13, 0.42); const p = ribbonGeo.attributes.position;
    for (let i = 0; i <= SEG; i++) { curve.getPoint(i / SEG, q); p.setXYZ(i * 2, q.x - 0.08, q.y, q.z - 0.03); p.setXYZ(i * 2 + 1, q.x + 0.08, q.y, q.z + 0.03); } p.needsUpdate = true; ribbonGeo.computeVertexNormals();
  });
  return st.start();
}
