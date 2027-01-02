/* KBI Schools — progressive enhancement. The site works without this file. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var base = root.getAttribute('data-base') || '/';
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktop = window.matchMedia('(min-width: 64rem)');

  /* Year in footer */
  $$('[data-year]').forEach(function (n) { n.textContent = new Date().getFullYear(); });

  /* ---- Theme toggle ---------------------------------------------------- */
  var themeBtn = $('[data-theme-toggle]');
  function currentTheme() {
    return root.getAttribute('data-theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  }
  function syncThemeUi() {
    var dark = currentTheme() === 'dark';
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', String(dark));
      themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }
    var c = dark ? '#070e1d' : '#f6fbfd';
    $$('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', c); });
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      store.set('kbi-theme', next);
      syncThemeUi();
    });
  }
  syncThemeUi();

  /* ---- Header state, back to top -------------------------------------- */
  var header = $('.site-header'), toTop = $('[data-to-top]'), ticking = false;
  function onScroll() {
    var y = window.scrollY || 0;
    if (header) header.classList.toggle('is-scrolled', y > 8);
    if (toTop) toTop.classList.toggle('is-visible', y > 700);
    updatePathway();
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  if (toTop) toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    var s = $('.skip-link'); if (s) { s.focus({ preventScroll: true }); s.blur(); }
  });

  /* ---- Mobile menu and dropdowns -------------------------------------- */
  var burger = $('[data-menu-toggle]'), nav = $('#site-nav');
  function menuFocusables() { return $$('a[href], summary', nav).filter(function (e) { return e.offsetParent !== null; }); }
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) { var f = menuFocusables()[0]; if (f) f.focus(); } else { burger.focus(); }
  }
  if (burger && nav) {
    burger.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
    nav.addEventListener('click', function (e) {
      var a = e.target.closest('a'); if (a && root.classList.contains('menu-open')) { root.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Open menu'); }
    });
    doc.addEventListener('keydown', function (e) {
      if (!root.classList.contains('menu-open')) return;
      if (e.key === 'Escape') { setMenu(false); return; }
      if (e.key === 'Tab') {
        var f = menuFocusables().concat([burger]); var first = burger, last = f[f.length - 2];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    desktop.addEventListener('change', function (e) { if (e.matches) { root.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); } });
  }
  var groups = $$('.nav-group');
  groups.forEach(function (g) {
    g.addEventListener('toggle', function () {
      if (g.open && desktop.matches) groups.forEach(function (o) { if (o !== g) o.open = false; });
    });
  });
  doc.addEventListener('click', function (e) {
    if (desktop.matches && !e.target.closest('.nav-group')) groups.forEach(function (g) { g.open = false; });
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && desktop.matches) groups.forEach(function (g) { if (g.open) { g.open = false; $('summary', g).focus(); } });
  });

  /* ---- Reveal on scroll ------------------------------------------------ */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add('is-in'); }); }

  /* ---- Pathway progress (homepage signature) -------------------------- */
  var pathway = $('[data-pathway]');
  var stages = pathway ? $$('.stage', pathway) : [];
  var pathActive = 0, pathInteractive = false;
  function updatePathway() {
    if (!pathway) return;
    if (pathInteractive && desktop.matches) return; /* horizontal mode follows the chosen stage instead of scrolling */
    var r = pathway.getBoundingClientRect(), vh = window.innerHeight, mid = vh * 0.55;
    var p = Math.max(0, Math.min(1, (mid - r.top) / r.height));
    pathway.style.setProperty('--p', p.toFixed(3));
    stages.forEach(function (s) {
      var n = $('.stage-node', s).getBoundingClientRect();
      s.classList.toggle('is-passed', n.top < mid);
    });
  }

  /* Pathway: tap a stage to open it. Horizontal on desktop, vertical on phones. Everything shows without JavaScript. */
  if (pathway && stages.length > 1) {
    pathInteractive = true; pathway.classList.add('is-interactive');
    var details = stages.map(function (st) {
      var h3 = $('h3', st), btn = doc.createElement('button'), box = doc.createElement('div');
      btn.type = 'button'; btn.className = 'stage-btn'; btn.textContent = h3.textContent; h3.textContent = ''; h3.appendChild(btn);
      box.className = 'stage-detail'; box.id = 'stage-detail-' + stages.indexOf(st); btn.setAttribute('aria-controls', box.id);
      Array.prototype.slice.call(st.children).forEach(function (c) { if (c !== h3 && !c.classList.contains('stage-node') && !c.classList.contains('stage-age')) box.appendChild(c); });
      st.appendChild(box); return { btn: btn, box: box };
    });
    var setActive = function (i) {
      pathActive = i;
      details.forEach(function (d, k) { var on = k === i; d.btn.setAttribute('aria-expanded', on ? 'true' : 'false'); d.box.hidden = !on; });
      stages.forEach(function (st, k) { st.classList.toggle('is-current', k === i); if (desktop.matches) st.classList.toggle('is-passed', k <= i); });
      if (desktop.matches) pathway.style.setProperty('--p', ((i + 0.5) / stages.length).toFixed(3));
    };
    details.forEach(function (d, k) { d.btn.addEventListener('click', function () { setActive(k); }); });
    desktop.addEventListener && desktop.addEventListener('change', function () { setActive(pathActive); updatePathway(); });
    setActive(0);
  }
  updatePathway();
  window.addEventListener('resize', updatePathway, { passive: true });

  /* ---- Click-to-load map (no third-party request until asked) --------- */
  var MAP_URL = 'https://www.google.com/maps?q=15+Okikiolu+Haven+Moniya+Ibadan&output=embed';
  $$('[data-map-load]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var box = btn.closest('.map-box'), f = doc.createElement('iframe');
      f.title = 'Map showing KBI Schools in Moniya, Ibadan';
      f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
      f.src = MAP_URL;
      box.textContent = ''; box.classList.add('is-loaded'); box.appendChild(f);
    });
  });

  /* ---- Share ----------------------------------------------------------- */
  if (navigator.share) {
    $$('[data-share]').forEach(function (b) {
      b.hidden = false;
      b.addEventListener('click', function () {
        navigator.share({ title: b.getAttribute('data-share-title'), text: b.getAttribute('data-share-text'), url: b.getAttribute('data-share-url') }).catch(function () { /* cancelled */ });
      });
    });
  }

  /* ---- Forms ----------------------------------------------------------- */
  function fieldOf(el) { return el.closest('.field'); }
  function setError(el, msg) {
    var f = fieldOf(el); if (!f) return;
    var out = $('.error', f);
    f.classList.toggle('has-error', !!msg);
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (out) out.textContent = msg || '';
  }
  function messageFor(el) {
    var v = el.validity, label = (el.labels && el.labels[0] ? el.labels[0].textContent : 'This field').replace(/\(optional\)/i, '').trim();
    if (v.valueMissing) return 'Please enter ' + label.toLowerCase() + '.';
    if (v.typeMismatch && el.type === 'email') return 'Please enter a valid email address, like name@example.com.';
    if (v.patternMismatch && el.type === 'tel') return 'Please enter a phone number using digits only, for example 08012345678.';
    return el.validationMessage;
  }
  /* Announcements carry an expiry date. The build already leaves out expired ones; this also hides any that expire
     while a page is cached or the site has not been rebuilt yet. */
  (function () {
    var d = new Date(), today = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    $$('[data-expires]').forEach(function (card) {
      if (card.getAttribute('data-expires') >= today) return;
      var grid = card.parentNode; card.remove();
      if (grid && !$('.news-card', grid) && !$('[data-news-empty]', grid)) {
        var p = doc.createElement('p'); p.className = 'muted'; p.setAttribute('data-news-empty', '');
        p.textContent = 'There are no current announcements. Please check back soon or ask the school office.'; grid.appendChild(p);
      }
    });
  })();

  /* Application form: three short steps (Child, Parent, Review). All fields stay in one form and the same checks run,
     so without JavaScript the whole form simply shows at once. */
  $$('form[data-steps]').forEach(function (form) {
    var titles = form.getAttribute('data-steps').split('|'), total = titles.length, now = 1;
    var items = $$('[data-step]', form), submit = $('button[type="submit"]', form);
    var bar = doc.createElement('ol'); bar.className = 'apply-steps'; bar.setAttribute('aria-label', 'Application progress');
    var lis = titles.map(function (t, i) { var li = doc.createElement('li'); li.textContent = (i + 1) + '. ' + t; bar.appendChild(li); return li; });
    var live = doc.createElement('p'); live.className = 'apply-live'; live.setAttribute('role', 'status'); live.tabIndex = -1;
    var review = doc.createElement('dl'); review.className = 'review'; review.setAttribute('data-step', '3');
    var nav = doc.createElement('div'); nav.className = 'apply-nav';
    function btn(label, cls) { var b = doc.createElement('button'); b.type = 'button'; b.className = 'btn ' + cls; b.textContent = label; return b; }
    var back = btn('Back', 'btn-secondary'), next = btn('Next', 'btn-primary');
    form.insertBefore(bar, form.firstChild); form.insertBefore(live, bar.nextSibling);
    var consent = items.filter(function (w) { return w.getAttribute('data-step') === '3'; })[0];
    form.insertBefore(review, consent); items.push(review);
    form.insertBefore(nav, submit); nav.appendChild(back); nav.appendChild(next); nav.appendChild(submit);
    function fieldsOf(n) {
      return $$('input,select,textarea', form).filter(function (el) { var w = el.closest('[data-step]'); return w && +w.getAttribute('data-step') === n && el.type !== 'hidden'; });
    }
    function check(n) {
      var first = null;
      fieldsOf(n).forEach(function (el) { var ok = el.checkValidity(); setError(el, ok ? '' : messageFor(el)); if (!ok && !first) first = el; });
      if (first) first.focus();
      return !first;
    }
    function valueOf(id) { var el = doc.getElementById(id); return el && el.value ? (el.tagName === 'SELECT' ? el.options[el.selectedIndex].text : el.value) : ''; }
    function fillReview() {
      review.textContent = '';
      [['Child', 'r-child'], ['Date of birth', 'r-dob'], ['Class applying for', 'r-class'], ['Parent or guardian', 'r-parent'], ['Phone', 'r-phone'], ['Email', 'r-email']].forEach(function (r) {
        var v = valueOf(r[1]); if (!v) return;
        var row = doc.createElement('div'), dt = doc.createElement('dt'), dd = doc.createElement('dd');
        dt.textContent = r[0]; dd.textContent = v; row.appendChild(dt); row.appendChild(dd); review.appendChild(row);
      });
    }
    function show(n, move) {
      now = n;
      items.forEach(function (w) { w.hidden = +w.getAttribute('data-step') !== n; });
      lis.forEach(function (li, i) { li.classList.toggle('is-done', i + 1 < n); if (i + 1 === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      back.hidden = n === 1; next.hidden = n === total;
      if (n === total) fillReview();
      live.textContent = 'Step ' + n + ' of ' + total + ': ' + titles[n - 1] + (n === total ? '. Check your details, then send.' : '.');
      if (move) live.focus();
    }
    next.addEventListener('click', function () { if (check(now)) show(now + 1, true); });
    back.addEventListener('click', function () { show(now - 1, true); });
    form.addEventListener('keydown', function (e) { if (e.key === 'Enter' && now < total && e.target.tagName === 'INPUT') { e.preventDefault(); next.click(); } });
    form.addEventListener('reset', function () { show(1, false); });
    /* runs before the normal submit handler: never send from an early step, and jump back to any step with a problem */
    form.addEventListener('submit', function (e) {
      if (form.dataset.noajax) return;
      if (now < total) { e.preventDefault(); e.stopImmediatePropagation(); next.click(); return; }
      for (var n = 1; n < total; n++) {
        if (!fieldsOf(n).every(function (el) { return el.checkValidity(); })) { e.preventDefault(); e.stopImmediatePropagation(); show(n, false); check(n); return; }
      }
    });
    show(1, false);
  });

  /* If automatic sending fails, hand the parent a ready-made email / WhatsApp message so nothing is lost. */
  function showFallback(form, err) {
    var lines = [], subj = 'Message from the KBI Schools website';
    var sj = $('input[name="subject"]', form); if (sj && sj.value) subj = sj.value;
    $$('input,select,textarea', form).forEach(function (el) {
      if (!el.name || el.type === 'hidden' || el.closest('.hp')) return;
      if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
      if (el.value) lines.push(el.name + ': ' + el.value);
    });
    var body = lines.join('\n');
    var box = $('.status-actions', err);
    if (!box) { box = doc.createElement('span'); box.className = 'status-actions'; err.querySelector('span').appendChild(box); }
    box.textContent = '';
    var mail = doc.createElement('a'); mail.className = 'btn btn-primary btn-sm'; mail.textContent = 'Send by email';
    mail.href = 'mailto:' + (doc.body.getAttribute('data-mail') || '') + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
    var wa = doc.createElement('a'); wa.className = 'btn btn-secondary btn-sm'; wa.textContent = 'Send on WhatsApp';
    wa.href = 'https://wa.me/' + (doc.body.getAttribute('data-wa') || '') + '?text=' + encodeURIComponent(subj + '\n\n' + body); wa.target = '_blank'; wa.rel = 'noopener noreferrer';
    box.appendChild(mail); box.appendChild(wa);
  }
  $$('form[data-form]').forEach(function (form) {
    var ok = $('[data-status-ok]', form), err = $('[data-status-err]', form), btn = $('button[type="submit"]', form), label = btn.textContent;
    $$('input,select,textarea', form).forEach(function (el) {
      el.addEventListener('blur', function () { if (el.value || el.classList.contains('touched')) { el.classList.add('touched'); setError(el, el.checkValidity() ? '' : messageFor(el)); } });
      el.addEventListener('input', function () { if (fieldOf(el) && fieldOf(el).classList.contains('has-error') && el.checkValidity()) setError(el, ''); });
    });
    form.addEventListener('submit', function (e) {
      if (form.dataset.noajax) return;
      e.preventDefault();
      ok.hidden = true; err.hidden = true;
      var first = null;
      $$('input,select,textarea', form).forEach(function (el) {
        if (el.type === 'hidden' || el.closest('.hp')) return;
        var valid = el.checkValidity(); setError(el, valid ? '' : messageFor(el)); if (!valid && !first) first = el;
      });
      if (first) { first.focus(); return; }
      var hp = $('.hp input', form); if (hp && hp.checked) { ok.hidden = false; form.reset(); return; }
      if (navigator.onLine === false) { err.hidden = false; err.focus(); return; }
      btn.disabled = true; btn.textContent = '';
      var sp = doc.createElement('span'); sp.className = 'spinner'; sp.setAttribute('aria-hidden', 'true');
      btn.appendChild(sp); btn.appendChild(doc.createTextNode(' Sending…'));
      var ctrl = 'AbortController' in window ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
      var data = new FormData(form);
      data.delete('redirect'); // only for visitors without JavaScript; here we want a JSON answer
      if (data.get('email') === '') data.delete('email'); // optional on the enquiry form
      fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
        .then(function (j) { if (j && (j.success === 'false' || j.success === false)) throw new Error('rejected'); ok.hidden = false; form.reset(); $$('.touched', form).forEach(function (n) { n.classList.remove('touched'); }); ok.focus(); })
        .catch(function () { showFallback(form, err); err.hidden = false; err.focus(); })
        .then(function () { clearTimeout(timer); btn.disabled = false; btn.textContent = label; });
    });
    if (/[?&]sent=true/.test(location.search)) { ok.hidden = false; }
  });

  /* ---- Online / offline state ----------------------------------------- */
  var banner = $('[data-offline-banner]');
  function syncOnline() { if (banner) banner.hidden = navigator.onLine !== false; }
  window.addEventListener('online', syncOnline); window.addEventListener('offline', syncOnline); syncOnline();

  /* ---- PWA: service worker, update toast, install --------------------- */
  function el(tag, cls, text) { var n = doc.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  function showUpdateToast(worker) {
    if ($('[data-update-toast]')) return;
    var t = el('div', 'toast'); t.setAttribute('role', 'status'); t.setAttribute('data-update-toast', '');
    t.appendChild(el('p', '', 'A new version of the site is ready.'));
    var go = el('button', 'btn btn-primary', 'Refresh'); go.type = 'button';
    var later = el('button', 'btn btn-ghost', 'Later'); later.type = 'button';
    go.addEventListener('click', function () { worker.postMessage({ type: 'SKIP_WAITING' }); go.disabled = true; });
    later.addEventListener('click', function () { t.remove(); });
    t.appendChild(go); t.appendChild(later); doc.body.appendChild(t);
  }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    var refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (refreshing) return; refreshing = true; location.reload(); });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(base + 'sw.js', { scope: base }).then(function (reg) {
        if (reg.waiting && navigator.serviceWorker.controller) showUpdateToast(reg.waiting);
        reg.addEventListener('updatefound', function () {
          var w = reg.installing; if (!w) return;
          w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdateToast(w); });
        });
        doc.addEventListener('visibilitychange', function () { if (!doc.hidden) reg.update().catch(function () { /* offline */ }); });
      }).catch(function () { /* the site still works without a service worker */ });
    });
  }

  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var deferred = null, installBtns = $$('[data-install]'), iosDialog = $('#ios-guide');
  function showInstallButtons(on) { installBtns.forEach(function (b) { b.hidden = !on; }); }
  function dismissedRecently() { var t = parseInt(store.get('kbi-install-dismissed') || '0', 10); return t && Date.now() - t < 14 * 864e5; }
  function offerInstallCard() {
    if (standalone || dismissedRecently() || $('[data-install-card]')) return;
    var views = parseInt(store.get('kbi-views') || '0', 10);
    if (views < 2) return;
    setTimeout(function () {
      if ($('[data-install-card]') || (!deferred && !isIOS)) return;
      var c = el('div', 'install-card'); c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Install the KBI Schools app'); c.setAttribute('data-install-card', '');
      c.appendChild(el('h2', '', 'Install KBI Schools'));
      c.appendChild(el('p', '', 'Add the school website to your home screen for quick access to admissions, results and contacts, even with a weak connection.'));
      var r = el('div', 'row'), yes = el('button', 'btn btn-primary btn-sm', isIOS ? 'Show me how' : 'Install'), no = el('button', 'btn btn-ghost btn-sm', 'Not now');
      yes.type = 'button'; no.type = 'button';
      yes.addEventListener('click', function () { c.remove(); startInstall(); });
      no.addEventListener('click', function () { store.set('kbi-install-dismissed', String(Date.now())); c.remove(); });
      r.appendChild(yes); r.appendChild(no); c.appendChild(r); doc.body.appendChild(c);
    }, 20000);
  }
  function startInstall() {
    if (deferred) {
      deferred.prompt();
      deferred.userChoice.then(function (c) { if (c.outcome !== 'accepted') store.set('kbi-install-dismissed', String(Date.now())); deferred = null; });
    } else if (isIOS && iosDialog && iosDialog.showModal) { iosDialog.showModal(); }
  }
  store.set('kbi-views', String(parseInt(store.get('kbi-views') || '0', 10) + 1));
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; showInstallButtons(!standalone); offerInstallCard(); });
  window.addEventListener('appinstalled', function () { deferred = null; showInstallButtons(false); var c = $('[data-install-card]'); if (c) c.remove(); });
  installBtns.forEach(function (b) { b.addEventListener('click', startInstall); });
  if (isIOS && !standalone) { showInstallButtons(true); offerInstallCard(); }
  if (iosDialog) $$('[data-close-dialog]', iosDialog).forEach(function (b) { b.addEventListener('click', function () { iosDialog.close(); }); });

  /* ---- Documents library: search, and a print button on document pages --- */
  $$('[data-print]').forEach(function (b) { b.hidden = false; b.addEventListener('click', function () { window.print(); }); });
  var docBox = $('[data-doc-search]'), docInput = $('[data-doc-filter]');
  if (docBox && docInput) {
    docBox.hidden = false;
    var docItems = $$('[data-doc-item]'), docGroups = $$('[data-doc-group]');
    var docCount = $('[data-doc-count]'), docEmpty = $('[data-doc-empty]');
    var filterDocs = function () {
      var words = docInput.value.toLowerCase().split(/\s+/).filter(Boolean), shown = 0;
      docItems.forEach(function (li) {
        var hay = li.getAttribute('data-search') || '';
        var ok = words.every(function (w) { return hay.indexOf(w) !== -1; });
        li.hidden = !ok; if (ok) shown++;
      });
      docGroups.forEach(function (g) { g.hidden = !$$('[data-doc-item]:not([hidden])', g).length; });
      if (docCount) docCount.textContent = words.length ? shown + (shown === 1 ? ' document found' : ' documents found') : docItems.length + ' documents';
      if (docEmpty) docEmpty.hidden = shown !== 0;
    };
    docInput.addEventListener('input', filterDocs);
    filterDocs();
  }


  /* Level tabs (academics): panels all show without JavaScript; with it they become tabs */
  $$('[data-tabs]').forEach(function (wrap, n) {
    var panels = $$('[data-tab-panel]', wrap);
    if (panels.length < 2) return;
    var list = doc.createElement('div'); list.className = 'tab-list'; list.setAttribute('role', 'tablist'); list.setAttribute('aria-label', 'Levels');
    var tabs = panels.map(function (p, i) {
      var b = doc.createElement('button'); b.type = 'button'; b.className = 'tab'; b.setAttribute('role', 'tab');
      b.id = 'tab-' + n + '-' + i; b.setAttribute('aria-controls', p.id); b.textContent = p.getAttribute('data-tab-label');
      p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.tabIndex = 0;
      list.appendChild(b); return b;
    });
    wrap.insertBefore(list, wrap.firstChild);
    function select(i, focus) {
      tabs.forEach(function (b, j) { var on = i === j; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; panels[j].hidden = !on; });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (b, i) {
      b.addEventListener('click', function () { select(i); });
      b.addEventListener('keydown', function (e) {
        var k = e.key, to = -1;
        if (k === 'ArrowRight') to = (i + 1) % tabs.length; else if (k === 'ArrowLeft') to = (i + tabs.length - 1) % tabs.length;
        else if (k === 'Home') to = 0; else if (k === 'End') to = tabs.length - 1;
        if (to > -1) { e.preventDefault(); select(to, true); }
      });
    });
    select(0);
    window.addEventListener('beforeprint', function () { panels.forEach(function (p) { p.hidden = false; }); });
    window.addEventListener('afterprint', function () { var cur = tabs.map(function (b) { return b.getAttribute('aria-selected') === 'true'; }).indexOf(true); select(cur < 0 ? 0 : cur); });
  });

  /* Student speech: pull-quote card on the page, full text in a dialog (plain section without JS) */
  $$('[data-speech]').forEach(function (card) {
    var full = $('[data-speech-full]', card), title = $('h3', card);
    if (!full || typeof HTMLDialogElement === 'undefined') return;
    var dlg = doc.createElement('dialog'); dlg.setAttribute('aria-labelledby', 'speech-title'); dlg.className = 'speech-dialog';
    var h = doc.createElement('h2'); h.id = 'speech-title'; h.textContent = title ? title.textContent : 'Full speech';
    var close = doc.createElement('button'); close.type = 'button'; close.className = 'btn btn-primary mt-5'; close.textContent = 'Close';
    var open = doc.createElement('button'); open.type = 'button'; open.className = 'btn btn-secondary mt-4'; open.textContent = 'Read the full speech';
    full.hidden = true; dlg.appendChild(h); dlg.appendChild(full); dlg.appendChild(close); card.appendChild(open); card.appendChild(dlg);
    full.hidden = false; /* visible inside the dialog */
    open.addEventListener('click', function () { dlg.showModal(); });
    close.addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('close', function () { open.focus(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  });

  /* STEM demo: tabs for Python, Scratch blocks and a micro:bit LED grid */
  $$('[data-demo]').forEach(function (demo, n) {
    var panels = $$('[data-demo-panel]', demo), grid = $('[data-led-grid]', demo);
    if (grid) { for (var c = 0; c < 25; c++) grid.appendChild(doc.createElement('i')); }
    var heart = [1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 22];
    var list = doc.createElement('div'); list.className = 'tab-list'; list.setAttribute('role', 'tablist'); list.setAttribute('aria-label', 'Demo languages');
    var runBtn = doc.createElement('button'); runBtn.type = 'button'; runBtn.className = 'btn btn-primary btn-sm demo-run'; runBtn.textContent = 'Run demo';
    var current = 0, timers = [];
    var tabs = panels.map(function (p, i) {
      var b = doc.createElement('button'); b.type = 'button'; b.className = 'tab tab--dark'; b.setAttribute('role', 'tab');
      b.id = 'demo-tab-' + n + '-' + i; p.id = p.id || 'demo-panel-' + n + '-' + i; b.setAttribute('aria-controls', p.id);
      p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id);
      var h = $('h3', p); b.textContent = h ? h.textContent : 'Demo ' + (i + 1); if (h) h.classList.add('sr-only');
      list.appendChild(b); return b;
    });
    demo.insertBefore(list, panels[0]); demo.appendChild(runBtn);
    function reset() {
      timers.forEach(clearTimeout); timers = [];
      $$('[data-demo-out]', demo).forEach(function (o) { if (o.getAttribute('data-demo-out') !== 'microbit') o.textContent = ''; });
      if (grid) $$('i', grid).forEach(function (i) { i.className = ''; });
    }
    function select(i) {
      current = i; reset();
      tabs.forEach(function (b, j) { b.setAttribute('aria-selected', i === j ? 'true' : 'false'); b.tabIndex = i === j ? 0 : -1; panels[j].hidden = i !== j; });
    }
    tabs.forEach(function (b, i) {
      b.addEventListener('click', function () { select(i); });
      b.addEventListener('keydown', function (e) {
        var to = -1; if (e.key === 'ArrowRight') to = (i + 1) % tabs.length; else if (e.key === 'ArrowLeft') to = (i + tabs.length - 1) % tabs.length;
        if (to > -1) { e.preventDefault(); select(to); tabs[to].focus(); }
      });
    });
    runBtn.addEventListener('click', function () {
      reset();
      var kind = panels[current].getAttribute('data-demo-panel'), out = $('[data-demo-out]', panels[current]);
      if (kind === 'python') { out.textContent = 'Hello, KBI'; }
      else if (kind === 'scratch') { out.textContent = 'KBI says: Hello, KBI!'; timers.push(setTimeout(function () { out.textContent = ''; }, reduceMotion ? 4000 : 2000)); }
      else if (kind === 'microbit' && grid) {
        var cells = $$('i', grid);
        heart.forEach(function (idx, k) { timers.push(setTimeout(function () { cells[idx].className = 'on'; }, reduceMotion ? 0 : k * 60)); });
      }
    });
    select(0);
  });

  /* Mobile action bar: hide while scrolling down, show on scroll up; never over form fields or the install prompt */
  var abar = $('[data-action-bar]');
  if (abar) {
    var lastY = window.pageYOffset || 0, typing = false;
    var setBar = function () {
      var hide = typing || $('[data-install-card]') || $('[data-update-toast]');
      abar.classList.toggle('is-hidden', !!hide);
      root.classList.toggle('has-action-bar', !hide);
    };
    window.addEventListener('scroll', function () {
      var y = window.pageYOffset || 0;
      if (Math.abs(y - lastY) > 8) { abar.classList.toggle('is-away', y > lastY && y > 200); lastY = y; }
    }, { passive: true });
    doc.addEventListener('focusin', function (e) { typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName); setBar(); });
    doc.addEventListener('focusout', function () { typing = false; setBar(); });
    setInterval(setBar, 1500);
    setBar();
  }


  /* Registration: show one form at a time (both stay visible without JavaScript) */
  var modeSw = $('[data-mode-switch]');
  if (modeSw) {
    var secApply = $('#apply'), secParents = $('#parents');
    var showMode = function () {
      var parents = location.hash === '#parents';
      if (secApply) secApply.hidden = parents;
      if (secParents) secParents.hidden = !parents;
      $$('a', modeSw).forEach(function (a) { var on = (a.getAttribute('href') === '#parents') === parents; if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    };
    window.addEventListener('hashchange', showMode); showMode();
  }

  /* Age-to-class finder (admission): uses only the age bands printed on the page */
  var finder = $('[data-age-finder]');
  if (finder) {
    finder.hidden = false;
    var pick = $('[data-age-pick]', finder), out = $('[data-age-out]', finder);
    pick.addEventListener('change', function () {
      out.innerHTML = pick.value ? 'Usual class: <strong>' + pick.value + '</strong>. Final placement follows the entrance assessment. <a href="' + base + 'documents.html">See the prospectus and forms</a>.' : '';
    });
  }

  /* Facilities: filter by category */
  $$('[data-filter-grid]').forEach(function (grid) {
    var cards = $$('[data-cat]', grid), cats = [];
    cards.forEach(function (c) { var k = c.getAttribute('data-cat'); if (cats.indexOf(k) < 0) cats.push(k); });
    if (cats.length < 2) return;
    var bar = doc.createElement('div'); bar.className = 'tab-list'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Filter facilities');
    ['All'].concat(cats).forEach(function (k, i) {
      var b = doc.createElement('button'); b.type = 'button'; b.className = 'tab'; b.textContent = k; b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      b.addEventListener('click', function () {
        $$('button', bar).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        cards.forEach(function (c) { c.hidden = !(k === 'All' || c.getAttribute('data-cat') === k); });
      });
      bar.appendChild(b);
    });
    grid.parentNode.insertBefore(bar, grid);
  });

  onScroll();
})();
