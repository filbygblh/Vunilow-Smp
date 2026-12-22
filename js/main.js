/*!
 * Vunilow SMP - site behaviour (v2).
 * Vanilla JS, no dependencies, one namespaced global (window.Vunilow).
 * Copy buttons, edition switch, live status, rules tabs, mobile nav,
 * header state, scrollspy, reveal, FAQ, footer year.
 */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var SERVER = 'vunilowsmp.net';
  var BEDROCK = SERVER + ':25565';
  var API = 'https://api.mcsrvstat.us/3/' + SERVER;
  var motion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function $(selector, scope) { return (scope || doc).querySelector(selector); }
  function $$(selector, scope) {
    return Array.prototype.slice.call((scope || doc).querySelectorAll(selector));
  }
  function reduced() { return !!(motion && motion.matches); }
  function setText(el, value) { if (el) el.textContent = String(value); }
  function on(el, type, fn) { if (el) el.addEventListener(type, fn); }
  function scrollY() { return window.pageYOffset || root.scrollTop || 0; }

  /* --------------------------------------------------------------- toast ---- */
  var toast = $('[data-toast]');
  var toastTimer = 0;

  function announce(message) {
    if (!toast) return;
    setText(toast, message);
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2400);
  }

  /* ----------------------------------------------------------- clipboard ---- */
  function legacyCopy(value) {
    var area = doc.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.setAttribute('aria-hidden', 'true');
    area.style.cssText = 'position:fixed;top:0;left:-9999px;width:1px;height:1px;opacity:0;';
    doc.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, value.length);
    var ok = false;
    try { ok = doc.execCommand('copy'); } catch (err) { ok = false; }
    doc.body.removeChild(area);
    return ok;
  }

  function copyText(value) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(value).then(function () {
        return true;
      }, function () {
        return legacyCopy(value);
      });
    }
    return Promise.resolve(legacyCopy(value));
  }

  function flashCopied(btn) {
    var label = $('.copy-btn-text', btn);
    var previous = label ? label.textContent : null;
    var use = $('use', btn);
    var icon = use ? use.getAttribute('href') : null;
    btn.classList.add('is-copied');
    if (label) setText(label, 'Copied');
    if (use) use.setAttribute('href', '#i-check');
    window.clearTimeout(btn._copyTimer);
    btn._copyTimer = window.setTimeout(function () {
      btn.classList.remove('is-copied');
      if (label && previous != null) setText(label, previous);
      if (use && icon) use.setAttribute('href', icon);
    }, 2000);
  }

  doc.addEventListener('click', function (event) {
    var target = event.target;
    var btn = target && target.closest ? target.closest('[data-copy]') : null;
    if (!btn) return;
    var value = btn.getAttribute('data-copy') || SERVER;
    copyText(value).then(function (ok) {
      if (!ok) {
        announce('Copy failed. The address is ' + value);
        return;
      }
      announce(value + ' copied');
      flashCopied(btn);
    });
  });

  /* ------------------------------------------------------------- editions ---- */
  var EDITIONS = {
    java: {
      address: SERVER,
      note: 'Paste it into Multiplayer, then Add Server. Port 25565 is the default.'
    },
    bedrock: {
      address: BEDROCK,
      note: 'Bedrock needs the port: enter vunilowsmp.net:25565 as a server, or vunilowsmp.net with port 25565.'
    }
  };
  var editionButtons = $$('[data-edition]');

  function selectEdition(name) {
    var edition = EDITIONS[name];
    if (!edition) return;
    editionButtons.forEach(function (btn) {
      var active = btn.getAttribute('data-edition') === name;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    $$('[data-address]').forEach(function (el) { setText(el, edition.address); });
    $$('.address-plate [data-copy]').forEach(function (el) {
      el.setAttribute('data-copy', edition.address);
    });
    $$('[data-address-note]').forEach(function (el) { setText(el, edition.note); });
  }

  editionButtons.forEach(function (btn) {
    on(btn, 'click', function () { selectEdition(btn.getAttribute('data-edition')); });
  });

  /* --------------------------------------------------------------- status ---- */
  var statusCard = $('[data-status]');
  var statusPill = $('[data-status-pill]');
  var statusPillText = $('[data-status-pill-text]');
  var statusPlayers = $('[data-status-players]');
  var statusMax = $('.server-players-max');
  var statusVersion = $('[data-status-version]');
  var statusState = $('[data-status-state]');
  var statusPing = $('[data-status-ping]');
  var statusBusy = false;

  function setState(state) {
    if (statusCard) statusCard.setAttribute('data-state', state);
    if (statusPill) statusPill.setAttribute('data-state', state);
  }

  // Signal bars show measured latency only. Without a number they stay off.
  function paintBars(ping) {
    if (!statusPing) return;
    var bars = $$('i', statusPing);
    var lit = 0;
    if (typeof ping === 'number' && isFinite(ping) && ping >= 0) {
      lit = ping <= 60 ? 5 : ping <= 110 ? 4 : ping <= 180 ? 3 : ping <= 300 ? 2 : 1;
    }
    bars.forEach(function (bar, index) { bar.classList.toggle('on', index < lit); });
    if (lit) statusPing.setAttribute('title', ping + ' ms');
    else statusPing.removeAttribute('title');
  }

  function renderOnline(data) {
    setState('online');
    var players = data.players || {};
    var online = typeof players.online === 'number' ? players.online : null;
    var max = typeof players.max === 'number' ? players.max : null;
    setText(statusPlayers, online == null ? '—' : online);
    setText(statusMax, max == null ? '—' : max);
    setText(statusVersion, typeof data.version === 'string' && data.version.length < 40 ? data.version : '—');
    setText(statusState, 'Online');
    setText(statusPillText, online ? online + ' online' : 'Online');
    paintBars(typeof data.ping === 'number' ? data.ping : null);
  }

  function renderOffline() {
    setState('offline');
    setText(statusPlayers, '—');
    setText(statusMax, '—');
    setText(statusVersion, '—');
    setText(statusState, 'Offline');
    setText(statusPillText, 'Offline');
    paintBars(null);
  }

  function renderError() {
    setState('error');
    setText(statusPlayers, '—');
    setText(statusMax, '—');
    setText(statusVersion, '—');
    setText(statusState, 'Status unavailable');
    setText(statusPillText, 'Status unavailable');
    paintBars(null);
  }

  function loadStatus() {
    if (statusBusy) return;
    statusBusy = true;
    setState('loading');
    setText(statusState, 'Checking the server list');
    setText(statusPillText, 'Checking');

    var controller = typeof window.AbortController === 'function' ? new window.AbortController() : null;
    var timer = controller ? window.setTimeout(function () { controller.abort(); }, 2500) : 0;
    function done() {
      statusBusy = false;
      if (timer) window.clearTimeout(timer);
    }

    if (navigator.onLine === false || typeof window.fetch !== 'function') {
      done();
      renderError();
      return;
    }

    window.fetch(API + '?t=' + Date.now(), {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: controller ? controller.signal : undefined
    }).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then(function (data) {
      done();
      if (data && data.online === true) renderOnline(data);
      else if (data && data.online === false) renderOffline();
      else renderError();
    }).catch(function () {
      done();
      renderError();
    });
  }

  /* ------------------------------------------------------------------ nav ---- */
  var header = $('.site-header');
  var nav = $('#primary-nav');
  var navToggle = $('[data-nav-toggle]');
  var scrim = $('.nav-scrim');

  if (header && !scrim) {
    scrim = doc.createElement('div');
    scrim.className = 'nav-scrim';
    scrim.setAttribute('aria-hidden', 'true');
    header.appendChild(scrim);
  }

  function navIsOpen() { return !!(header && header.classList.contains('is-nav-open')); }

  function setNav(open, restoreFocus) {
    if (!header) return;
    header.classList.toggle('is-nav-open', open);
    if (scrim) scrim.classList.toggle('is-visible', open);
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      var use = $('use', navToggle);
      if (use) use.setAttribute('href', open ? '#i-close' : '#i-menu');
    }
    if (open) {
      var first = $('.nav-link', nav);
      if (first) first.focus();
    } else if (restoreFocus && navToggle) {
      navToggle.focus();
    }
  }

  function closeNav(restoreFocus) {
    if (navIsOpen()) setNav(false, restoreFocus);
  }

  on(navToggle, 'click', function () { setNav(!navIsOpen(), false); });
  on(scrim, 'click', function () { closeNav(true); });
  $$('.nav-link', nav).forEach(function (link) {
    on(link, 'click', function () { closeNav(false); });
  });
  doc.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeNav(true);
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 760) closeNav(false);
  });

  /* ---------------------------------------------------------------- tabs ---- */
  var tabs = $$('.tab[role="tab"]');

  function selectTab(tab, focus) {
    if (!tab) return;
    tabs.forEach(function (other) {
      var active = other === tab;
      other.setAttribute('aria-selected', active ? 'true' : 'false');
      other.setAttribute('tabindex', active ? '0' : '-1');
      other.classList.toggle('is-active', active);
      var panel = doc.getElementById(other.getAttribute('aria-controls'));
      if (panel) {
        if (active) panel.removeAttribute('hidden');
        else panel.setAttribute('hidden', '');
      }
    });
    if (focus) tab.focus();
  }

  tabs.forEach(function (tab, index) {
    tab.setAttribute('tabindex', tab.getAttribute('aria-selected') === 'true' ? '0' : '-1');
    on(tab, 'click', function () { selectTab(tab, false); });
    on(tab, 'keydown', function (event) {
      var next = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = tabs[(index + 1) % tabs.length];
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = tabs[(index - 1 + tabs.length) % tabs.length];
      else if (event.key === 'Home') next = tabs[0];
      else if (event.key === 'End') next = tabs[tabs.length - 1];
      if (!next) return;
      event.preventDefault();
      selectTab(next, true);
    });
  });

  /* ------------------------------------------------------ header + spy ---- */
  var navLinks = $$('.nav-link');
  var spy = navLinks.map(function (link) {
    var id = (link.getAttribute('href') || '').replace(/^.*#/, '');
    return { link: link, section: id ? doc.getElementById(id) : null };
  }).filter(function (item) { return item.section; });
  var activeLink = null;

  function spyScroll() {
    var vh = window.innerHeight || 800;
    var offset = (header ? header.offsetHeight : 64) + Math.max(96, Math.min(vh * 0.2, 190));
    var current = null;
    spy.forEach(function (item) {
      if (item.section.getBoundingClientRect().top <= offset) current = item;
    });
    var link = current ? current.link : null;
    if (link === activeLink) return;
    spy.forEach(function (item) {
      var active = item.link === link;
      item.link.classList.toggle('is-active', active);
      if (active) item.link.setAttribute('aria-current', 'location');
      else item.link.removeAttribute('aria-current');
    });
    activeLink = link;
  }

  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', scrollY() > 6);
    spyScroll();
  }

  var scrollQueued = false;
  window.addEventListener('scroll', function () {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(function () {
      scrollQueued = false;
      onScroll();
    });
  }, { passive: true });
  window.addEventListener('hashchange', function () { window.setTimeout(onScroll, 60); });

  /* --------------------------------------------------------------- reveal ---- */
  var revealItems = $$('.reveal');

  function revealAll() {
    revealItems.forEach(function (el) { el.classList.add('is-visible'); });
  }

  if (!revealItems.length) {
    // nothing to reveal on this page
  } else if (reduced() || typeof window.IntersectionObserver !== 'function') {
    revealAll();
  } else {
    var observer = new window.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    revealItems.forEach(function (el) { observer.observe(el); });
    // Safety net: no section may stay invisible because the observer missed
    // its first pass (print, unusual viewport, fast anchor jump).
    window.addEventListener('load', function () {
      window.setTimeout(function () {
        revealItems.forEach(function (el) {
          if (!el.classList.contains('is-visible')) el.classList.add('is-visible');
        });
      }, 0);
    });
  }

  /* ------------------------------------------------------------------ FAQ ---- */
  var faqItems = $$('.faq-item');
  faqItems.forEach(function (item) {
    on(item, 'toggle', function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });

  /* ----------------------------------------------------------------- year ---- */
  var year = String(new Date().getFullYear());
  $$('[data-year]').forEach(function (el) { setText(el, year); });

  /* ----------------------------------------------------------------- boot ---- */
  loadStatus();
  onScroll();
  root.classList.add('is-ready');

  window.Vunilow = {
    version: '2.0.0',
    refreshStatus: loadStatus,
    closeMenu: function () { closeNav(false); }
  };
})();
