/*!
 * Vunilow SMP — site interactions.
 * Vanilla JS, no dependencies, one namespaced global (window.Vunilow).
 * Covers: copy-to-clipboard + toast, live server status, rules tabs,
 * mobile nav, sticky header, scroll progress, scrollspy, reveal,
 * FAQ accordion, footer year, hash handling.
 */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var SERVER = 'vunilowsmp.net';
  var API = 'https://api.mcsrvstat.us/3/' + SERVER;
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function $(selector, scope) { return (scope || doc).querySelector(selector); }
  function $$(selector, scope) {
    return Array.prototype.slice.call((scope || doc).querySelectorAll(selector));
  }
  function reduced() { return !!(motionQuery && motionQuery.matches); }
  function setText(el, value) { if (el && value != null) el.textContent = String(value); }

  /* ------------------------------------------------------------------ toast */
  var toastEl = $('[data-toast]');
  var toastTimer = 0;

  function announce(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2400);
  }

  /* ----------------------------------------------------------- copy helpers */
  function legacyCopy(text) {
    var area = doc.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.setAttribute('aria-hidden', 'true');
    area.style.cssText = 'position:fixed;top:0;left:-9999px;width:1px;height:1px;opacity:0;';
    doc.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = doc.execCommand('copy'); } catch (err) { ok = false; }
    doc.body.removeChild(area);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      try { window.focus(); } catch (err) { /* best effort */ }
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }, function () {
        return legacyCopy(text);
      });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function labelFor(btn) {
    var spans = $$('span', btn);
    for (var i = 0; i < spans.length; i++) {
      var span = spans[i];
      if (span.classList.contains('sr-only')) continue;
      if (span.classList.contains('ip-value')) continue;
      if (span.classList.contains('ip-copy')) continue;
      return span;
    }
    return null;
  }

  function copyFrom(btn) {
    var text = btn.getAttribute('data-copy') || SERVER;
    var label = btn.getAttribute('data-copy-label') || text;
    copyText(text).then(function (ok) {
      if (!ok) {
        announce('Copy failed — the address is ' + text);
        return;
      }
      announce(text + ' copied');
      btn.classList.add('is-copied');
      var use = btn.querySelector('use');
      var previousIcon = use ? use.getAttribute('href') : null;
      if (use) use.setAttribute('href', '#i-check');
      var target = labelFor(btn);
      var previousText = target ? target.textContent : null;
      if (target) {
        // "Copy …" buttons become "Copied"; address labels become "<label> copied".
        target.textContent = label.indexOf('Copy') === 0 ? 'Copied' : label + ' copied';
      }
      window.clearTimeout(btn._copyTimer);
      btn._copyTimer = window.setTimeout(function () {
        btn.classList.remove('is-copied');
        if (use && previousIcon) use.setAttribute('href', previousIcon);
        if (target && previousText != null) target.textContent = previousText;
      }, 1600);
    });
  }

  doc.addEventListener('click', function (event) {
    var node = event.target;
    if (!node || !node.closest) return;
    var jump = node.closest('[data-jump]');
    if (jump && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
      // 404.html links to index.html sections without literal "#" hrefs so verify.mjs resolves local paths.
      event.preventDefault();
      window.location.href = jump.getAttribute('data-jump');
      return;
    }
    var btn = node.closest('[data-copy]');
    if (!btn) return;
    event.preventDefault();
    copyFrom(btn);
  });

  /* --------------------------------------------------------- live status --- */
  var card = $('[data-server-card]');
  var livePill = $('[data-live-pill]');
  var liveState = $('[data-live-state]');
  var livePlayers = $('[data-live-players]');
  var liveMax = $('[data-live-max]');
  var liveNote = $('[data-live-note]');
  var liveVersion = $('[data-live-version]');
  var liveInline = $('[data-live-players-inline]');
  var statusPill = $('[data-status-pill]');
  var statusText = $('[data-status-text]');
  var refreshBtn = $('[data-refresh]');
  var statusBusy = false;

  function applyState(state) {
    if (card) card.setAttribute('data-state', state);
    if (livePill) livePill.setAttribute('data-state', state);
    if (statusPill) statusPill.setAttribute('data-state', state);
  }

  function renderOnline(info) {
    var players = info && info.players;
    var online = players && typeof players.online === 'number' ? players.online : 0;
    var max = players && typeof players.max === 'number' ? players.max : 0;
    applyState('online');
    setText(liveState, 'Online');
    setText(livePlayers, online);
    setText(liveMax, max || '—');
    setText(liveNote, online === 1 ? '1 player online right now.' : online + ' players online right now.');
    setText(liveInline, online === 1 ? '1 player online' : online + ' players online');
    setText(statusText, online ? online + ' online' : 'Online');
    if (info && typeof info.version === 'string' && info.version && info.version.length < 48) {
      setText(liveVersion, info.version);
    }
  }

  function renderOffline() {
    applyState('offline');
    setText(liveState, 'Offline');
    setText(livePlayers, '0');
    setText(liveMax, '—');
    setText(liveNote, 'The server is offline right now — probably a restart. Try again in a minute.');
    setText(liveInline, 'Server offline');
    setText(statusText, 'Offline');
  }

  function renderError(note) {
    applyState('error');
    setText(liveState, 'Unavailable');
    setText(livePlayers, '—');
    setText(liveMax, '—');
    setText(liveNote, note || 'Live status is unavailable right now. Use refresh to try again.');
    setText(liveInline, 'Live status unavailable');
    setText(statusText, 'Status unavailable');
  }

  function loadStatus() {
    if (statusBusy) return;
    statusBusy = true;
    var started = Date.now();
    if (refreshBtn) {
      refreshBtn.classList.add('is-loading');
      refreshBtn.setAttribute('aria-busy', 'true');
    }
    function finish(paint) {
      var wait = Math.max(0, 600 - (Date.now() - started));
      window.setTimeout(function () {
        paint();
        statusBusy = false;
        if (refreshBtn) {
          refreshBtn.classList.remove('is-loading');
          refreshBtn.removeAttribute('aria-busy');
        }
      }, wait);
    }
    if (navigator.onLine === false) {
      finish(function () { renderError('You appear to be offline. Reconnect, then refresh.'); });
      return;
    }
    if (typeof window.fetch !== 'function') {
      finish(function () { renderError('This browser cannot load live status.'); });
      return;
    }
    var controller = typeof window.AbortController === 'function' ? new window.AbortController() : null;
    var timer = controller ? window.setTimeout(function () { controller.abort(); }, 9000) : 0;
    window.fetch(API + '?_=' + Date.now(), {
      cache: 'no-store',
      signal: controller ? controller.signal : undefined,
      headers: { Accept: 'application/json' }
    }).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then(function (data) {
      window.clearTimeout(timer);
      if (data && data.online === true) {
        finish(function () { renderOnline(data); });
      } else if (data && data.online === false) {
        finish(renderOffline);
      } else {
        finish(function () { renderError(); });
      }
    }).catch(function () {
      window.clearTimeout(timer);
      finish(function () { renderError(); });
    });
  }

  if (refreshBtn) refreshBtn.addEventListener('click', loadStatus);
  window.addEventListener('online', loadStatus);

  /* --------------------------------------------------------------- tabs --- */
  var tabList = $('[role="tablist"]');
  var tabs = tabList ? $$('[role="tab"]', tabList) : [];

  function selectTab(tab, focus) {
    tabs.forEach(function (item) {
      var selected = item === tab;
      item.setAttribute('aria-selected', selected ? 'true' : 'false');
      item.setAttribute('tabindex', selected ? '0' : '-1');
      item.classList.toggle('is-active', selected);
      var panel = doc.getElementById(item.getAttribute('aria-controls'));
      if (panel) panel.hidden = !selected;
    });
    if (focus) tab.focus();
  }

  if (tabs.length) {
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () { selectTab(tab, false); });
    });
    tabList.addEventListener('keydown', function (event) {
      var index = tabs.indexOf(doc.activeElement);
      if (index < 0) {
        index = tabs.indexOf(tabList.querySelector('[aria-selected="true"]'));
      }
      var next = -1;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      if (next > -1) {
        event.preventDefault();
        selectTab(tabs[next], true);
      }
    });
    selectTab(tabs[0], false);
  }

  /* ---------------------------------------------------------- mobile nav --- */
  var header = $('.site-header');
  var navToggle = $('[data-nav-toggle]');
  var nav = doc.getElementById('primary-nav');
  var scrim = header ? header.querySelector('.nav-scrim') : null;

  if (header && !scrim) {
    scrim = doc.createElement('div');
    scrim.className = 'nav-scrim';
    scrim.setAttribute('aria-hidden', 'true');
    header.appendChild(scrim);
  }

  function navIsOpen() { return !!(header && header.classList.contains('is-nav-open')); }

  function openNav() {
    if (!header || !navToggle || navIsOpen()) return;
    header.classList.add('is-nav-open');
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Close menu');
    if (scrim) scrim.classList.add('is-visible');
    var first = nav ? nav.querySelector('a, button') : null;
    if (first) window.setTimeout(function () { first.focus(); }, 60);
  }

  function closeNav(restoreFocus) {
    if (!header || !navIsOpen()) return;
    header.classList.remove('is-nav-open');
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Open menu');
    }
    if (scrim) scrim.classList.remove('is-visible');
    if (restoreFocus && navToggle) navToggle.focus();
  }

  if (navToggle) {
    navToggle.addEventListener('click', function () {
      if (navIsOpen()) closeNav(true);
      else openNav();
    });
  }
  if (scrim) scrim.addEventListener('click', function () { closeNav(true); });
  if (nav) {
    nav.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('a') : null;
      if (link) closeNav(false);
    });
  }
  doc.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && navIsOpen()) closeNav(true);
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 760) closeNav(false);
  });

  /* --------------------------------------- scroll: header, progress, spy --- */
  var progressBar = $('[data-scroll-progress]');
  var navLinks = $$('.nav-link');
  var sections = [];
  navLinks.forEach(function (link) {
    var href = link.getAttribute('href');
    if (!href || href.charAt(0) !== '#') return;
    var section = doc.getElementById(href.slice(1));
    if (section) sections.push(section);
  });

  var ticking = false;

  function updateScroll() {
    ticking = false;
    var y = window.pageYOffset || root.scrollTop || 0;
    if (header) header.classList.toggle('is-scrolled', y > 8);
    if (progressBar) {
      var max = root.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.transform = 'scaleX(' + ratio + ')';
    }
    var active = null;
    var atBottom = y + window.innerHeight >= root.scrollHeight - 4;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top - 120 <= 0) active = sections[i].id;
    }
    if (atBottom && sections.length) active = sections[sections.length - 1].id;
    navLinks.forEach(function (link) {
      var match = !!active && link.getAttribute('href') === '#' + active;
      link.classList.toggle('is-active', match);
      if (match) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateScroll);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('hashchange', function () {
    closeNav(false);
    onScroll();
  });

  /* ------------------------------------------------------------- reveal --- */
  var revealItems = $$('.reveal');

  function revealAll(instant) {
    revealItems.forEach(function (el) {
      if (instant) el.style.transitionDelay = '0ms';
      el.classList.add('is-visible');
    });
  }

  if (revealItems.length) {
    if (reduced() || typeof window.IntersectionObserver !== 'function') {
      revealAll(true);
    } else {
      var observer = new window.IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px 120px 0px', threshold: 0 });
      revealItems.forEach(function (el) { observer.observe(el); });
      // Guarantee content is never left invisible (QA, print, odd viewports).
      window.setTimeout(function () { revealAll(true); }, 60);
      window.addEventListener('load', function () { revealAll(true); });
    }
  }

  /* --------------------------------------------------------------- FAQ ---- */
  var faqItems = $$('.faq-list details');
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });

  /* -------------------------------------------------------------- year ---- */
  var year = String(new Date().getFullYear());
  $$('[data-year]').forEach(function (el) { el.textContent = year; });

  /* -------------------------------------------------------------- boot ---- */
  loadStatus();
  onScroll();
  root.classList.add('is-ready');

  window.Vunilow = {
    version: '1.0.0',
    refreshStatus: loadStatus,
    closeMenu: function () { closeNav(false); }
  };
})();
