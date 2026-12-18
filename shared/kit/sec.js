/* Behaviour for the compact sections. Everything is readable without it. */
(function () {
  var root = document.documentElement;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function all(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  root.classList.add('x-js');

  /* reveal on scroll */
  if (!calm && 'IntersectionObserver' in window) {
    root.classList.add('x-motion');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    all('[data-s]').forEach(function (el) { io.observe(el); });
    var queued = false;
    addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        all('[data-s]:not(.in)').forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight * .92) el.classList.add('in'); });
      });
    }, { passive: true });
  }

  /* soft light that follows the pointer */
  all('[data-glow]').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* tabs, expanding panels, rows and the single-review stage */
  all('[data-tabs]').forEach(function (box) {
    var tabs = all('[data-tab]', box), panels = all('[data-panel]', box), now = 0, timer;
    function set(i) {
      now = i;
      tabs.forEach(function (t) {
        var on = +t.getAttribute('data-tab') === i;
        t.classList.toggle('on', on);
        if (t.getAttribute('role') === 'tab') { t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; }
      });
      panels.forEach(function (p) { p.classList.toggle('on', +p.getAttribute('data-panel') === i); });
    }
    function stop() { clearInterval(timer); }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { stop(); set(i); });
      t.addEventListener('focus', function () { stop(); set(i); });
      if (box.hasAttribute('data-hover')) t.addEventListener('pointerenter', function () { set(i); });
      t.addEventListener('keydown', function (e) {
        var k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!k) return;
        e.preventDefault();
        var next = (i + k + tabs.length) % tabs.length;
        set(next); tabs[next].focus();
      });
    });
    set(0);
    if (box.hasAttribute('data-auto') && !calm) {
      var start = function () { stop(); timer = setInterval(function () { set((now + 1) % tabs.length); }, 7000); };
      box.addEventListener('pointerenter', stop);
      box.addEventListener('pointerleave', start);
      start();
    }
  });

  /* conditions: plays through on wide screens while in view; a click picks one */
  all('[data-show]').forEach(function (box) {
    var rows = all('article', box), shots = all('figure', box), frame = box.querySelector('.x-show__frame'), now = 0;
    function set(i) {
      if (i === now) return;
      shots.forEach(function (f) { f.classList.remove('prev'); });
      shots[now].classList.remove('on');
      shots[now].classList.add('prev');
      void shots[i].offsetWidth;
      shots[i].classList.add('on');
      rows.forEach(function (r, k) {
        r.classList.toggle('on', k === i);
        r.querySelector('button').setAttribute('aria-expanded', k === i);
      });
      now = i;
    }
    var intent;
    rows.forEach(function (r, i) {
      r.addEventListener('click', function () { set(i); });
      r.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(intent);
        intent = setTimeout(function () { set(i); }, 90);
      });
      r.addEventListener('pointerleave', function () { clearTimeout(intent); });
    });
    /* equal text blocks: the row under the pointer stays under it while others fold */
    function level() {
      var texts = rows.map(function (r) { return r.querySelector('p'); });
      texts.forEach(function (t) { t.style.minHeight = ''; });
      var tall = Math.max.apply(null, texts.map(function (t) { return t.offsetHeight; }));
      texts.forEach(function (t) { t.style.minHeight = tall + 'px'; });
    }
    level();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(level);
    addEventListener('resize', level);
    box.addEventListener('animationend', function (e) { if (e.animationName === 'x-fill') set((now + 1) % rows.length); });
    if (calm) return;
    if ('IntersectionObserver' in window && matchMedia('(min-width: 861px)').matches) {
      new IntersectionObserver(function (es) { box.classList.toggle('live', es[0].isIntersecting); }, { threshold: .4 }).observe(box);
    }
    if (matchMedia('(hover: hover)').matches) {
      frame.addEventListener('pointermove', function (e) {
        var r = frame.getBoundingClientRect();
        frame.style.setProperty('--rx', ((.5 - (e.clientY - r.top) / r.height) * 5).toFixed(2) + 'deg');
        frame.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 6).toFixed(2) + 'deg');
      });
      frame.addEventListener('pointerleave', function () { frame.style.setProperty('--rx', '0deg'); frame.style.setProperty('--ry', '0deg'); });
    }
  });

  /* "Read more" only where a review is cut off */
  function readers() {
    all('.x-read').forEach(function (b) {
      var q = b.previousElementSibling;
      if (!b.parentNode.classList.contains('open')) b.hidden = q.scrollHeight <= q.clientHeight + 2;
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.x-read');
    if (!b) return;
    var open = b.parentNode.classList.toggle('open');
    b.textContent = open ? 'Show less' : 'Read more';
  });

  /* the warning under the video opens in full */
  all('.x-note button').forEach(function (b) {
    b.addEventListener('click', function () {
      var open = b.parentNode.classList.toggle('open');
      b.setAttribute('aria-expanded', open);
      b.textContent = open ? 'Show less' : 'Read more';
    });
  });

  /* the surgeon video plays in a window on the page; without script the card is a plain link */
  var watch = document.querySelector('[data-yt]'), player = document.querySelector('.x-player');
  if (watch && player && player.showModal) {
    var screen_ = player.querySelector('div');
    watch.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      screen_.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + watch.getAttribute('data-yt') + '?autoplay=1&rel=0" title="Hand Surgery Montreal - Chirurgie de la main Montreal" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
      player.showModal();
    });
    player.querySelector('button').addEventListener('click', function () { player.close(); });
    player.addEventListener('click', function (e) { if (e.target === player) player.close(); });
    player.addEventListener('close', function () { screen_.innerHTML = ''; });
  }

  /* moving rows and columns: a second copy makes the loop seamless */
  if (!calm) {
    all('[data-marquee],[data-vmarquee]').forEach(function (m) {
      var track = m.firstElementChild;
      Array.prototype.slice.call(track.children).forEach(function (c) {
        var copy = c.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.setAttribute('inert', '');
        track.appendChild(copy);
      });
      m.classList.add('run');
    });
  }

  /* arrows */
  all('[data-car]').forEach(function (car) {
    var track = car.querySelector('.x-car__track');
    function step(d) {
      var card = track.firstElementChild;
      var w = card.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
      var end = track.scrollWidth - track.clientWidth - 4;
      if (d > 0 && track.scrollLeft >= end) track.scrollTo({ left: 0, behavior: 'smooth' });
      else track.scrollBy({ left: d * w, behavior: 'smooth' });
    }
    car.querySelector('[data-prev]').addEventListener('click', function () { step(-1); });
    car.querySelector('[data-next]').addEventListener('click', function () { step(1); });
  });

  readers();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(readers);
  addEventListener('resize', readers);
})();
