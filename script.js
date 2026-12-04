/* ==========================================================================
   NUTRIESTETIC · script.js
   Todo es mejora progresiva: si una librería o un observador falla, el
   contenido sigue visible (ver respaldos por geometría y en el CSS).
   ========================================================================== */

/* ---- Contacto: UNA sola constante para el número (vacía = se oculta WhatsApp) ---- */
const WHATSAPP_NUMBER = '527531255307';
const TELEFONO = '+527531255307';
const waLink = (msg) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg || '')}`;

(() => {
  'use strict';

  const html = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mqRM = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqFine = window.matchMedia('(pointer: fine)');
  const RM = mqRM.matches;
  const FINE = mqFine.matches;
  const vh = () => window.innerHeight || document.documentElement.clientHeight;
  const vw = () => window.innerWidth || document.documentElement.clientWidth;

  html.classList.add('sc');
  if (FINE) html.classList.add('fine');

  /* ======================= WhatsApp ======================= */
  const hasWA = String(WHATSAPP_NUMBER || '').replace(/\D/g, '').length >= 10;
  $$('[data-wa]').forEach((a) => {
    if (!hasWA) { a.hidden = true; return; }
    a.href = waLink(a.dataset.wa);
    a.target = '_blank';
    a.rel = 'noopener';
  });
  const waf = $('#waf');
  if (!hasWA && waf) waf.hidden = true;
  const formBtn = $('#formBtn');
  if (!hasWA && formBtn) formBtn.hidden = true;

  /* ======================= Cargador ======================= */
  const loader = $('#loader');
  const ring = $('#ldring');
  const ldn = $('#ldn');
  let readyDone = false;

  function setReady() {
    if (readyDone) return;
    readyDone = true;
    html.classList.remove('loading');
    html.classList.add('is-ready');
    const h1 = $('.hero h1');
    if (h1) h1.classList.add('in');
    if (loader) setTimeout(() => loader.classList.add('gone'), 700);
    sweep();
  }

  function runLoader() {
    if (!loader || html.classList.contains('is-ready')) { setReady(); return; }
    const total = RM ? 350 : 1700;
    const t0 = performance.now();
    const ease = (t) => (t < .5 ? 8 * t ** 4 : 1 - ((-2 * t + 2) ** 4) / 2);
    let flashed = false;
    (function frame(now) {
      const t = clamp((now - t0) / total);
      const e = ease(t);
      if (ring) ring.setAttribute('stroke-dashoffset', String(100 - e * 100));
      if (ldn) ldn.textContent = String(Math.round(e * 100));
      if (t < 1) return requestAnimationFrame(frame);
      if (!flashed) {
        flashed = true;
        loader.classList.add('flash');
        if (window.anime) {
          try { window.anime({ targets: '.loader__logo', scale: [1, 1.12, 1], duration: 450, easing: 'easeOutElastic(1,.6)' }); } catch (e2) { /* noop */ }
        }
      }
      setTimeout(() => { loader.classList.add('out'); setReady(); }, RM ? 50 : 200);
    })(t0);
    // respaldo duro
    setTimeout(setReady, 2300);
  }

  /* ======================= Lenis (scroll suave «slow») ======================= */
  let lenis = null;
  function initLenis() {
    if (lenis || RM || !FINE || !window.Lenis) return;
    try {
      lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
      lenis.on('scroll', () => requestTick());
      const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    } catch (e) { lenis = null; }
  }
  function goTo(target) {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -64, duration: 1.6 });
    else el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const t = $(id);
    if (!t) return;
    e.preventDefault();
    closeMenu();
    goTo(t);
    history.replaceState(null, '', id);
  });

  /* ======================= Texto partido por palabras ======================= */
  function splitNode(node, state) {
    Array.from(node.childNodes).forEach((n) => {
      if (n.nodeType === 3) {
        const parts = n.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span');
          w.className = 'w';
          const s = document.createElement('span');
          s.textContent = p;
          s.style.setProperty('--i', state.i++);
          w.appendChild(s);
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) {
        if (n.classList.contains('grad-t')) n.classList.add('sp');
        splitNode(n, state);
      }
    });
  }
  $$('[data-split]').forEach((el) => {
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    el.setAttribute('aria-label', label);
    splitNode(el, { i: 0 });
    $$('.w', el).forEach((w) => w.setAttribute('aria-hidden', 'true'));
  });

  /* ======================= Revelado + respaldo por geometría ======================= */
  const revealEls = $$('[data-reveal], [data-split]');
  const isHeroH1 = (el) => el.matches('.hero h1');

  function markIn(el) {
    if (el.classList.contains('in')) return;
    if (isHeroH1(el) && !readyDone) return;
    el.classList.add('in');
    $$('[data-count]', el).forEach(countUp);
    if (el.matches('[data-count]')) countUp(el);
  }
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { markIn(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.15 });
    revealEls.forEach((el) => { if (!isHeroH1(el)) io.observe(el); });
  }
  function sweep() {
    const h = vh();
    revealEls.forEach((el) => {
      if (el.classList.contains('in')) return;
      if (isHeroH1(el)) { if (readyDone) el.classList.add('in'); return; }
      const r = el.getBoundingClientRect();
      if (r.top < h * 0.95) markIn(el);
    });
  }
  setTimeout(sweep, 2000);
  setTimeout(sweep, 4500);

  /* ======================= Contadores ======================= */
  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    const end = parseFloat(el.dataset.count);
    if (!isFinite(end) || RM) { return; }
    const t0 = performance.now();
    const dur = 1600;
    (function f(now) {
      const t = clamp((now - t0) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(end * e).toLocaleString('es-MX');
      if (t < 1) requestAnimationFrame(f);
      else el.textContent = end.toLocaleString('es-MX');
    })(t0);
  }

  /* ======================= Motor de scroll (--p) ======================= */
  const reg = [];
  $$('[data-p]').forEach((el) => reg.push({ el, mode: el.dataset.p }));
  const nav = $('#nav');
  const progress = $('#progress');
  const mani = $('#manifiesto');
  const maniWords = [];
  const maniCta = $('#maniCta');
  let maniLast = -1;
  const xp = $('#cambio');
  const tratSection = $('#tratamientos');
  const tratScroll = $('#tratScroll');
  const tratTrack = $('#tratTrack');
  const tratBar = $('#tratBar');
  const tratCount = $('#tratCount');
  const pasos = $$('.paso');
  const rows = $$('.cinta__row');
  let ticking = false;
  let lastY = window.scrollY;
  let vel = 0;
  let hpin = false;
  let maxX = 0;
  const wafBubble = $('#wafBubble');

  // manifiesto: palabra a palabra
  const maniText = $('#maniText');
  if (maniText) {
    (function wrap(node) {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'mw';
            s.textContent = p;
            maniWords.push(s);
            frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) wrap(n);
      });
    })(maniText);
  }

  function requestTick() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(tick);
  }

  function tick() {
    ticking = false;
    const y = window.scrollY;
    const dy = y - lastY;
    lastY = y;
    const H = vh();

    // barra de progreso + nav
    const max = Math.max(1, document.documentElement.scrollHeight - H);
    if (progress) progress.style.transform = `scaleX(${clamp(y / max)})`;
    if (nav) nav.classList.toggle('scrolled', y > 40);

    if (!RM) {
      reg.forEach(({ el, mode }) => {
        const r = el.getBoundingClientRect();
        let p;
        if (mode === 'sticky') p = clamp(-r.top / Math.max(1, r.height - H));
        else if (mode === 'view') p = clamp((H - r.top) / (H + r.height));
        else if (mode === 'hero') {
          p = clamp(-r.top / Math.max(1, r.height));
          el.style.setProperty('--hp', p.toFixed(4));
        } else if (mode === 'wm') {
          p = clamp((H - r.top) / (H * 0.8));
          if (y + H >= document.documentElement.scrollHeight - 6) p = 1;
        } else return;
        el.style.setProperty('--p', p.toFixed(4));
        if (el === mani) updateMani(p);
        if (el === xp) {
          const ex = clamp(p / 0.7);
          el.style.setProperty('--ex', ex.toFixed(4));
          el.classList.toggle('show', ex > 0.8);
        }
        if (el === tratScroll) updateTrat(p);
      });

      // método: hélice por fila
      pasos.forEach((el) => {
        const r = el.getBoundingClientRect();
        const sp = clamp((H * 0.62 - r.top) / Math.max(1, r.height));
        el.style.setProperty('--sp', sp.toFixed(4));
        const on = sp > 0.5;
        if (on && !el.classList.contains('bloom')) {
          el.classList.add('bloom');
          if (window.anime) {
            try { window.anime({ targets: el.querySelector('.node'), scale: [1, 1.35, 1], duration: 900, easing: 'easeOutElastic(1,.5)' }); } catch (e) { /* noop */ }
          }
        } else if (!on && el.classList.contains('bloom') && sp < 0.3) el.classList.remove('bloom');
      });

      // cinta: velocidad y skew según el scroll
      vel = vel * 0.86 + dy * 0.14;
      rows.forEach((row) => {
        const k = clamp(vel, -40, 40);
        row.style.setProperty('--sk', `${(k * 0.2).toFixed(2)}deg`);
        const track = row.firstElementChild;
        if (track && track.getAnimations) {
          const an = track.getAnimations()[0];
          if (an) an.playbackRate = 1 + Math.min(6, Math.abs(k) * 0.35);
        }
      });
      if (Math.abs(vel) > 0.05) requestAnimationFrame(decayVel);

      // burbuja de WhatsApp: se oculta con scroll fuerte
      if (wafBubble && Math.abs(dy) > 90) wafBubble.classList.remove('show');
    }
    activeDots();
  }
  function decayVel() {
    if (!ticking && Math.abs(vel) > 0.05) { lastY = window.scrollY; requestTick(); }
  }

  function updateMani(p) {
    const n = maniWords.length;
    if (!n) return;
    const t = clamp((p - 0.06) / 0.72);
    const count = Math.round(t * n);
    if (count !== maniLast) {
      maniWords.forEach((w, i) => w.classList.toggle('lit', i < count));
      maniLast = count;
    }
    if (maniCta) maniCta.classList.toggle('show', p > 0.82);
  }

  /* ---- galería horizontal de tratamientos ---- */
  function setupTrat() {
    if (!tratSection || !tratScroll || !tratTrack) return;
    const on = vw() >= 1100 && !RM;
    hpin = on;
    tratSection.classList.toggle('hpin', on);
    if (on) {
      tratTrack.style.transform = '';
      maxX = Math.max(0, tratTrack.scrollWidth - vw());
      tratScroll.style.height = `${Math.round(maxX + vh())}px`;
    } else {
      tratScroll.style.height = '';
      tratTrack.style.transform = '';
    }
    requestTick();
  }
  function updateTrat(p) {
    if (!hpin) return;
    tratTrack.style.transform = `translate3d(${(-p * maxX).toFixed(1)}px,0,0)`;
    if (tratBar) tratBar.style.transform = `scaleX(${p.toFixed(3)})`;
    if (tratCount) {
      const i = Math.min(6, Math.floor(p * 6) + 1);
      tratCount.textContent = `0${i} / 06`;
    }
  }

  window.addEventListener('scroll', () => { requestTick(); requestAnimationFrame(sweep); }, { passive: true });
  window.addEventListener('resize', () => { setupTrat(); requestTick(); requestAnimationFrame(sweep); sizeCanvases(); }, { passive: true });

  /* ======================= Menú móvil ======================= */
  const burger = $('#burger');
  const menu = $('#menu');
  function openMenu() {
    if (!menu) return;
    html.classList.add('menu-open');
    menu.classList.add('open');
    menu.setAttribute('aria-hidden', 'false');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Cerrar menú');
    if (lenis) lenis.stop();
    else document.body.style.overflow = 'hidden';
  }
  function closeMenu() {
    if (!menu || !menu.classList.contains('open')) return;
    html.classList.remove('menu-open');
    menu.classList.remove('open');
    menu.setAttribute('aria-hidden', 'true');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Abrir menú');
    if (lenis) lenis.start();
    else document.body.style.overflow = '';
  }
  if (menu) $$('.menu__nav a', menu).forEach((a, i) => a.style.setProperty('--i', i));
  if (burger) burger.addEventListener('click', () => (menu.classList.contains('open') ? closeMenu() : openMenu()));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  /* ======================= Puntos laterales ======================= */
  const dotLinks = $$('[data-dot]');
  const dotSecs = dotLinks.map((a) => $('#' + a.dataset.dot));
  const navLinks = $$('.nav__links a');
  function activeDots() {
    const mid = vh() * 0.45;
    let cur = -1;
    dotSecs.forEach((s, i) => {
      if (!s) return;
      const r = s.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) cur = i;
    });
    dotLinks.forEach((a, i) => a.setAttribute('aria-current', i === cur ? 'true' : 'false'));
    const curId = cur >= 0 ? dotLinks[cur].dataset.dot : '';
    navLinks.forEach((a) => a.classList.toggle('act', a.getAttribute('href') === '#' + curId));
    const dark = ['metodo', 'empezar'].some((id) => {
      const s = document.getElementById(id);
      if (!s) return false;
      const r = s.getBoundingClientRect();
      return r.top <= mid && r.bottom > mid;
    });
    html.classList.toggle('dark-sec', dark);
  }

  /* ======================= Horario «Abierto ahora» ======================= */
  const SLOTS = { 1: [[540, 840], [900, 1140]], 2: [[540, 840], [900, 1140]], 3: [[540, 840], [900, 1140]], 4: [[540, 840], [900, 1140]], 5: [[540, 840], [900, 1140]], 6: [[540, 900]], 0: [] };
  const DAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const DNAME = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const fmt = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  function mxNow() {
    try {
      const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
      const g = (t) => (parts.find((p) => p.type === t) || {}).value;
      return { day: DAYS[g('weekday')], min: (parseInt(g('hour'), 10) % 24) * 60 + parseInt(g('minute'), 10) };
    } catch (e) {
      const d = new Date();
      return { day: d.getDay(), min: d.getHours() * 60 + d.getMinutes() };
    }
  }
  function updateHours() {
    const { day, min } = mxNow();
    const slots = SLOTS[day] || [];
    const cur = slots.find(([a, b]) => min >= a && min < b);
    let txt; let open = false;
    if (cur) { open = true; txt = `Abierto ahora · cierra a las ${fmt(cur[1])}`; }
    else {
      let found = null;
      for (let off = 0; off < 8 && !found; off++) {
        const d = (day + off) % 7;
        const s = (SLOTS[d] || []).find(([a]) => off > 0 || a > min);
        if (s) found = { off, d, start: s[0] };
      }
      if (found) {
        const when = found.off === 0 ? 'hoy' : found.off === 1 ? 'mañana' : `el ${DNAME[found.d]}`;
        txt = `Cerrado · abre ${when} ${fmt(found.start)}`;
      } else txt = 'Cerrado';
    }
    $$('[data-open]').forEach((p) => {
      p.classList.toggle('on', open);
      p.classList.toggle('off', !open);
      const t = $('[data-open-txt]', p);
      if (t) t.textContent = txt;
    });
    $$('.hrs tr[data-days]').forEach((tr) => tr.classList.toggle('hoy', tr.dataset.days.split(',').map(Number).includes(day)));
  }
  updateHours();
  setInterval(updateHours, 60000);

  /* ======================= Puntero: halo, magnético, hero, tarjetas ======================= */
  const halo = $('#halo');
  const hero = $('.hero');
  const orb = $('#orb');
  const pt = { x: vw() / 2, y: vh() / 2, hx: vw() / 2, hy: vh() / 2, nx: 0, ny: 0 };
  const orbS = { px: 0, py: 0, tx: 0, ty: 0 };
  let ptrRunning = false;

  if (FINE && !RM) {
    window.addEventListener('pointermove', (e) => {
      pt.x = e.clientX; pt.y = e.clientY;
      if (orb) {
        const r = orb.getBoundingClientRect();
        pt.nx = clamp((e.clientX - (r.left + r.width / 2)) / (vw() / 2), -1, 1);
        pt.ny = clamp((e.clientY - (r.top + r.height / 2)) / (vh() / 2), -1, 1);
      }
      if (!ptrRunning) { ptrRunning = true; requestAnimationFrame(ptrLoop); }
    }, { passive: true });
    document.addEventListener('pointerover', (e) => {
      if (halo) halo.dataset.big = e.target.closest('a,button,summary,.mod') ? '1' : '';
    });
  }
  function ptrLoop() {
    pt.hx = lerp(pt.hx, pt.x, 0.18); pt.hy = lerp(pt.hy, pt.y, 0.18);
    if (halo) {
      const big = halo.dataset.big ? 1.9 : 1;
      halo.style.transform = `translate(${pt.hx.toFixed(1)}px,${pt.hy.toFixed(1)}px) scale(${big})`;
    }
    orbS.px = lerp(orbS.px, pt.nx, 0.08); orbS.py = lerp(orbS.py, pt.ny, 0.08);
    orbS.tx = lerp(orbS.tx, pt.nx * 6, 0.07); orbS.ty = lerp(orbS.ty, -pt.ny * 6, 0.07);
    if (orb) {
      orb.style.setProperty('--px', orbS.px.toFixed(3));
      orb.style.setProperty('--py', orbS.py.toFixed(3));
      orb.style.setProperty('--tx', orbS.tx.toFixed(2));
      orb.style.setProperty('--ty', orbS.ty.toFixed(2));
    }
    const still = Math.abs(pt.hx - pt.x) < 0.3 && Math.abs(pt.hy - pt.y) < 0.3 && Math.abs(orbS.px - pt.nx) < 0.002 && Math.abs(orbS.py - pt.ny) < 0.002;
    if (still) { ptrRunning = false; return; }
    requestAnimationFrame(ptrLoop);
  }

  if (FINE && !RM) {
    // botones magnéticos (±8 px)
    $$('[data-mag]').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width - 0.5) * 16;
        const y = ((e.clientY - r.top) / r.height - 0.5) * 16;
        b.style.transform = `translate(${clamp(x, -8, 8).toFixed(1)}px,${clamp(y, -8, 8).toFixed(1)}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
    // tilt 3D + spotlight en tarjetas de tratamiento
    $$('.card3d').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        c.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        c.style.setProperty('--ry', `${((px - 0.5) * 10).toFixed(2)}deg`);
        c.style.setProperty('--rx', `${((0.5 - py) * 10).toFixed(2)}deg`);
      });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
    // tarjeta de regalo responde al puntero
    const gs = $('#giftStage');
    const gt = $('#giftTilt');
    if (gs && gt) {
      gs.addEventListener('pointermove', (e) => {
        const r = gs.getBoundingClientRect();
        gt.style.setProperty('--gx', (((e.clientX - r.left) / r.width - 0.5) * 22).toFixed(2));
        gt.style.setProperty('--gy', ((0.5 - (e.clientY - r.top) / r.height) * 14).toFixed(2));
      });
      gs.addEventListener('pointerleave', () => { gt.style.setProperty('--gx', 0); gt.style.setProperty('--gy', 0); });
    }
  }
  // spotlight también en bento (sin tilt)
  if (FINE) {
    $$('.bc').forEach((c) => c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${((e.clientX - r.left) / r.width * 100).toFixed(1)}%`);
      c.style.setProperty('--my', `${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`);
    }));
  }

  /* ======================= Canvas: partículas ======================= */
  const canvases = [];
  const MOBILE = () => vw() < 768;

  function makeField(canvas, cfg) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const f = { canvas, ctx, cfg, parts: [], w: 0, h: 0, dpr: 1, visible: false, raf: 0, t: 0, last: 0 };
    canvases.push(f);
    f.resize = () => {
      const r = canvas.getBoundingClientRect();
      f.dpr = Math.min(2, window.devicePixelRatio || 1);
      f.w = Math.max(1, r.width); f.h = Math.max(1, r.height);
      canvas.width = Math.round(f.w * f.dpr); canvas.height = Math.round(f.h * f.dpr);
      ctx.setTransform(f.dpr, 0, 0, f.dpr, 0, 0);
      const n = MOBILE() ? cfg.mobile : cfg.desktop;
      f.parts = Array.from({ length: n }, () => cfg.spawn(f, true));
      if (RM) draw(f, 0);
    };
    f.resize();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => {
        f.visible = en[0].isIntersecting;
        if (f.visible && !RM) startField(f);
      }).observe(canvas);
    } else { f.visible = true; if (!RM) startField(f); }
    if (RM) draw(f, 0);
  }
  function startField(f) {
    if (f.raf) return;
    f.last = performance.now();
    const loop = (now) => {
      f.raf = 0;
      if (!f.visible || document.hidden) return;
      const dt = Math.min(0.05, (now - f.last) / 1000);
      f.last = now;
      draw(f, dt);
      f.raf = requestAnimationFrame(loop);
    };
    f.raf = requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) canvases.forEach((f) => { if (f.visible && !RM) startField(f); }); });
  function sizeCanvases() { canvases.forEach((f) => f.resize()); }
  function draw(f, dt) {
    f.t += dt;
    f.ctx.clearRect(0, 0, f.w, f.h);
    f.cfg.step(f, dt);
  }

  // Hero y cierre: gotas, hojas y puntos que ascienden
  const bioField = (colors, alphaMul) => ({
    mobile: 36, desktop: 80,
    spawn(f, init) {
      const type = ['drop', 'leaf', 'dot'][Math.floor(Math.random() * 3)];
      return { type, x: Math.random() * f.w, x0: 0, y: init ? Math.random() * f.h : f.h + 20, sp: 8 + Math.random() * 16, amp: 6 + Math.random() * 20, fr: 0.3 + Math.random() * 0.7, ph: Math.random() * 6.28, s: 3 + Math.random() * 7, a: (0.18 + Math.random() * 0.32) * alphaMul, c: colors[Math.floor(Math.random() * colors.length)], rot: Math.random() * 6.28, push: 0, pushY: 0 };
    },
    step(f, dt) {
      const ctx = f.ctx;
      const rect = f.canvas.getBoundingClientRect();
      const mx = pt.x - rect.left; const my = pt.y - rect.top;
      f.parts.forEach((p, i) => {
        p.y -= p.sp * dt;
        if (p.x0 === 0) p.x0 = p.x;
        let ox = Math.sin(f.t * p.fr + p.ph) * p.amp;
        const dx = p.x0 + ox + p.push - mx; const dy = p.y + p.pushY - my;
        const d = Math.hypot(dx, dy);
        if (FINE && d < 120 && d > 0.1) { const k = (1 - d / 120) * 2.2; p.push += (dx / d) * k; p.pushY += (dy / d) * k; }
        p.push *= 0.96; p.pushY *= 0.96;
        const x = p.x0 + ox + p.push; const y = p.y + p.pushY;
        if (p.y < -20) f.parts[i] = this.spawn(f, false);
        ctx.globalAlpha = p.a; ctx.fillStyle = p.c; ctx.strokeStyle = p.c;
        if (p.type === 'dot') { ctx.beginPath(); ctx.arc(x, y, p.s * 0.4, 0, 6.283); ctx.fill(); }
        else if (p.type === 'drop') {
          ctx.save(); ctx.translate(x, y); ctx.beginPath();
          ctx.moveTo(0, -p.s); ctx.bezierCurveTo(p.s * 0.9, -p.s * 0.1, p.s * 0.7, p.s * 0.9, 0, p.s * 0.9);
          ctx.bezierCurveTo(-p.s * 0.7, p.s * 0.9, -p.s * 0.9, -p.s * 0.1, 0, -p.s); ctx.fill(); ctx.restore();
        } else {
          ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot + Math.sin(f.t * p.fr + p.ph) * 0.5);
          ctx.beginPath(); ctx.moveTo(0, -p.s * 1.2);
          ctx.quadraticCurveTo(p.s * 0.9, 0, 0, p.s * 1.2); ctx.quadraticCurveTo(-p.s * 0.9, 0, 0, -p.s * 1.2); ctx.fill();
          ctx.globalAlpha = p.a * 1.4; ctx.lineWidth = 0.7; ctx.strokeStyle = '#fff';
          ctx.beginPath(); ctx.moveTo(0, -p.s * 0.9); ctx.lineTo(0, p.s * 0.9); ctx.stroke(); ctx.restore();
        }
      });
      ctx.globalAlpha = 1;
    }
  });
  makeField($('#fx-hero'), bioField(['#86CC3A', '#0096B4', '#1F8A3B'], 1));
  makeField($('#fx-cierre'), bioField(['#86CC3A', '#5FD4E6', '#7FE3F0'], 1.1));

  // Método: luciérnagas con líneas entre cercanas
  makeField($('#fx-metodo'), {
    mobile: 28, desktop: 40,
    spawn(f) {
      return { x: Math.random() * f.w, y: Math.random() * f.h, vx: (Math.random() - 0.5) * 22, vy: (Math.random() - 0.5) * 22, r: 1.6 + Math.random() * 2, c: Math.random() < 0.55 ? '134,204,58' : '95,212,230', ph: Math.random() * 6.28 };
    },
    step(f, dt) {
      const ctx = f.ctx;
      f.parts.forEach((p) => {
        p.vx += (Math.random() - 0.5) * 18 * dt; p.vy += (Math.random() - 0.5) * 18 * dt;
        p.vx = clamp(p.vx, -26, 26); p.vy = clamp(p.vy, -26, 26);
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < 0) p.x = f.w; if (p.x > f.w) p.x = 0; if (p.y < 0) p.y = f.h; if (p.y > f.h) p.y = 0;
      });
      for (let i = 0; i < f.parts.length; i++) {
        const a = f.parts[i];
        for (let j = i + 1; j < f.parts.length; j++) {
          const b = f.parts[j]; const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 130) { ctx.strokeStyle = `rgba(${a.c},${(0.16 * (1 - d / 130)).toFixed(3)})`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
      }
      f.parts.forEach((p) => {
        const glow = 0.55 + 0.45 * Math.sin(f.t * 1.4 + p.ph);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 7);
        g.addColorStop(0, `rgba(${p.c},${(0.55 * glow).toFixed(3)})`); g.addColorStop(1, `rgba(${p.c},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 7, 0, 6.283); ctx.fill();
        ctx.fillStyle = `rgba(${p.c},${(0.9 * glow).toFixed(3)})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      });
    }
  });

  /* ======================= Formulario → WhatsApp ======================= */
  const form = $('#form');
  if (form) {
    const F = {
      nombre: $('#f-nombre'), nac: $('#f-nac'), mail: $('#f-mail'), tel: $('#f-tel'), serv: $('#f-serv'), msg: $('#f-msg'),
    };
    const E = { nombre: $('#e-nombre'), nac: $('#e-nac'), mail: $('#e-mail'), tel: $('#e-tel') };
    const ringFill = $('#ringFill');
    const ringTxt = $('#ringTxt');
    const steps = $('#steps');
    const touched = {};
    const digits = (s) => String(s || '').replace(/\D/g, '');
    const checks = {
      nombre: (v) => (v.trim().split(/\s+/).filter((x) => x.length > 1).length >= 2 ? '' : 'Escribe tu nombre completo (nombre y apellido).'),
      nac: (v) => {
        if (!v) return 'Indica tu fecha de nacimiento.';
        const d = new Date(v); const now = new Date();
        if (isNaN(d) || d > now || d.getFullYear() < 1900) return 'Revisa la fecha de nacimiento.';
        return '';
      },
      mail: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Escribe un correo válido, por ejemplo nombre@correo.com.'),
      tel: (v) => { const d = digits(v); const t = d.length === 12 && d.startsWith('52') ? d.slice(2) : d; return t.length === 10 ? '' : 'Tu teléfono debe tener 10 dígitos.'; },
    };
    function validate(k, show) {
      const msg = checks[k](F[k].value);
      const wrap = F[k].closest('.fld');
      if (show) {
        E[k].textContent = msg;
        wrap.classList.toggle('bad', !!msg);
        wrap.classList.toggle('good', !msg && !!F[k].value);
        F[k].setAttribute('aria-invalid', msg ? 'true' : 'false');
      }
      return !msg;
    }
    function progress4() {
      const ok = Object.keys(checks).filter((k) => !checks[k](F[k].value)).length;
      if (ringFill) ringFill.setAttribute('stroke-dashoffset', String(100 - (ok / 4) * 100));
      if (ringTxt) ringTxt.textContent = `${ok} de 4 datos listos`;
      if (steps) {
        steps.style.setProperty('--fp', String(ok / 4));
        const li = $$('li', steps);
        li[0].classList.toggle('done', ok >= 1 || !!touched.serv);
        li[1].classList.toggle('done', ok >= 4);
        li[2].classList.toggle('done', !!form.dataset.sent);
      }
      return ok;
    }
    Object.keys(checks).forEach((k) => {
      F[k].addEventListener('input', () => { if (touched[k]) validate(k, true); progress4(); });
      F[k].addEventListener('blur', () => { touched[k] = true; validate(k, true); progress4(); });
    });
    F.serv.addEventListener('change', () => { touched.serv = true; progress4(); });
    F.tel.addEventListener('input', () => {
      const d = digits(F.tel.value).slice(0, 12);
      const t = d.length === 12 && d.startsWith('52') ? d.slice(2) : d.slice(0, 10);
      F.tel.value = t.replace(/^(\d{3})(\d{0,3})(\d{0,4}).*$/, (m, a, b, c) => [a, b, c].filter(Boolean).join(' '));
    });
    progress4();

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!hasWA) return;
      let first = null;
      Object.keys(checks).forEach((k) => { touched[k] = true; if (!validate(k, true) && !first) first = F[k]; });
      progress4();
      if (first) { first.focus(); return; }
      const mod = ($('input[name="mod"]:checked', form) || {}).value || 'En consultorio';
      const [y, m, d] = F.nac.value.split('-');
      let tel = digits(F.tel.value); if (tel.length === 12 && tel.startsWith('52')) tel = tel.slice(2);
      const msg = F.msg.value.trim();
      const text = `Hola, soy ${F.nombre.value.trim()}. Quiero agendar una cita en Nutriestetic.\n• Servicio: ${F.serv.value}\n• Modalidad: ${mod}\n• Fecha de nacimiento: ${d}/${m}/${y}\n• Correo electrónico: ${F.mail.value.trim()}\n• Teléfono: ${tel}${msg ? `\n${msg}` : ''}`;
      const ok = $('#formOk');
      if (ok) { ok.hidden = false; const clone = ok.cloneNode(true); ok.replaceWith(clone); }
      form.dataset.sent = '1';
      progress4();
      const url = waLink(text);
      setTimeout(() => {
        const w = window.open(url, '_blank', 'noopener');
        if (!w) window.location.href = url;
      }, 700);
    });
  }

  /* ======================= Burbuja del botón flotante ======================= */
  if (wafBubble && hasWA) {
    setTimeout(() => {
      wafBubble.classList.add('show');
      setTimeout(() => wafBubble.classList.remove('show'), 5000);
    }, 6000);
  }

  /* ======================= Arranque ======================= */
  setupTrat();
  tick();
  runLoader();
  window.addEventListener('load', () => { setupTrat(); sizeCanvases(); initLenis(); requestTick(); });
  if (document.readyState === 'complete') { initLenis(); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { setupTrat(); requestTick(); });
})();
