/* Shared motion kit: smooth scroll, scroll progress (--p), reveals, 3D tilt, counters, fake form, menu. */
(() => {
  const d = document.documentElement, $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const motion = d.classList.contains('motion');
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const clamp = v => Math.min(1, Math.max(0, v));

  if (motion && fine) import('https://cdn.jsdelivr.net/npm/lenis@1.1.20/+esm').then(({ default: Lenis }) => {
    const l = new Lenis({ lerp: 0.085, anchors: true });
    const raf = t => { l.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }).catch(() => {});

  /* split text */
  $$('[data-split],[data-lit]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', words.join(' '));
    el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true" style="--i:${i}"><span>${w}</span></span>`).join(' ');
    el.style.setProperty('--n', words.length);
  });

  /* reveal */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    (e.target._r || [e.target]).forEach(t => t.classList.add('in'));
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
  $$('[data-r],[data-split]').forEach(el => {
    const watch = el.dataset.r === 'clip' ? el.parentElement : el;
    (watch._r = watch._r || []).push(el);
    io.observe(watch);
  });

  /* scroll progress */
  const els = $$('[data-p]');
  let last = scrollY, queued = false;
  const upd = () => {
    queued = false;
    const vh = innerHeight;
    if (motion) els.forEach(el => {
      const r = el.getBoundingClientRect(), m = el.dataset.p;
      const p = clamp(m === 'pin' ? -r.top / Math.max(1, r.height - vh)
        : m === 'exit' ? -r.top / r.height
        : m === 'enter' ? (vh - r.top) / (vh * 0.85)
        : (vh - r.top) / (vh + r.height));
      el.style.setProperty('--p', p.toFixed(4));
      el.dispatchEvent(new CustomEvent('progress', { detail: p }));
    });
    d.style.setProperty('--sp', clamp(scrollY / Math.max(1, d.scrollHeight - vh)).toFixed(4));
    d.classList.toggle('scrolled', scrollY > 40);
    d.classList.toggle('down', scrollY > last && scrollY > 500);
    last = scrollY;
  };
  const q = () => { if (!queued) { queued = true; requestAnimationFrame(upd); } };
  addEventListener('scroll', q, { passive: true });
  addEventListener('resize', q);
  addEventListener('load', upd);
  setTimeout(upd, 0);

  /* 3D tilt */
  if (motion && fine) $$('[data-tilt]').forEach(el => {
    const max = +el.dataset.tilt || 8;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--rx', ((0.5 - y) * max).toFixed(2) + 'deg');
      el.style.setProperty('--ry', ((x - 0.5) * max).toFixed(2) + 'deg');
      el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      el.classList.add('tilting');
    });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); el.classList.remove('tilting');
    });
  });

  /* counters */
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, dec = +(el.dataset.dec || 0), t0 = performance.now();
    const step = t => {
      const k = clamp((t - t0) / 1600), v = to * (1 - Math.pow(1 - k, 4));
      el.textContent = (el.dataset.pre || '') + v.toLocaleString('en-CA', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (el.dataset.suf || '');
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: 0.4 });
  if (motion) $$('[data-count]').forEach(el => cio.observe(el));

  /* video pause */
  const v = document.querySelector('[data-video]');
  if (v) {
    if (!motion) { v.removeAttribute('autoplay'); v.pause(); }
    else { v.playbackRate = 0.75; v.addEventListener('loadedmetadata', () => v.playbackRate = 0.75); }
    $$('[data-video-btn]').forEach(b => {
      const set = () => { b.setAttribute('aria-label', v.paused ? 'Play background video' : 'Pause background video'); b.classList.toggle('paused', v.paused); };
      b.addEventListener('click', () => { v.paused ? v.play() : v.pause(); });
      v.addEventListener('play', set); v.addEventListener('pause', set); set();
    });
  }

  /* menu */
  $$('[data-menu-btn]').forEach(b => b.addEventListener('click', () => {
    const open = d.classList.toggle('menu-open');
    $$('[data-menu-btn]').forEach(x => x.setAttribute('aria-expanded', open));
  }));
  const close = () => { d.classList.remove('menu-open'); $$('[data-menu-btn]').forEach(x => x.setAttribute('aria-expanded', false)); };
  addEventListener('keydown', e => e.key === 'Escape' && close());
  $$('[data-menu] a').forEach(a => a.addEventListener('click', close));

  /* mockup form: validates, never sends */
  $$('form[data-form]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    let first = null;
    $$('input,select', f).forEach(i => {
      const bad = !i.value.trim() || !i.checkValidity();
      i.setAttribute('aria-invalid', bad);
      i.closest('.fld').classList.toggle('bad', bad);
      if (bad && !first) first = i;
    });
    if (first) return first.focus();
    f.classList.add('sent');
    f.querySelector('.done').focus();
  }));

  /* decks: [data-deck] children get data-pos */
  $$('[data-deck]').forEach(deck => {
    const items = $$(':scope > *', deck), root = deck.closest('section'), n = items.length;
    let cur = 0;
    const paint = () => items.forEach((it, i) => {
      const pos = (i - cur + n) % n;
      it.dataset.pos = pos === 0 ? 0 : pos === 1 ? 1 : pos === n - 1 ? -1 : 2;
      it.setAttribute('aria-hidden', pos !== 0);
    });
    $$('[data-next]', root).forEach(b => b.addEventListener('click', () => { cur = (cur + 1) % n; paint(); }));
    $$('[data-prev]', root).forEach(b => b.addEventListener('click', () => { cur = (cur - 1 + n) % n; paint(); }));
    paint();
  });
})();
