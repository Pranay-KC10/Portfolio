// Shared 3D stage: renderer, lighting, theme, drag-to-rotate, take-apart animation and labels.
import * as THREE from 'three';
import { easel, warm, unveil, pace, paused } from './parts.js';

export const isDark = () => document.documentElement.dataset.theme === 'dark';
export const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/**
 * view: { yaw, el, dist, outDist, outYaw, y } - camera setup, assembled and taken apart
 * side: 'left' | 'right' | 'center' - where the model sits on wide screens
 */
export function createStage({ host, canvas, labelLayer, view, side = 'center', reduced }) {
  const renderer = easel(canvas);

  const scene = new THREE.Scene();
  scene.environmentIntensity = 0.85;
  const sun = new THREE.DirectionalLight(0xffffff, 1.9);
  sun.position.set(-2.2, 4.5, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 0.5, far: 12 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  const root = new THREE.Group();
  scene.add(root);

  const movers = [], labels = [], frames = [], themed = [], afters = [];
  const st = {
    THREE, scene, camera, root, renderer, view: { y: 0, outDist: view.dist, outYaw: view.yaw, ...view },
    out: 0, goal: 0, pointer: { x: 0, y: 0, active: false }, reduced, narrow: false,
    part(obj, vec, delay = 0) { movers.push({ obj, base: obj.position.clone(), vec: new THREE.Vector3(...vec), delay }); return obj; },
    label(obj, text, dy = -54, small = true, dx = 0) {
      const el = document.createElement('div');
      el.className = 'dlabel' + (dy > 0 ? ' below' : '') + (small ? '' : ' wide-only');
      el.style.setProperty('--len', Math.abs(dy) + 'px');
      el.innerHTML = '<i></i><span></span>';
      el.lastChild.textContent = text;
      labelLayer.append(el);
      labels.push({ el, obj, dx });
    },
    onFrame(f) { frames.push(f); },
    after(f) { afters.push(f); }, // runs after the main picture is drawn
    sun(r) { Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, far: 16 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.mapSize.set(2048, 2048); }, // wider shadow area
    onTheme(f) { themed.push(f); f(isDark()); },
    toggle(open = !st.goal) { st.goal = open ? 1 : 0; dirty = true; return !!st.goal; },
  };

  let dirty = true;
  st.onTheme((dark) => { renderer.exposure = dark ? 0.66 : 0.7; });
  new MutationObserver(() => { themed.forEach((f) => f(isDark())); dirty = true; })
    .observe(document.documentElement, { attributeFilter: ['data-theme'] });

  let W = 1, H = 1;
  const resize = () => {
    W = canvas.parentElement.clientWidth || 1; H = canvas.parentElement.clientHeight || 1;
    st.narrow = innerWidth < 860;
    renderer.setSize(W, H);
    camera.aspect = W / H;
    const x = side === 'center' ? 0 : side === 'right' ? -W * 0.17 : W * 0.17;
    if (side !== 'center' && st.narrow) camera.setViewOffset(W, H, 0, -20, W, H);
    else camera.setViewOffset(W, H, x, 0, W, H);
    dirty = true;
  };
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();

  // drag sideways to spin; vertical swipes still scroll the page
  let spin = 0, spinGoal = 0, drag = null;
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, s: spinGoal }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('grab'); });
  canvas.addEventListener('pointermove', (e) => { if (drag) { spinGoal = drag.s + (e.clientX - drag.x) * 0.009; dirty = true; } });
  const drop = () => { drag = null; canvas.classList.remove('grab'); };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  host.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = host.getBoundingClientRect();
    st.pointer.x = (e.clientX - r.left) / r.width * 2 - 1;
    st.pointer.y = 1 - (e.clientY - r.top) / r.height * 2;
    st.pointer.active = true;
  });
  host.addEventListener('pointerleave', () => { st.pointer.active = false; });

  const v = new THREE.Vector3();
  function render(now, dt) {
    const step = reduced ? 1 : dt / 1.5;
    st.out += Math.max(-step, Math.min(step, st.goal - st.out));
    for (const { obj, base, vec, delay } of movers) obj.position.copy(base).addScaledVector(vec, smooth((st.out - delay) / (1 - delay)));
    const e = smooth(st.out), w = st.view;
    spin += (spinGoal - spin) * (reduced ? 1 : 1 - Math.exp(-dt * 10));
    root.rotation.y = mix(w.yaw, w.outYaw, e) + spin;
    for (const f of frames) f(now / 1000, dt, e);
    const fit = st.narrow && side !== 'center' ? Math.max(1, 0.78 / camera.aspect) : Math.max(1, 1.05 / camera.aspect);
    const d = mix(w.dist, w.outDist, e) * fit * (st.narrow && side !== 'center' ? 1.06 : 1);
    const cy = mix(w.y, w.outY ?? w.y, e);
    camera.position.set(0, cy + Math.sin(w.el) * d, Math.cos(w.el) * d);
    camera.lookAt(0, cy, 0);
    renderer.draw(scene, camera);
    for (const f of afters) f(renderer, W, H);
    renderer.show();
    if (!labels.length) return;
    const show = smooth((st.out - 0.75) * 4);
    labelLayer.style.opacity = show;
    if (!show) return;
    for (const l of labels) {
      l.obj.getWorldPosition(v).project(camera);
      l.el.style.transform = `translate(${((v.x + 1) / 2 * W + l.dx).toFixed(1)}px, ${((1 - v.y) / 2 * H).toFixed(1)}px)`;
    }
  }

  let visible = false, raf = 0, last = 0;
  const keepUp = pace(renderer, resize);
  const loop = (now) => {
    raf = 0;
    if (!visible) return;
    const gap = Math.max(0, now - last), dt = Math.min(0.05, gap / 1000); last = now; // the first frame can be stamped before the clock started
    if (!paused() && (!reduced || dirty)) { dirty = false; keepUp(gap); render(reduced ? 0 : now, dt); }
    raf = requestAnimationFrame(loop);
  };
  st.ready = async () => { await warm(renderer, scene, camera); await unveil(renderer, scene, camera); };
  st.start = async () => {
    await st.ready();
    render(reduced ? 0 : performance.now(), 0);
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    }).observe(host);
    return st;
  };
  return st;
}
