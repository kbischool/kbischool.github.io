/* School calendar: draws "happening now" and a timeline from the build's own dates, plus any
   events the admin has added in the KBI Portal (read from the public school record).
   Everything shown is built with textContent, so nothing typed in the portal can inject markup. */
(function () {
  'use strict';
  var roots = document.querySelectorAll('[data-cal]');
  var home = document.querySelector('[data-cal-home]');
  if (!roots.length && !home) return;

  var KIND = { term: 'Term', open: 'Open day', break: 'Mid-term break', vacation: 'Vacation', event: 'Event' };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function utc(iso) { var p = iso.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function valid(iso) { return typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso) && !isNaN(utc(iso)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayIso() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function days(a, b) { return Math.round((utc(b) - utc(a)) / 86400000); }
  function one(iso) { var d = new Date(utc(iso)); return DAY[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; }
  function year(iso) { return iso.slice(0, 4); }
  function range(e) {
    if (e.end === e.start) return one(e.start) + ' ' + year(e.start);
    var y = year(e.start) === year(e.end) ? '' : ' ' + year(e.start);
    return one(e.start) + y + ' to ' + one(e.end) + ' ' + year(e.end);
  }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function away(n) {
    if (n <= 0) return 'Today';
    if (n === 1) return 'Tomorrow';
    if (n < 14) return 'In ' + plural(n, 'day');
    if (n < 70) return 'In ' + plural(Math.round(n / 7), 'week');
    return 'In ' + plural(Math.round(n / 30.4), 'month');
  }
  function left(e, today) {
    var n = days(today, e.end);
    if (n <= 0) return e.start === e.end ? 'Today' : 'Ends today';
    return 'Ends in ' + plural(n, 'day');
  }

  function clean(list) {
    var out = [];
    (list || []).forEach(function (e) {
      if (!e || typeof e.title !== 'string' || !e.title.trim() || !valid(e.start)) return;
      var end = valid(e.end) && e.end >= e.start ? e.end : e.start;
      out.push({ id: String(e.id || e.title + e.start), title: e.title.trim().slice(0, 120), kind: KIND[e.kind] ? e.kind : 'event', start: e.start, end: end, note: typeof e.note === 'string' ? e.note.slice(0, 160) : '' });
    });
    out.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : a.end < b.end ? -1 : 1; });
    return out;
  }

  function str(f, k) { return f && f[k] && typeof f[k].stringValue === 'string' ? f[k].stringValue : ''; }
  function fromFeed(json) {
    var docs = (json && json.documents) || [], best = null;
    docs.forEach(function (d) {
      var f = d.fields || {};
      if (!f.calendar || !f.calendar.arrayValue) return;
      var isKbi = /knowledge base|kbi/i.test(str(f, 'name'));
      if (!best || (isKbi && !best.kbi)) best = { kbi: isKbi, values: f.calendar.arrayValue.values || [] };
    });
    if (!best) return null;
    return best.values.map(function (v) {
      var f = (v.mapValue && v.mapValue.fields) || {};
      return { id: str(f, 'id'), title: str(f, 'title'), kind: str(f, 'kind'), start: str(f, 'start'), end: str(f, 'end'), note: str(f, 'note') };
    });
  }

  /* the portal is the master list once it holds the session's terms; until then the built-in dates are shown too */
  function merge(base, remote) {
    if (!remote || !remote.length) return base;
    var hasTerm = remote.some(function (e) { return e.kind === 'term'; });
    if (hasTerm) return remote;
    var seen = {}; remote.forEach(function (e) { seen[e.id] = 1; });
    return clean(base.concat(remote.filter(function (e) { return !!e; })).filter(function (e, i, all) { return all.findIndex(function (x) { return x.id === e.id; }) === i; }));
  }

  function badge(e) { return el('span', 'cal-kind cal-kind--' + e.kind, KIND[e.kind]); }

  function nowCard(list, today) {
    var on = list.filter(function (e) { return e.start <= today && e.end >= today; });
    var card = el('div', 'cal-now' + (on.length ? '' : ' is-quiet'));
    card.appendChild(el('p', 'cal-now-label', 'Happening now'));
    if (!on.length) { card.appendChild(el('p', 'cal-now-title', 'Nothing is scheduled today')); return card; }
    on.forEach(function (e) {
      var row = el('div', 'cal-now-row');
      row.appendChild(badge(e));
      row.appendChild(el('p', 'cal-now-title', e.title));
      row.appendChild(el('p', 'cal-now-dates', range(e)));
      row.appendChild(el('p', 'cal-now-left', left(e, today)));
      card.appendChild(row);
    });
    return card;
  }

  function nextCard(list, today) {
    var nxt = list.filter(function (e) { return e.start > today; });
    var card = el('div', 'cal-next');
    card.appendChild(el('p', 'cal-now-label', 'Next up'));
    if (!nxt.length) { card.appendChild(el('p', 'cal-now-title', 'No later dates yet')); card.appendChild(el('p', 'cal-now-dates', 'New dates appear here as soon as the school adds them.')); return card; }
    var e = nxt[0];
    card.appendChild(badge(e));
    card.appendChild(el('p', 'cal-now-title', e.title));
    card.appendChild(el('p', 'cal-now-dates', range(e)));
    card.appendChild(el('p', 'cal-now-left', away(days(today, e.start))));
    return card;
  }

  function item(e, today, state) {
    var li = el('li', 'tl-item tl-item--' + e.kind + (state ? ' is-' + state : ''));
    li.appendChild(el('span', 'tl-dot'));
    var body = el('div', 'tl-body');
    var top = el('div', 'tl-top');
    top.appendChild(badge(e));
    if (state === 'now') top.appendChild(el('span', 'tl-flag', 'On now'));
    else if (state === 'next') top.appendChild(el('span', 'tl-flag tl-flag--next', 'Next'));
    body.appendChild(top);
    body.appendChild(el('h3', 'tl-title', e.title));
    body.appendChild(el('p', 'tl-dates', range(e)));
    var meta = [];
    if (e.note) meta.push(e.note);
    if (state === 'now') meta.push(left(e, today)); else if (!state || state === 'next') meta.push(away(days(today, e.start)));
    if (meta.length) body.appendChild(el('p', 'tl-note', meta.join(' · ')));
    li.appendChild(body);
    return li;
  }

  function timeline(list, today, withMonths) {
    var ol = el('ol', 'tl'), last = '', firstFuture = true;
    list.forEach(function (e) {
      var state = e.end < today ? 'past' : e.start <= today ? 'now' : '';
      if (state === '' && firstFuture) { state = 'next'; firstFuture = false; } else if (state === '') firstFuture = false;
      if (withMonths) {
        var m = MONTH[+e.start.slice(5, 7) - 1] + ' ' + year(e.start);
        if (m !== last) { var h = el('li', 'tl-month', m); h.setAttribute('role', 'presentation'); ol.appendChild(h); last = m; }
      }
      ol.appendChild(item(e, today, state === 'next' ? 'next' : state));
    });
    return ol;
  }

  function draw(root, list, session) {
    var today = todayIso();
    var past = list.filter(function (e) { return e.end < today; });
    var future = list.filter(function (e) { return e.end >= today; });
    var frag = document.createDocumentFragment();
    var top = el('div', 'cal-top'); top.appendChild(nowCard(list, today)); top.appendChild(nextCard(list, today)); frag.appendChild(top);
    var h = el('h2', 'cal-sub', 'What is coming up'); frag.appendChild(h);
    if (future.length) frag.appendChild(timeline(future, today, true));
    else frag.appendChild(el('p', 'muted', 'No dates are listed yet for ' + session + '.'));
    if (past.length) {
      var det = el('details', 'cal-earlier');
      det.appendChild(el('summary', null, 'Earlier this session (' + past.length + ')'));
      det.appendChild(timeline(past, today, false));
      frag.appendChild(det);
    }
    root.textContent = '';
    root.appendChild(frag);
  }

  function drawHome(box, list) {
    var today = todayIso();
    var wrap = el('div', 'cal-top');
    wrap.appendChild(nowCard(list, today)); wrap.appendChild(nextCard(list, today));
    box.textContent = '';
    box.appendChild(wrap);
  }

  function paint(list, session) {
    roots.forEach(function (r) { draw(r, list, session); });
    if (home) drawHome(home, list);
  }

  var data = { session: '', events: [] };
  try { var node = document.getElementById('cal-data'); if (node) data = JSON.parse(node.textContent); } catch (e) { /* keep the empty list */ }
  var built = clean(data.events);
  paint(built, data.session || 'this session');

  var holder = roots[0] || home, feed = holder && holder.getAttribute('data-feed');
  if (feed && window.fetch) {
    fetch(feed, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { var rem = j && fromFeed(j); if (rem) paint(merge(built, clean(rem)), data.session || 'this session'); })
      .catch(function () { /* offline or blocked: the built-in dates stay on screen */ });
  }
})();
