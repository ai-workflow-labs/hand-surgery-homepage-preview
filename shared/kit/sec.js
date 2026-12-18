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

  /* cards that lean toward the pointer (mouse only) */
  if (!calm && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    all('[data-tilt]').forEach(function (el) {
      var face = el.querySelector('.x-pro__tilt, .x-cost__card, .x-call__win') || el, wait = false, at;
      var most = el.tagName === 'LI' ? 9 : 6;
      el.addEventListener('pointermove', function (e) {
        at = e;
        if (wait) return;
        wait = true;
        requestAnimationFrame(function () {
          wait = false;
          if (!at) return;
          var r = el.getBoundingClientRect(), x = (at.clientX - r.left) / r.width, y = (at.clientY - r.top) / r.height;
          face.style.setProperty('--ry', ((x - .5) * 2 * most).toFixed(2) + 'deg');
          face.style.setProperty('--rx', ((.5 - y) * 2 * most).toFixed(2) + 'deg');
          el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
          el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        });
      });
      el.addEventListener('pointerleave', function () {
        at = null;
        face.style.removeProperty('--rx');
        face.style.removeProperty('--ry');
      });
    });
  }

  /* the price figures roll into place */
  all('[data-roll]').forEach(function (box) {
    if (calm || !('IntersectionObserver' in window)) return;
    var text = box.textContent, strips = [], n = 0;
    box.textContent = '';
    text.split('').forEach(function (c) {
      if (!/\d/.test(c)) { box.appendChild(document.createTextNode(c)); return; }
      var cell = document.createElement('i'), strip = document.createElement('i');
      cell.className = 'x-num';
      strip.textContent = '0\n1\n2\n3\n4\n5\n6\n7\n8\n9';
      strip.style.setProperty('--j', n++);
      cell.appendChild(strip);
      box.appendChild(cell);
      strips.push([strip, Number(c)]);
    });
    new IntersectionObserver(function (es, io) {
      if (!es[0].isIntersecting) return;
      strips.forEach(function (s) { s[0].style.translate = '0 ' + (-s[1] * 1.15) + 'em'; });
      io.disconnect();
    }, { threshold: .6 }).observe(box);
  });

  /* price: the slip follows the chosen procedure, and hands it to the enquiry form */
  all('[data-est]').forEach(function (box) {
    var name = box.querySelector('.x-est__name'), slip = box.querySelector('.x-est__slip');
    function replay(el, c) { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }
    function pick() { return box.querySelector('input[name="estimate"]:checked'); }
    box.addEventListener('change', function (e) {
      if (e.target.name !== 'estimate') return;
      name.textContent = e.target.value;
      replay(name, 'flip');
      replay(slip, 'ticking');
    });
    box.querySelector('.x-est__go').addEventListener('click', function () {
      var chosen = pick(), msg = document.getElementById('f-msg2');
      all('.x-ask input[name="cond"]').forEach(function (r) {
        if (!chosen || r.value !== chosen.value) return;
        r.checked = true;
        r.dispatchEvent(new Event('change', { bubbles: true }));
      });
      if (msg && !msg.value) {
        msg.value = 'I would like an individualized estimate.';
        msg.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    if (pick()) name.textContent = pick().value;
    if (!('IntersectionObserver' in window)) { slip.classList.add('ticking'); return; }
    new IntersectionObserver(function (es, io) {
      if (!es[0].isIntersecting) return;
      slip.classList.add('ticking');
      io.disconnect();
    }, { threshold: .5 }).observe(slip);
  });

  /* a soft light follows the pointer across a card */
  all('[data-spot]').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* visit: the two cards arrive; today and open or closed follow Montreal time */
  all('[data-appt]').forEach(function (box) {
    var map = box.querySelector('.x-appt__map'), use = box.querySelector('.x-appt__use'), copy = box.querySelector('.x-appt__copy');
    /* the map only takes the mouse wheel once it has been clicked */
    use.hidden = false;
    use.addEventListener('click', function () { use.hidden = true; map.classList.add('used'); });
    map.addEventListener('mouseleave', function () { use.hidden = false; map.classList.remove('used'); });
    if (navigator.clipboard) {
      copy.hidden = false;
      copy.addEventListener('click', function () {
        navigator.clipboard.writeText(copy.getAttribute('data-copy')).then(function () {
          copy.textContent = 'Copied';
          setTimeout(function () { copy.textContent = 'Copy'; }, 1800);
        });
      });
    }
    var days = box.querySelector('.x-appt__days'), mark = box.querySelector('.x-appt__mark'), rows = all('li[data-day]', days), today = null;
    function point(li) {
      if (!li) { mark.classList.remove('on'); return; }
      mark.style.height = li.offsetHeight + 'px';
      mark.style.translate = '0 ' + li.offsetTop + 'px';
      mark.classList.add('on');
    }
    rows.forEach(function (li) { li.addEventListener('mouseenter', function () { point(li); }); });
    days.addEventListener('mouseleave', function () { point(today); });
    window.addEventListener('resize', function () { point(today); });
    if (window.Intl) {
      var now = {};
      new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', weekday: 'long', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
        .formatToParts(new Date()).forEach(function (p) { now[p.type] = p.value; });
      rows.forEach(function (li) { if (li.getAttribute('data-day').indexOf(now.weekday) >= 0) today = li; });
      if (today) {
        today.classList.add('today');
        var hour = Number(now.hour) + Number(now.minute) / 60, state = box.querySelector('.x-appt__now'),
          open = today.hasAttribute('data-from') && hour >= Number(today.getAttribute('data-from')) && hour < Number(today.getAttribute('data-to'));
        state.textContent = open ? 'Open now' : 'Closed now';
        state.classList.toggle('off', !open);
        state.hidden = false;
      }
    }
    if (!('IntersectionObserver' in window)) { box.classList.add('in'); point(today); return; }
    new IntersectionObserver(function (es, io) {
      if (!es[0].isIntersecting) return;
      box.classList.add('in');
      point(today);
      io.disconnect();
    }, { threshold: .15 }).observe(box.querySelector('.x-appt__grid'));
  });

  /* enquiry: every field on one card */
  all('[data-ask]').forEach(function (form) {
    var fields = all('.x-ask__f', form), what = form.querySelector('.x-ask__what'), send = form.querySelector('.x-ask__send');
    function control(f) { return f.querySelector('input,textarea'); }
    function good(i) { return !!i.value.trim() && i.checkValidity(); }
    function mark(box, i, bad) { box.classList.toggle('bad', bad); i.setAttribute('aria-invalid', bad); }
    form.addEventListener('input', function (e) {
      var f = e.target.closest('.x-ask__f');
      if (!f) return;
      f.classList.toggle('ok', f.classList.contains('ok') && good(e.target));
      if (f.classList.contains('bad') && good(e.target)) mark(f, e.target, false);
    });
    form.addEventListener('change', function (e) {
      if (e.target.type === 'radio') { what.classList.remove('bad'); return; }
      var f = e.target.closest('.x-ask__f');
      if (f) f.classList.toggle('ok', good(e.target));
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      fields.forEach(function (f) {
        var i = control(f);
        if (!i.required) return;
        var bad = !good(i);
        mark(f, i, bad);
        if (bad && !first) first = i;
      });
      var none = !form.querySelector('input[name="cond"]:checked');
      what.classList.toggle('bad', none);
      if (none && !first) first = what.querySelector('input');
      if (first) { first.focus(); return; }
      send.classList.add('busy');
      setTimeout(function () {
        send.classList.remove('busy');
        form.classList.add('sent');
        form.querySelector('.done').focus({ preventScroll: true });
      }, calm ? 0 : 900);
    });
    if (!('IntersectionObserver' in window)) { form.classList.add('in'); return; }
    new IntersectionObserver(function (es, io) {
      if (!es[0].isIntersecting) return;
      form.classList.add('in');
      io.disconnect();
    }, { threshold: .15 }).observe(form);
  });

  /* the contact tiles lean toward the pointer */
  if (!calm && matchMedia('(hover: hover)').matches) {
    all('.x-reach>div').forEach(function (tile) {
      tile.addEventListener('pointermove', function (e) {
        var r = tile.getBoundingClientRect();
        tile.style.translate = ((e.clientX - r.left - r.width / 2) * .06).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * .12).toFixed(1) + 'px';
      });
      tile.addEventListener('pointerleave', function () { tile.style.translate = ''; });
    });
  }

  /* reviews: a stack of cards; the front one is thrown off and the next one writes itself in */
  all('[data-deck]').forEach(function (deck) {
    var stage = deck.querySelector('.x-deck__stage'), cards = all('.x-deck__card', stage),
      pause = deck.querySelector('[data-pause]'), dots = all('[data-go]', deck),
      n = cards.length, at = 0, timer = 0, held = false, over = false, seen = false, down = null, dx = 0;
    deck.classList.add('is-stack');
    cards.forEach(function (c) {
      c.addEventListener('animationend', function (e) {
        if (e.target !== c) return;
        c.classList.remove('is-thrown', 'is-returning');
        c.style.removeProperty('--dx'); c.style.removeProperty('--r');
      });
      if (calm) return;
      var q = c.querySelector('blockquote'), words = q.textContent.split(/([ \t\n]+)/), step = Math.min(14, 700 / words.length), i = 0;
      q.textContent = '';
      words.forEach(function (w, k) {
        if (k % 2) { q.appendChild(document.createTextNode(w)); return; }
        var span = document.createElement('span');
        span.textContent = w;
        span.style.animationDelay = Math.round(140 + i++ * step) + 'ms';
        q.appendChild(span);
      });
    });
    function paint() {
      cards.forEach(function (c, k) {
        var p = (k - at + n) % n;
        c.setAttribute('data-pos', p > 2 ? 'out' : p);
        c.setAttribute('aria-hidden', p !== 0);
      });
      dots.forEach(function (d, k) { d.setAttribute('aria-current', k === at); });
    }
    function stop() { dots.forEach(function (d) { d.firstChild.style.animation = 'none'; }); }
    function arm() {
      clearTimeout(timer);
      stop();
      if (calm || held || over || !seen || document.hidden) return;
      var ms = Math.min(7000, 2200 + cards[at].textContent.length * 8);
      var bar = dots[at].firstChild;
      void bar.offsetWidth;
      bar.style.animation = 'x-fillx ' + ms + 'ms linear forwards';
      timer = setTimeout(function () { next(-1); }, ms);
    }
    function move(card, name, side) {
      if (calm) { card.style.removeProperty('--dx'); card.style.removeProperty('--r'); return; }
      cards.forEach(function (c) { c.classList.remove('is-thrown', 'is-returning'); });
      void card.offsetWidth;
      card.style.setProperty('--fly', side);
      card.classList.add(name);
    }
    function next(side) { var old = cards[at]; at = (at + 1) % n; paint(); move(old, 'is-thrown', side); arm(); }
    function prev() { at = (at - 1 + n) % n; paint(); move(cards[at], 'is-returning', -1); arm(); }
    /* the stack is as tall as its longest review, so none is ever cut */
    function fit() {
      var tallest = 0;
      cards.forEach(function (c) { c.style.height = 'auto'; tallest = Math.max(tallest, c.offsetHeight); c.style.height = ''; });
      stage.style.height = Math.max(400, tallest) + 'px';
    }
    paint();
    fit();
    dots.forEach(function (d, k) {
      d.addEventListener('click', function () {
        if (k === at) return;
        var old = cards[at]; at = k; paint(); move(old, 'is-thrown', -1); arm();
      });
    });
    window.addEventListener('resize', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    deck.querySelector('[data-prev]').addEventListener('click', prev);
    deck.querySelector('[data-next]').addEventListener('click', function () { next(-1); });
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); next(-1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    });
    /* drag the front card away */
    stage.addEventListener('pointerdown', function (e) {
      if (e.button || !cards[at].contains(e.target)) return;
      down = e.clientX; dx = 0;
      clearTimeout(timer);
      stop();
    });
    window.addEventListener('pointermove', function (e) {
      if (down === null) return;
      dx = e.clientX - down;
      if (calm) return;
      cards[at].classList.add('is-dragging');
      cards[at].style.setProperty('--dx', dx + 'px');
      cards[at].style.setProperty('--r', (dx / 40).toFixed(2) + 'deg');
    });
    function drop(cancelled) {
      if (down === null) return;
      down = null;
      var c = cards[at];
      c.classList.remove('is-dragging');
      if (!cancelled && Math.abs(dx) > 70) { next(dx < 0 ? -1 : 1); return; }
      c.style.removeProperty('--dx'); c.style.removeProperty('--r');
      arm();
    }
    window.addEventListener('pointerup', function () { drop(false); });
    window.addEventListener('pointercancel', function () { drop(true); });
    pause.addEventListener('click', function () {
      held = !held;
      pause.setAttribute('aria-pressed', held);
      pause.setAttribute('aria-label', held ? 'Play the reviews' : 'Pause the reviews');
      arm();
    });
    if (calm) pause.hidden = true;
    function level() { stage.style.removeProperty('--tx'); stage.style.removeProperty('--ty'); }
    stage.addEventListener('pointerenter', function () { over = true; arm(); });
    stage.addEventListener('pointerleave', function () { over = false; level(); arm(); });
    stage.addEventListener('focus', function () { over = true; arm(); });
    stage.addEventListener('blur', function () { over = false; arm(); });
    if (!calm && matchMedia('(hover: hover)').matches) {
      stage.addEventListener('pointermove', function (e) {
        var b = stage.getBoundingClientRect();
        stage.style.setProperty('--tx', ((.5 - (e.clientY - b.top) / b.height) * 4).toFixed(2) + 'deg');
        stage.style.setProperty('--ty', (((e.clientX - b.left) / b.width - .5) * 6).toFixed(2) + 'deg');
        stage.style.setProperty('--mx', (e.clientX - b.left) + 'px');
        stage.style.setProperty('--my', (e.clientY - b.top) + 'px');
      });
    }
    document.addEventListener('visibilitychange', arm);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        seen = es[0].isIntersecting;
        if (seen) deck.classList.add('in');
        arm();
      }, { threshold: .35 }).observe(stage);
    } else { seen = true; deck.classList.add('in'); arm(); }
  });

  all('.x-top').forEach(function (b) {
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); });
  });

  /* the footer curve only moves while it can be seen */
  var foot = document.querySelector('.x-foot');
  if (foot && !calm && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { foot.classList.toggle('live', es[0].isIntersecting); }).observe(foot);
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
