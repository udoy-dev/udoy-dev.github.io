/* Udoy Das portfolio: theme, menu, skill search + filter, linked toolchain,
   scroll effects, stats counters. Plain JS, no dependencies.
   The page stays fully readable if this file fails to load. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- Theme ---------- */
  var themeBtn = $('#theme-toggle');
  var themeMeta = $('meta[name="theme-color"]');

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (themeMeta) themeMeta.setAttribute('content', theme === 'light' ? '#f6f8fc' : '#0b1220');
    if (themeBtn) themeBtn.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
  }
  applyTheme(root.getAttribute('data-theme') || 'light');

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next);
      try { localStorage.setItem('theme', next); } catch (e) { /* storage unavailable */ }
    });
  }

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('#menu-toggle');
  var nav = $('#site-nav');

  function setMenu(open) {
    if (!menuBtn || !nav) return;
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.matchMedia('(min-width: 860px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* ---------- Skill filter + search (combined) ---------- */
  var chips = $$('.chip[data-filter]');
  var cards = $$('.skill-card');
  var searchInput = $('#skill-search');
  var emptyNote = $('#empty-note');
  var statusEl = $('#skill-status');
  var activeFilter = 'all';

  function norm(t) { return (t || '').toLowerCase().replace(/\s+/g, ' ').trim(); }

  function applyFilters() {
    var q = norm(searchInput ? searchInput.value : '');
    var shownCards = 0, shownSkills = 0;

    cards.forEach(function (card) {
      var catOk = activeFilter === 'all' || card.getAttribute('data-cat') === activeFilter;
      var title = norm($('h3', card).textContent);
      var titleHit = q !== '' && title.indexOf(q) !== -1;
      var visibleItems = 0;

      $$('.skill-list li', card).forEach(function (li) {
        var hit = q === '' || titleHit || norm(li.textContent).indexOf(q) !== -1;
        li.hidden = !hit;
        if (hit) visibleItems++;
      });

      var show = catOk && visibleItems > 0;
      card.hidden = !show;
      if (show) { card.classList.add('is-visible'); shownCards++; shownSkills += visibleItems; }
    });

    if (emptyNote) emptyNote.hidden = shownCards !== 0;
    if (statusEl) {
      statusEl.textContent = shownCards === 0
        ? 'No skills found.'
        : shownSkills + ' skills in ' + shownCards + (shownCards === 1 ? ' category.' : ' categories.');
    }
  }

  function setFilter(f) {
    activeFilter = f;
    chips.forEach(function (c) {
      var on = c.getAttribute('data-filter') === f;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', String(on));
    });
    applyFilters();
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () { setFilter(chip.getAttribute('data-filter')); });
  });
  if (searchInput) {
    searchInput.addEventListener('input', applyFilters);
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && searchInput.value) { searchInput.value = ''; applyFilters(); }
    });
  }

  /* ---------- Toolchain tags jump to the skill description ---------- */
  $$('.stack-cloud a[href^="#sk-"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var target = document.getElementById(link.getAttribute('href').slice(1));
      if (!target) return;
      e.preventDefault();

      // Make sure the target isn't hidden by an active filter/search.
      if (searchInput) searchInput.value = '';
      setFilter('all');

      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      target.classList.remove('flash');
      void target.offsetWidth; // restart the animation
      if (!reduceMotion) target.classList.add('flash');
      try { history.replaceState(null, '', '#' + target.id); } catch (err) { /* ignore */ }
    });
  });

  /* ---------- Scroll reveal ---------- */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Active nav link ---------- */
  var links = $$('.nav-links a[href^="#"]');
  var targets = links.map(function (a) { return $(a.getAttribute('href')); });
  if ('IntersectionObserver' in window && links.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var idx = targets.indexOf(entry.target);
        links.forEach(function (l, i) { l.classList.toggle('is-current', i === idx); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    targets.forEach(function (t) { if (t) spy.observe(t); });
  }

  /* ---------- Scroll progress + back-to-top ---------- */
  var bar = $('#progress');
  var toTop = $('#to-top');
  var ticking = false;

  function onScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var y = window.scrollY || doc.scrollTop;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
    if (toTop) {
      var show = y > 700;
      if (show) toTop.hidden = false;
      toTop.classList.toggle('is-shown', show);
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- Hero: rotating "skilled in" phrase ---------- */
  var typed = $('#typed');
  var phrases = ['mobile apps', 'REST APIs', 'relational databases', 'automation workflows', 'web scripts'];
  if (typed && !reduceMotion) {
    var pi = 0, ci = phrases[0].length, deleting = false;
    (function tick() {
      var word = phrases[pi];
      if (!deleting) {
        ci++;
        typed.textContent = word.slice(0, ci);
        if (ci === word.length) { deleting = true; return setTimeout(tick, 1600); }
        return setTimeout(tick, 70);
      }
      ci--;
      typed.textContent = word.slice(0, ci);
      if (ci === 0) { deleting = false; pi = (pi + 1) % phrases.length; return setTimeout(tick, 350); }
      setTimeout(tick, 35);
    })();
  }

  /* ---------- Stats: derived from the page itself, counted up once ---------- */
  var counts = {
    areas: cards.length,
    tech: $$('.stack-cloud li').length
  };
  $$('[data-count]').forEach(function (el) {
    var end = counts[el.getAttribute('data-count')];
    if (typeof end !== 'number' || end <= 0) return;
    if (reduceMotion || !('IntersectionObserver' in window)) { el.textContent = String(end); return; }

    var started = false;
    new IntersectionObserver(function (entries, obs) {
      if (started || !entries[0].isIntersecting) return;
      started = true; obs.disconnect();
      var t0 = performance.now(), dur = 900;
      (function step(now) {
        var p = Math.min((now - t0) / dur, 1);
        el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    }, { threshold: 0.6 }).observe(el);
  });

  /* ---------- Footer year ---------- */
  var year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
})();