/* =====================================================================
   UI kit: functions return HTML strings (or open overlays).
   ===================================================================== */
(function (O) {
  'use strict';
  var esc = O.esc, icon = O.icon;
  var ui = {};

  /* Status chip — always text + icon, never colour alone */
  ui.statusChip = function (key) {
    var st = O.workflow.status(key);
    return '<span class="chip chip-' + st.chip + '" title="' + esc(st.meaning || '') + '">' + icon(st.icon) + esc(st.label) + '</span>';
  };

  ui.chip = function (text, kind, ic) {
    return '<span class="chip chip-' + (kind || 'idle') + '">' + (ic ? icon(ic) : '') + esc(text) + '</span>';
  };

  /* Time clock from a clock object (see clock.js) */
  ui.timeClock = function (clock, opts) {
    opts = opts || {};
    var c = O.clock.evaluate(clock);
    var pct = Math.min(100, c.pct || 0);
    var icons = { green: 'clock', amber: 'clock-alert', red: 'siren', paused: 'circle-pause', stopped: 'circle-check', notstarted: 'circle-dashed', nostd: 'circle-help' };
    if (c.state === 'nostd') pct = 0;
    var top = c.state === 'paused' ? 'Paused' : c.state === 'notstarted' ? 'Not started' : c.state === 'nostd' ? c.used + ' days · no standard' : clock && clock.noStd && c.state === 'stopped' ? c.used + ' days' : (c.used + ' / ' + c.standard + ' days');
    var sub = '';
    if (c.state === 'paused') sub = esc(c.pauseReason || 'Waiting for investor') + ' · since ' + O.fmt.date(c.pausedSince);
    else if (c.state === 'stopped') sub = c.label;
    else if (c.state === 'notstarted') sub = 'Starts when submitted';
    else sub = c.label + (c.due ? ' · due ' + O.fmt.date(c.due) : '');
    if (opts.compact) {
      return '<span class="tclock ' + c.state + '" style="min-width:120px"><span class="tc-top">' + icon(icons[c.state], 'ic-sm') + top + '</span>' +
        '<span class="tc-bar"><span class="tc-fill" style="width:' + pct + '%"></span><span class="tc-mark"></span></span></span>';
    }
    return '<span class="tclock ' + c.state + '"><span class="tc-top">' + icon(icons[c.state], 'ic-sm') + top + '</span>' +
      '<span class="tc-bar"><span class="tc-fill" style="width:' + pct + '%"></span><span class="tc-mark"></span></span>' +
      '<span class="tc-sub">' + sub + '</span></span>';
  };

  /* Document card (Entity Locker) */
  ui.docStatusChips = function (d) {
    var stKind = { issued: 'ok', verified: 'info', self: 'idle', rejected: 'bad', superseded: 'idle' }[d.status] || 'idle';
    var stLabel = { issued: 'Issued', verified: 'Verified', self: 'Self-declared', rejected: 'Rejected', superseded: 'Replaced by renewal' }[d.status] || d.status;
    if (d.status === 'superseded') return ui.chip(stLabel, 'idle', 'history');
    var exp = '';
    if (d.expiry) {
      var days = O.clock.workingDaysBetween(O.store.today(), d.expiry);
      var past = O.parseDate(d.expiry) < O.parseDate(O.store.today());
      exp = past ? ui.chip('Expired ' + O.fmt.date(d.expiry), 'bad', 'calendar-x')
        : days <= 60 ? ui.chip('Expires ' + O.fmt.date(d.expiry), 'warn', 'calendar-clock')
        : '<span class="chip chip-outline">' + icon('calendar') + 'Valid to ' + O.fmt.date(d.expiry) + '</span>';
    }
    return ui.chip(stLabel, stKind, d.status === 'issued' ? 'shield-check' : null) + exp;
  };

  ui.docCard = function (d, opts) {
    opts = opts || {};
    return '<div class="doc-card"' + (d.id ? ' data-doc="' + esc(d.id) + '"' : '') + '>' +
      '<span class="d-icon">' + icon(d.status === 'issued' ? 'file-badge' : 'file-text') + '</span>' +
      '<div class="grow"><div class="d-title">' + esc(d.title) + '</div>' +
      '<div class="d-meta">' + esc(d.issuer || '') + (d.number ? ' · No. ' + esc(d.number) : '') + (d.issued ? ' · ' + O.fmt.date(d.issued) : '') + '</div>' +
      '<div class="d-chips">' + ui.docStatusChips(d) + '</div></div>' +
      (opts.actions === false ? '' : '<div class="d-actions"><button class="btn-icon" title="View">' + icon('eye') + '</button><button class="btn-icon" title="Share">' + icon('share-2') + '</button></div>') +
      '</div>';
  };

  /* KPI tile. spark: array of numbers (rendered by mountSparks) */
  ui.kpi = function (k) {
    return '<div class="card kpi">' +
      '<span class="k-label">' + (k.icon ? icon(k.icon, 'ic-sm') : '') + esc(k.label) + '</span>' +
      '<span class="k-value">' + esc(k.value) + '</span>' +
      (k.delta ? '<span class="k-delta ' + (k.delta.charAt(0) === '-' ? 'down' : 'up') + '">' + esc(k.delta) + '</span>' : '') +
      (k.sub ? '<span class="k-sub">' + esc(k.sub) + '</span>' : '') +
      (k.spark ? '<div class="k-spark" data-spark="' + esc(JSON.stringify(k.spark)) + '" data-color="' + esc(k.color || '') + '"></div>' : '') +
      '</div>';
  };
  ui.mountSparks = function (root) {
    O.$$('[data-spark]', root).forEach(function (el) {
      O.charts.make(el, O.charts.spark(JSON.parse(el.getAttribute('data-spark')), el.getAttribute('data-color') || undefined));
    });
  };

  /* Table. columns: [{key, label, render(row), num, sort}] ; opts: {rowLink(row), id, empty} */
  ui.table = function (columns, rows, opts) {
    opts = opts || {};
    if (!rows.length) return ui.empty({ icon: 'inbox', title: opts.emptyTitle || 'Nothing here yet', text: opts.empty || '' });
    var head = columns.map(function (c) { return '<th class="' + (c.num ? 'num ' : '') + (c.sort !== false ? 'sortable' : '') + '" data-sort="' + esc(c.key) + '">' + esc(c.label) + '</th>'; }).join('');
    var body = rows.map(function (r) {
      var link = opts.rowLink ? opts.rowLink(r) : '';
      return '<tr' + (link ? ' class="clickable" data-href="' + esc(link) + '"' : '') + '>' + columns.map(function (c) {
        return '<td class="' + (c.num ? 'num' : '') + '">' + (c.render ? c.render(r) : esc(r[c.key])) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<div class="table-wrap"><table class="table"' + (opts.id ? ' id="' + esc(opts.id) + '"' : '') + '><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>';
  };

  /* Vertical stepper. steps: [{label, state: done|current|todo|error}] */
  ui.stepper = function (steps) {
    return '<nav class="stepper">' + steps.map(function (s, i) {
      return '<div class="st ' + (s.state || '') + '"' + (s.href ? ' data-href="' + esc(s.href) + '" style="cursor:pointer"' : '') + '><span class="st-dot">' + (s.state === 'done' ? icon('check', 'ic-sm') : (i + 1)) + '</span>' + esc(s.label) + '</div>';
    }).join('') + '</nav>';
  };
  ui.hstepper = function (steps) {
    return '<div class="hstepper">' + steps.map(function (s, i) {
      return '<div class="hs ' + (s.state || '') + '"><span class="hs-dot">' + (s.state === 'done' ? icon('check', 'ic-sm') : (i + 1)) + '</span><span class="nowrap">' + esc(s.label) + '</span></div>';
    }).join('') + '</div>';
  };

  ui.tabs = function (items, active) {
    return '<div class="tabs">' + items.map(function (t) {
      return '<button data-tab="' + esc(t.key) + '" class="' + (t.key === active ? 'active' : '') + '">' + (t.icon ? icon(t.icon, 'ic-sm') + ' ' : '') + esc(t.label) + (t.count != null ? ' <span class="badge-count" style="background:var(--blue-100);color:var(--blue-800)">' + t.count + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  };

  ui.breadcrumbs = function (items) {
    return '<nav class="breadcrumbs">' + items.map(function (b, i) {
      var last = i === items.length - 1;
      return (b.href && !last ? '<a href="' + esc(b.href) + '">' + esc(b.label) + '</a>' : '<span>' + esc(b.label) + '</span>') + (last ? '' : icon('chevron-right', 'ic-sm'));
    }).join('') + '</nav>';
  };

  ui.empty = function (o) {
    return '<div class="state' + (o.error ? ' error' : '') + '"><span class="s-icon">' + icon(o.icon || 'inbox') + '</span>' +
      '<h4>' + esc(o.title || '') + '</h4>' + (o.text ? '<p>' + esc(o.text) + '</p>' : '') + (o.action || '') + '</div>';
  };
  ui.loading = function (lines) {
    var out = '<div class="col" style="padding:8px 0">';
    for (var i = 0; i < (lines || 4); i++) out += '<div class="skeleton" style="width:' + (90 - i * 12) + '%"></div>';
    return out + '</div>';
  };

  ui.alert = function (kind, title, text, ic) {
    var icons = { info: 'info', ok: 'circle-check', warn: 'triangle-alert', bad: 'octagon-alert' };
    return '<div class="alert alert-' + kind + '">' + icon(ic || icons[kind]) + '<div>' + (title ? '<b>' + esc(title) + '</b>' : '') + (text ? '<span>' + text + '</span>' : '') + '</div></div>';
  };

  ui.avatar = function (name, color) {
    return '<span class="avatar"' + (color ? ' style="background:' + color + ';color:#fff"' : '') + '>' + esc(O.initials(name)) + '</span>';
  };

  /* Small tags */
  ui.sourceTag = function (src) { return '<span class="tag tag-src" title="Prefilled — you do not need to type this">' + icon('link', 'ic-sm') + 'from ' + esc(src) + '</span>'; };
  ui.simTag = function () { return '<span class="tag tag-sim">' + icon('flask-conical', 'ic-sm') + 'Simulated</span>'; };
  ui.todoTag = function (id) { return '<span class="tag tag-todo" title="Placeholder — content to be supplied (' + esc(id) + ')">' + icon('pencil-line', 'ic-sm') + 'Content to be supplied</span>'; };
  ui.lorem = function (n) {
    var L = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.';
    return L.split(' ').slice(0, n || 30).join(' ') + '.';
  };

  /* ---------- Overlays ---------- */
  ui.modal = function (o) {
    var back = document.createElement('div');
    back.className = 'modal-backdrop';
    back.innerHTML = '<div class="modal ' + (o.size || '') + '" role="dialog"><div class="modal-head"><h3>' + esc(o.title || '') + '</h3>' +
      '<button class="btn-icon" data-close title="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' + (o.body || '') + '</div>' + (o.foot ? '<div class="modal-foot">' + o.foot + '</div>' : '') + '</div>';
    function close() { back.remove(); document.removeEventListener('keydown', onKey); if (o.onClose) o.onClose(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    back.addEventListener('click', function (e) { if (e.target === back || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    (o.container || document.body).appendChild(back);
    if (o.onOpen) o.onOpen(back);
    return { el: back, close: close };
  };

  ui.toast = function (title, text, kind) {
    var box = O.$('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; document.body.appendChild(box); }
    var icons = { ok: 'circle-check', warn: 'triangle-alert', bad: 'octagon-alert', info: 'info' };
    var t = document.createElement('div');
    t.className = 'toast ' + (kind || 'info');
    t.innerHTML = icon(icons[kind || 'info']) + '<div><b>' + esc(title) + '</b>' + (text ? '<span>' + esc(text) + '</span>' : '') + '</div>';
    box.appendChild(t);
    setTimeout(function () { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 300); }, 3800);
  };

  /* Certificate template with QR (locker, officer preview, iPad) */
  ui.certificate = function (doc, b) {
    return '<div class="cert"><div class="cert-top"><img src="assets/emblem.png" alt=""><div><div class="text-sm">नेपाल सरकार · Government of Nepal</div><b>' + esc(doc.issuer) + '</b></div>' +
      '<div class="cert-qr">' + O.qrSvg('http://localhost:8090/index.html#/verify?no=' + encodeURIComponent(doc.number)) + '<span>Scan to verify</span></div></div>' +
      '<h3 class="cert-title">' + esc(doc.title) + '</h3><p class="text-center">This is to certify that</p><p class="cert-name">' + esc(b ? b.name : '') + '</p>' +
      (b && b.nameNe ? '<p class="text-center ne">' + esc(b.nameNe) + '</p>' : '') +
      '<dl class="kv" style="max-width:420px;margin:12px auto"><dt>Number</dt><dd>' + esc(doc.number) + '</dd><dt>Date of issue</dt><dd>' + O.fmt.date(doc.issued) + ' (' + esc(O.fmt.bs(doc.issued)) + ' BS)</dd>' + (doc.expiry ? '<dt>Valid until</dt><dd>' + O.fmt.date(doc.expiry) + '</dd>' : '') + '</dl>' +
      '<div class="cert-sign"><div>' + icon('signature', 'ic-lg') + '<br><b>Digitally signed</b><br><span class="text-xs">' + esc(doc.issuer) + '</span></div><div class="text-xs text-muted">Issued through the NSWIIF<br>Verify at localhost:8090/#/verify · demonstration</div></div></div>';
  };


  O.ui = ui;

  /* Generic delegated behaviours */
  document.addEventListener('click', function (e) {
    var row = e.target.closest('tr[data-href], [data-href]');
    var blocker = e.target.closest('a, button, input, select, label, textarea');
    if (row && (!blocker || blocker === row || !row.contains(blocker))) {
      var href = row.getAttribute('data-href');
      if (/^[a-z]+\.html/.test(href)) location.href = href; else location.hash = href.replace(/^#/, '');
    }
    var fs = e.target.closest('[data-fontsize]');
    if (fs) O.fontsize.set(fs.getAttribute('data-fontsize'));
    var lg = e.target.closest('[data-lang]');
    if (lg) O.i18n.set(lg.getAttribute('data-lang'));
    var vt = e.target.closest('[data-view][data-for]');
    if (vt) {
      var vid = vt.getAttribute('data-for'), tbl = vt.getAttribute('data-view') === 'table';
      var c = document.getElementById(vid), tb = document.querySelector('[data-table-for="' + vid + '"]');
      if (c) c.classList.toggle('hidden', tbl);
      if (tb) tb.classList.toggle('hidden', !tbl);
      O.$$('[data-for="' + vid + '"]').forEach(function (b) { b.classList.toggle('on', b === vt); });
      if (!tbl && O.charts) setTimeout(O.charts.resizeAll, 30);
    }
    var th = e.target.closest('th.sortable');
    if (th) sortTable(th);
  });

  function sortTable(th) {
    var table = th.closest('table'), idx = Array.prototype.indexOf.call(th.parentNode.children, th);
    var dir = th.getAttribute('data-dir') === 'asc' ? 'desc' : 'asc';
    O.$$('th', table).forEach(function (h) { h.removeAttribute('data-dir'); });
    th.setAttribute('data-dir', dir);
    var rows = O.$$('tbody tr', table);
    rows.sort(function (a, b) {
      var x = a.children[idx].innerText.trim(), y = b.children[idx].innerText.trim();
      var nx = parseFloat(x.replace(/[^0-9.\-]/g, '')), ny = parseFloat(y.replace(/[^0-9.\-]/g, ''));
      var r = (!isNaN(nx) && !isNaN(ny)) ? nx - ny : x.localeCompare(y);
      return dir === 'asc' ? r : -r;
    });
    rows.forEach(function (r) { r.parentNode.appendChild(r); });
  }
})(window.OSSC);
