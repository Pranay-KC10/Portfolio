// Home page behaviour. The text and photos all work without it.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const seen = (el, f, opt) => { const io = new IntersectionObserver((es) => es.forEach((e) => f(e.isIntersecting, e, io)), opt); io.observe(el); return io; };

  // ---------- reveals ----------
  $$('.reveal').forEach((el) => seen(el, (on, e, io) => { if (on) { el.classList.add('in'); io.disconnect(); } }, { rootMargin: '0px 0px -10% 0px' }));
  $$('.interests, .film').forEach((el) => seen(el, (on, e, io) => { if (on) { el.classList.add('in'); io.disconnect(); } }, { threshold: 0.35 }));

  // ---------- theme: the new one opens as a circle from the button ----------
  $('#themeBtn').addEventListener('click', (ev) => {
    const root = document.documentElement, next = PKCTheme.get() === 'dark' ? 'light' : 'dark';
    root.classList.add('theme-switching');
    const done = () => root.classList.remove('theme-switching');
    if (reduced || !document.startViewTransition) { PKCTheme.set(next); setTimeout(done, 50); return; }
    const b = ev.currentTarget.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(() => PKCTheme.set(next));
    vt.ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    vt.finished.finally(done);
  });

  // ---------- nav ----------
  const nav = $('.nav'), burger = $('#navBurger'), bar = $('#navLinks');
  const menu = (open) => { nav.classList.toggle('mobile-open', open); burger.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); };
  burger.addEventListener('click', () => menu(!nav.classList.contains('mobile-open')));
  $$('a', bar).forEach((a) => a.addEventListener('click', () => menu(false)));

  // pill: the front edge moves first, the back catches up
  const links = $$('a[href^="#"]', bar), pill = document.createElement('i');
  pill.className = 'nav-pill'; pill.setAttribute('aria-hidden', 'true'); bar.prepend(pill);
  let current = null, lastL = 0;
  const place = () => {
    pill.classList.toggle('on', !!current);
    links.forEach((a) => (a === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    if (!current) return;
    const l = current.offsetLeft + 4, r = bar.clientWidth - current.offsetLeft - current.offsetWidth + 4;
    pill.classList.toggle('back', l < lastL); lastL = l;
    pill.style.setProperty('--l', l + 'px'); pill.style.setProperty('--r', r + 'px');
  };
  let queued = false;
  const track = () => {
    queued = false;
    const line = innerHeight * 0.4;
    const hit = links.find((a) => { const r = $(a.getAttribute('href')).getBoundingClientRect(); return r.top <= line && r.bottom > line; }) || null;
    if (hit !== current) { current = hit; place(); }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(track); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { place(); queue(); });
  track();

  // ---------- one spring ticker shared by the pointer effects ----------
  const live = new Set(); let raf = 0, last = 0;
  const tick = (now) => {
    const dt = Math.max(0, Math.min(0.032, (now - last) / 1000)); last = now;
    for (const s of live) {
      let moving = false;
      for (const k in s.to) {
        s.v[k] += ((s.to[k] - s.x[k]) * s.stiff - s.v[k] * s.damp) * dt; s.x[k] += s.v[k] * dt;
        if (Math.abs(s.v[k]) > 0.01 || Math.abs(s.to[k] - s.x[k]) > 0.01) moving = true;
      }
      if (!moving) { Object.assign(s.x, s.to); live.delete(s); }
      s.draw(s.x);
    }
    raf = live.size ? requestAnimationFrame(tick) : 0;
  };
  const spring = (keys, draw, stiff = 190, damp = 17) => {
    const zero = () => Object.fromEntries(keys.map((k) => [k, 0]));
    const s = { x: zero(), v: zero(), to: zero(), draw, stiff, damp };
    s.set = (to) => { Object.assign(s.to, to); live.add(s); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    return s;
  };

  if (fine && !reduced) {
    // magnetic titles: letters lean away from the pointer. Words stay whole, so lines still wrap normally.
    const magnet = (el, zone) => {
      el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
      const letters = [];
      const split = (node) => [...node.childNodes].forEach((n) => {
        if (n.nodeType !== 3) return split(n);
        const f = document.createDocumentFragment();
        for (const word of n.textContent.split(/( +)/)) {
          if (!word.trim()) { f.append(word); continue; }
          const w = document.createElement('span'); w.className = 'wrd'; w.setAttribute('aria-hidden', 'true'); f.append(w);
          for (const ch of word) {
            const l = document.createElement('span'); l.className = 'ltr'; l.textContent = ch; w.append(l);
            letters.push({ l, s: spring(['x', 'y', 'r'], (v) => { l.style.transform = v.x || v.y || v.r ? `translate(${v.x}px,${v.y}px) rotate(${v.r}deg)` : ''; }, 230, 13) });
          }
        }
        n.replaceWith(f);
      });
      split(el);
      const rest = () => letters.forEach(({ s }) => { if (s.to.x || s.to.y) s.set({ x: 0, y: 0, r: 0 }); });
      const cap = el.closest('.drone-cap'); let near = false;
      zone.addEventListener('pointermove', (e) => {
        const o = el.getBoundingClientRect(), fs = parseFloat(getComputedStyle(el).fontSize), R = Math.min(140, 40 + fs * 0.9), push = Math.min(48, fs * 0.38);
        const hit = (!cap || cap.classList.contains('on')) && e.clientX > o.left - R && e.clientX < o.right + R && e.clientY > o.top - R && e.clientY < o.bottom + R;
        if (!hit) { if (near) rest(); near = false; return; }
        near = true;
        letters.forEach(({ l, s }) => {
          const dx = o.left + l.offsetLeft - el.offsetLeft + l.offsetWidth / 2 - e.clientX, dy = o.top + l.offsetTop - el.offsetTop + l.offsetHeight / 2 - e.clientY;
          const d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / R) ** 2;
          if (f || s.to.x || s.to.y) s.set({ x: dx / d * f * push, y: dy / d * f * push, r: dx / d * f * 16 });
        });
      }, { passive: true });
      for (const ev of ['pointerleave', 'click']) zone.addEventListener(ev, () => { near = false; rest(); }); // a click can move the title away
    };
    magnet($('.hero h1'), $('.hero'));
    $$('.drone-cap h2').forEach((h) => magnet(h, $('.drone-stage')));
    $$('.pj').forEach((sec) => magnet($('h2', sec), sec));
    $$('.lab-list h3 button').forEach((b) => magnet(b, $('.lab-list')));

    // magnetic buttons: the label leans further than the button
    $$('.btn').forEach((btn) => {
      const label = document.createElement('span'); label.className = 'btn-label'; label.append(...btn.childNodes); btn.append(label);
      const s = spring(['x', 'y'], (v) => { btn.style.translate = `${v.x}px ${v.y}px`; label.style.translate = `${v.x * 0.45}px ${v.y * 0.45}px`; });
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        s.set({ x: (e.clientX - r.left - r.width / 2 + s.x.x) * 0.2, y: (e.clientY - r.top - r.height / 2 + s.x.y) * 0.32 });
      });
      btn.addEventListener('pointerleave', () => s.set({ x: 0, y: 0 }));
    });

    const contact = $('.contact');
    contact.addEventListener('pointermove', (e) => {
      const r = contact.getBoundingClientRect();
      contact.style.setProperty('--mx', e.clientX - r.left + 'px'); contact.style.setProperty('--my', e.clientY - r.top + 'px');
    });
  }

  // ---------- split-flap line ----------
  const board = $('.flaps');
  if (!reduced) {
    const words = board.dataset.words.split('|'), n = Math.max(...words.map((w) => w.length));
    board.textContent = '';
    const cells = Array.from({ length: n }, () => {
      const c = document.createElement('span'); c.className = 'flap';
      c.innerHTML = '<b class="t"></b><b class="b"></b><b class="ft"></b><b class="fb"></b>'; board.append(c);
      return { c, ch: ' ', p: [...c.children] };
    });
    const put = (cell, next) => {
      const [t, b, ft, fb] = cell.p;
      t.textContent = fb.textContent = next; b.textContent = ft.textContent = cell.ch; cell.ch = next;
      cell.c.classList.remove('go'); void cell.c.offsetWidth; cell.c.classList.add('go');
    };
    const flip = (word) => cells.forEach((cell, i) => {
      const goal = word[i] || ' '; if (goal === cell.ch) return;
      const hops = 2 + (i % 3);
      for (let h = 0; h <= hops; h++) setTimeout(() => put(cell, h === hops ? goal : 'abcdefghijklmnopqrstuvwxyz'[Math.random() * 26 | 0]), i * 45 + h * 95);
    });
    // two passes, then it rests
    let k = 0, on = false; seen(board, (v) => { on = v; }); flip(words[0]);
    const id = setInterval(() => { if (!on || document.hidden) return; flip(words[++k % words.length]); if (k >= words.length * 2) clearInterval(id); }, 3200);
  }

  // ---------- 3D scenes load only when they are close ----------
  const load = (path) => import(new URL(path, document.baseURI).href).then((m) => new Promise((go) => setTimeout(go, 0, m))); // a pause between reading the code and running it
  // scenes wait for the page to finish loading, then build one at a time, nearest first; one that is on screen never waits for one that is not
  const settled = new Promise((go) => { const idle = () => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 200)); document.readyState === 'complete' ? idle() : addEventListener('load', idle, { once: true }); });
  const waiting = [], building = new Set(), away = ({ el }) => { const r = el.getBoundingClientRect(); return Math.max(0, r.top - innerHeight, -r.bottom); };
  const hurry = () => { window.PKCHurry = [...building].some((b) => !b.extra && !away(b)); };
  const build = () => {
    hurry(); waiting.sort((a, b) => a.extra - b.extra || away(a) - away(b)); const job = waiting[0];
    if (!job || (building.size && (job.extra || away(job) || [...building].some((b) => !b.extra && !away(b))))) return;
    waiting.shift(); building.add(job); hurry();
    settled.then(job.f).then(() => { if (!job.extra) job.el.classList.add('ready'); }).catch((err) => { if (job.extra) return; console.warn('3D view unavailable.', err); job.el.classList.add('failed'); }).then(() => { building.delete(job); build(); });
  };
  const near = (el, f, ...extras) => {
    seen(el, (on, e, io) => { if (!on) return; io.disconnect(); waiting.push({ el, f, extra: 0 }); build(); }, { rootMargin: '1200px 0px' });
    seen(el, (on) => { if (on) waiting.push(...extras.splice(0).map((g) => ({ el, f: g, extra: 1 }))); build(); }); // extras are only prepared once the section has been on screen
  };

  const drone = $('#drone');
  near(drone, () => load('js/drone-scene.js').then((m) => m.initDrone({ section: drone, stage: $('.drone-stage', drone), canvas: $('canvas', drone), labelLayer: $('.labels', drone), reduced })));

  $$('.pj').forEach((sec) => near(sec, async () => {
    const m = await load(sec.dataset.file || 'js/scenes.js'), mx = $('.mx', sec);
    if (mx) mx.innerHTML = '<i></i>'.repeat(64);
    const st = await m[sec.dataset.scene]({ panel: $('.matrix', sec), host: sec, canvas: $('canvas', sec), labelLayer: $('.labels', sec), reduced });
    const btn = $('.take', sec), text = $('.btn-label', btn) || btn;
    const set = (open) => { st.toggle(open); btn.setAttribute('aria-pressed', open); text.textContent = open ? 'Put it together' : 'Take it apart'; };
    let touched = false;
    btn.addEventListener('click', () => { touched = true; set(!st.goal); });
    // comes apart by itself once it fills the screen, closes again after you leave
    seen($('.stage', sec), (on, e) => { if (touched) return; if (e.intersectionRatio > 0.85) setTimeout(() => { if (!touched) set(true); }, reduced ? 0 : 900); else if (!on) set(false); }, { threshold: [0, 0.86] });
  }));

  const lab = $('.lab-view'), items = $$('.lab-list article'); let labStage = null, picked = 0;
  near(lab, () => load('js/lab-scene.js').then(async (m) => { labStage = await m.research({ host: $('.stage', lab), canvas: $('canvas', lab), labelLayer: $('.labels', lab), reduced }); labStage.show(picked); }), () => labStage?.prepare(1), () => labStage?.prepare(2));
  items.forEach((a, i) => $('button', a).addEventListener('click', () => {
    picked = i; labStage?.show(i); $('.lab-note', lab).textContent = a.dataset.note;
    items.forEach((b, j) => { b.classList.toggle('open', i === j); $('button', b).setAttribute('aria-expanded', i === j); });
  }));

  // ---------- swarm behind the research interests: each agent only sees its neighbours ----------
  const cv = $('#swarm'), c = cv.getContext('2d'), host = cv.parentElement;
  let W, H, bots = [], mouse = null, running = false, spark = '#9ccbff';
  const size = () => {
    const d = Math.min(devicePixelRatio, 2); W = host.clientWidth; H = host.clientHeight;
    cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    const n = W < 700 ? 90 : 210;
    if (bots.length !== n) bots = Array.from({ length: n }, () => { const a = Math.random() * 6.28; return { x: Math.random() * W, y: Math.random() * H, vx: Math.cos(a), vy: Math.sin(a) }; });
    paint(0);
  };
  const R = 74;
  const tint = () => { spark = getComputedStyle(cv).getPropertyValue('--spark').trim(); };
  new MutationObserver(() => { tint(); if (!running) paint(0); }).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  function paint(dt) {
    c.clearRect(0, 0, W, H);
    c.lineWidth = 1; c.strokeStyle = c.fillStyle = spark;
    for (const a of bots) {
      let n = 0, ax = 0, ay = 0, cx = 0, cy = 0, sx = 0, sy = 0;
      for (const b of bots) {
        if (a === b) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 > R * R) continue;
        const d = Math.sqrt(d2) || 1; n++; ax += b.vx; ay += b.vy; cx += dx; cy += dy;
        if (d < 26) { sx -= dx / d; sy -= dy / d; }
        if (a.x < b.x) { c.globalAlpha = (1 - d / R) * 0.3; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
      }
      if (n) { a.vx += (ax / n - a.vx) * 0.035 + cx / n * 0.0007 + sx * 0.06; a.vy += (ay / n - a.vy) * 0.035 + cy / n * 0.0007 + sy * 0.06; }
      if (mouse) { const dx = mouse.x - a.x, dy = mouse.y - a.y, d = Math.hypot(dx, dy) || 1; if (d < 260) { a.vx += dx / d * 0.05; a.vy += dy / d * 0.05; } }
      const v = Math.hypot(a.vx, a.vy) || 1; a.vx = a.vx / v; a.vy = a.vy / v;
      a.x = (a.x + a.vx * 62 * dt + W) % W; a.y = (a.y + a.vy * 62 * dt + H) % H;
    }
    c.globalAlpha = 1;
    for (const a of bots) { c.beginPath(); c.moveTo(a.x + a.vx * 6, a.y + a.vy * 6); c.lineTo(a.x - a.vx * 4 - a.vy * 3, a.y - a.vy * 4 + a.vx * 3); c.lineTo(a.x - a.vx * 4 + a.vy * 3, a.y - a.vy * 4 - a.vx * 3); c.fill(); }
  }
  tint(); size(); addEventListener('resize', size);
  if (!reduced) {
    let prev = 0;
    const go = (now) => { if (!running) return; paint(Math.max(0, Math.min(0.04, (now - prev) / 1000))); prev = now; requestAnimationFrame(go); };
    seen(host, (on) => { if (on && !running) { running = true; prev = performance.now(); requestAnimationFrame(go); } else if (!on) running = false; });
    host.addEventListener('pointermove', (e) => { const r = host.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; });
    host.addEventListener('pointerleave', () => { mouse = null; });
  }

  // ---------- film ----------
  const film = $('.film'), shots = $$('.shot', film), title = $('.film-title', film), hold = $('.hold', film), cues = $$('.reel button:not(.hold)', film);
  let shot = 0, clock = 0, rolling = false, held = false;
  const cueOf = shots.map((s) => +s.dataset.cue); // a hobby can have several shots
  const cut = (i) => {
    const cue = cueOf[i], name = cues[cue].textContent, count = cueOf.filter((c) => c === cue).length;
    shot = i; clearTimeout(clock);
    shots.forEach((s, j) => s.classList.toggle('on', i === j)); cues.forEach((b, j) => b.setAttribute('aria-pressed', cue === j));
    if (title.textContent !== name || i === cueOf.indexOf(cue)) { title.textContent = name; title.classList.remove('cut'); void title.offsetWidth; title.classList.add('cut'); }
    $$('img', shots[i]).forEach((im) => im.getAnimations().forEach((a) => { a.currentTime = 0; }));
    if (rolling && !held && !reduced) clock = setTimeout(() => cut((i + 1) % shots.length), [3000, 2000, 1700, 1500][count - 1] || 1500);
  };
  cues.forEach((b, i) => b.addEventListener('click', () => cut(cueOf.indexOf(i))));
  hold.addEventListener('click', () => { held = !held; film.classList.toggle('held', held); hold.textContent = held ? 'Play' : 'Pause'; hold.setAttribute('aria-pressed', held); if (held) clearTimeout(clock); else cut(shot); });
  seen(film, (on) => { if (on === rolling) return; rolling = on; film.classList.toggle('play', on); if (on) cut(shot); else clearTimeout(clock); }, { threshold: 0.3 });

  // ---------- popups: the page behind holds still while one is open ----------
  const pop = (d) => { document.documentElement.classList.add('modal'); d.showModal(); };
  $$('dialog').forEach((d) => d.addEventListener('close', () => document.documentElement.classList.remove('modal')));
  $$('[data-sheet]').forEach((b) => b.addEventListener('click', () => pop($('#sheet-' + b.dataset.sheet))));
  $$('.sheet').forEach((d) => {
    let down = false; const out = (e) => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
    d.addEventListener('pointerdown', (e) => { down = out(e); });
    d.addEventListener('click', (e) => { if (e.target.closest('.sheet-x') || (e.target === d && down && out(e))) d.close(); });
  });

  // ---------- photo viewer ----------
  const box = $('#viewer');
  $$('.proof button').forEach((b) => b.addEventListener('click', () => { const im = $('img', box); im.src = b.dataset.full; im.alt = $('img', b).alt; $('p', box).textContent = b.dataset.cap; pop(box); }));
  box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.btn')) box.close(); });

  // ---------- copy email ----------
  const copy = $('.copy-email'); let timer;
  copy.addEventListener('click', async () => {
    const text = $('.copy-text', copy);
    try { await navigator.clipboard.writeText(copy.dataset.email); copy.classList.remove('done'); void copy.offsetWidth; copy.classList.add('done'); text.textContent = 'Copied'; }
    catch { text.textContent = 'Copy failed, select the address above'; }
    clearTimeout(timer); timer = setTimeout(() => { copy.classList.remove('done'); text.textContent = 'Copy email'; }, 2200);
  });
})();
