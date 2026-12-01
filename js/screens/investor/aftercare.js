/* =====================================================================
   Journey E — aftercare and renewals (M14) + expiry alerts (M6-05)
   M14-01 Compliance calendar (month and list views, reminders,
          add to phone calendar) · M14-02 One-click renewal (prefilled
          from the last licence → pay → submit) · M6-05 Expiry alerts
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };
  var KIND = { renewal: ['Renewal', 'warn', 'refresh-cw'], return: ['Return / report', 'info', 'file-text'], inspection: ['Inspection', 'purple', 'clipboard-check'] };

  function ics(items, biz) {
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NSWIIF demo//EN'];
    items.forEach(function (it, i) { var d = it.date.replace(/-/g, ''); lines.push('BEGIN:VEVENT', 'UID:nswiif-' + i + '-' + d + '@demo', 'DTSTART;VALUE=DATE:' + d, 'SUMMARY:' + it.title + ' (' + biz + ')', 'BEGIN:VALARM', 'TRIGGER:-P7D', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'END:VALARM', 'END:VEVENT'); });
    lines.push('END:VCALENDAR'); return lines.join('\r\n');
  }

  /* ---------------- M14-01 Compliance calendar ---------------- */
  O.screen({
    id: 'M14-01', route: '/M14-01', aliases: ['/calendar'], area: 'investor', roles: ['investor'], title: 'Compliance calendar',
    render: function (ctx) {
      var s = ctx.state, b = O.business(), view = ctx.query.view || 'list';
      var items = E().complianceItems(s, b.id), today = O.parseDate(s.meta.today);
      var row = function (it) {
        var k = KIND[it.kind], over = it.days < 0;
        return '<div class="cc-item' + (over ? ' over' : it.days <= 60 ? ' soon' : '') + '"><span class="cc-date"><b>' + O.parseDate(it.date).getDate() + '</b>' + O.fmt.date(it.date).split(' ').slice(1).join(' ') + '</span><span class="grow"><b>' + esc(it.title) + '</b><br><span class="text-xs text-muted">' + esc(it.agency) + '</span><div class="row gap-2 mt-2">' + ui.chip(k[0], k[1], k[2]) +
          '<span class="chip ' + (over ? 'chip-bad' : it.days <= 30 ? 'chip-warn' : 'chip-outline') + '">' + icon('bell', 'ic-sm') + (over ? 'Overdue by ' + (-it.days) + ' days' : 'In ' + it.days + ' days') + '</span></div></span>' +
          (it.kind === 'renewal' ? '<a class="btn btn-primary btn-sm" href="#/M14-02/' + it.docId + '">' + icon('refresh-cw', 'ic-sm') + 'Renew</a>' : it.kind === 'inspection' ? '<a class="btn btn-secondary btn-sm" href="#/inspection/' + it.inspId + '">Open</a>' : '<button class="btn btn-secondary btn-sm" data-remind="' + esc(it.title) + '">' + icon('bell-plus', 'ic-sm') + 'Remind me</button>') + '</div>';
      };
      var body;
      if (view === 'month') {
        var months = [0, 1, 2].map(function (m) { return new Date(today.getFullYear(), today.getMonth() + m, 1); });
        body = '<div class="grid grid-3">' + months.map(function (first) {
          var start = new Date(first), cells = ''; start.setDate(1 - ((first.getDay() + 6) % 7));
          for (var i = 0; i < 42; i++) { var d = new Date(start); d.setDate(start.getDate() + i); var iso = O.isoDate(d); var ev = items.filter(function (x) { return x.date === iso; });
            cells += '<div class="mc' + (d.getMonth() !== first.getMonth() ? ' other' : '') + (iso === s.meta.today ? ' today' : '') + (ev.length ? ' has ' + ev[0].kind : '') + '" title="' + esc(ev.map(function (x) { return x.title; }).join('; ')) + '">' + d.getDate() + '</div>'; }
          return '<div class="card card-pad"><b>' + first.toLocaleString('en', { month: 'long', year: 'numeric' }) + '</b><div class="minical"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>' + cells + '</div></div>';
        }).join('') + '</div><div class="row gap-4 mt-2 text-xs">' + Object.keys(KIND).map(function (k) { return '<span><i class="cal-key ' + k + '"></i>' + KIND[k][0] + '</span>'; }).join('') + '</div><div class="card mt-4"><div class="card-body col gap-2">' + items.map(row).join('') + '</div></div>';
      } else body = '<div class="card"><div class="card-body col gap-2">' + (items.length ? items.map(row).join('') : ui.empty({ icon: 'calendar-check', title: 'Nothing due' })) + '</div></div>';
      return O.shell.wsHead('Compliance calendar', 'Renewals, returns, reports and inspections due for ' + esc(b.name) + '. Reminders come 90, 60 and 30 days before.', '<button class="btn btn-secondary" data-ics>' + icon('calendar-plus') + 'Add to phone calendar</button>', [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'Compliance calendar' }]) +
        '<div class="row gap-2 mb-4">' + ui.tabs([{ key: 'list', label: 'List', icon: 'list' }, { key: 'month', label: 'Month', icon: 'calendar-days' }], view).replace(/data-tab="([a-z]+)"/g, 'data-href="#/M14-01?view=$1"') + '</div>' + body;
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-remind]', function (e, el) { ui.toast('Reminder set', el.getAttribute('data-remind') + ' — by SMS and email 7 days before.', 'ok'); });
      O.on(root, 'click', '[data-ics]', function () {
        var s = O.store.get(), b = O.business();
        var blob = new Blob([ics(E().complianceItems(s, b.id), b.name)], { type: 'text/calendar' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'NSWIIF-compliance-calendar.ics'; document.body.appendChild(a); a.click(); a.remove();
        ui.toast('Calendar file downloaded', 'Open it on your phone to add all dates with reminders.', 'ok');
      });
    }
  });

  /* ---------------- M14-02 One-click renewal ---------------- */
  O.screen({
    id: 'M14-02', route: '/M14-02/:doc', area: 'investor', roles: ['investor'], title: 'Renew a licence', keep: true,
    render: function (ctx) {
      var s = ctx.state, d = E().doc(s, ctx.params.doc || ctx.params.rest) || s.documents.find(function (x) { return x.businessId === s.session.businessId && x.expiry && x.type === 'industry-reg'; });
      if (!d) return ui.empty({ icon: 'refresh-cw', title: 'Choose a licence to renew', action: '<a class="btn btn-primary" href="#/M14-01">Compliance calendar</a>' });
      var b = s.businesses.find(function (x) { return x.id === d.businessId; }), p = b.profile || {};
      var f = E().fees(['DOI-RENEW']);
      var pending = (s.drafts || []).find(function (x) { return x.renewalOf === d.id && x.status === 'submitted'; });
      if (pending) return O.shell.wsHead('Renewal submitted', esc(d.title)) + ui.alert('ok', 'Renewal already submitted', 'Application ' + pending.appIds[0] + '. <a href="#/M9-03/' + pending.appIds[0] + '">Track it</a>');
      var fields = [['Licence', d.title], ['Number', d.number], ['Valid until', O.fmt.date(d.expiry)], ['Business', b.name], ['Activity', b.activity], ['Capacity', p.capacity], ['Products', p.products], ['Location', b.location.municipality + ', ' + b.location.district], ['Employees', p.employees ? p.employees.nepali + ' Nepali' : '—']];
      return O.shell.wsHead('Renew: ' + d.title, 'Everything is filled in from your last licence. Confirm nothing has changed, pay, and submit — that\'s it.', null, [{ label: 'Compliance calendar', href: '#/M14-01' }, { label: 'Renewal' }]) +
        '<div class="grid" style="grid-template-columns:minmax(0,1.5fr) minmax(280px,1fr);align-items:start"><div class="card card-pad"><h4>Details from your last licence ' + ui.sourceTag('licence ' + d.number) + '</h4>' +
          '<div class="pf-grid">' + fields.map(function (x) { return '<div class="pf-field"><span class="pf-label">' + esc(x[0]) + '</span><span class="pf-value">' + esc(x[1] || '—') + '</span></div>'; }).join('') + '</div>' +
          '<div class="option-grid mt-5" style="grid-template-columns:1fr 1fr"><button class="option selected" data-ch="no">' + icon('circle-check') + '<span><span class="o-title">No changes</span><span class="o-sub">Renew as it is</span></span></button><button class="option" data-ch="yes">' + icon('pencil') + '<span><span class="o-title">Something changed</span><span class="o-sub">Capacity, ownership or location</span></span></button></div>' +
          '<div class="field mt-4 hidden" data-chbox><label>What changed?</label><textarea class="textarea" data-changes rows="3"></textarea><span class="help">Big changes (capacity, ownership, location) need an amendment application instead.</span></div>' +
          '<label class="check mt-4"><input type="checkbox" data-ok checked><span>I confirm the details above are still correct and the business has no unpaid taxes.</span></label></div>' +
        '<div class="card card-pad"><h4>Renewal fee</h4><dl class="kv"><dt>Renewal (DoI)</dt><dd>' + (f.total ? 'NPR ' + O.fmt.num(f.lines[0].amount) : 'No fee') + '</dd><dt><b>Total</b></dt><dd><b>' + (f.total ? 'NPR ' + O.fmt.num(f.total) : 'Nothing to pay') + '</b></dd></dl>' +
          '<p class="text-xs text-muted">' + icon('info', 'ic-sm') + ' Time standard: 5 working days (SoP). New validity: 1 year from the current expiry. <a href="#/disclaimer">Assumed</a></p>' +
          '<button class="btn btn-primary btn-block btn-lg mt-4" data-go>' + icon(f.total ? 'credit-card' : 'send') + (f.total ? 'Sign with OTP and pay' : 'Sign with OTP and submit') + '</button></div></div>';
    },
    mount: function (ctx, root) {
      var s0 = O.store.get(), d0 = E().doc(s0, ctx.params.doc || ctx.params.rest) || s0.documents.find(function (x) { return x.businessId === s0.session.businessId && x.expiry && x.type === 'industry-reg'; });
      if (!d0) return;
      O.on(root, 'click', '[data-ch]', function (e, el) { O.$$('[data-ch]', root).forEach(function (b) { b.classList.toggle('selected', b === el); }); O.$('[data-chbox]', root).classList.toggle('hidden', el.getAttribute('data-ch') === 'no'); });
      O.on(root, 'click', '[data-go]', function () {
        if (!O.$('[data-ok]', root).checked) { ui.toast('Please confirm the details', '', 'warn'); return; }
        O.simulate({ system: 'otp', steps: ['Sending OTP to your mobile…', 'OTP confirmed — renewal signed'], result: 'Signed' }).then(function () {
          var d;
          var free = !E().fees(['DOI-RENEW']).total;
          O.store.update(function (s) { d = E().startRenewal(s, E().doc(s, d0.id), (O.$('[data-changes]', root) || {}).value); if (free) E().submitDraft(s, d, 'No fee payable'); }, { action: 'Renewal ' + (free ? 'submitted' : 'started'), target: d0.id });
          O.go(free ? '/M7-08/' + d.id : '/M8-01/' + d.id);
        });
      });
    }
  });

  /* ---------------- M6-05 Expiry alerts ---------------- */
  O.screen({
    id: 'M6-05', route: '/M6-05', area: 'investor', roles: ['investor'], title: 'Expiry alerts',
    render: function (ctx) {
      var s = ctx.state, today = O.parseDate(s.meta.today);
      var docs = s.documents.filter(function (d) { return (ctx.persona.businesses || []).indexOf(d.businessId) > -1 && d.expiry && d.status !== 'superseded'; })
        .map(function (d) { return { d: d, days: Math.round((O.parseDate(d.expiry) - today) / 864e5) }; }).sort(function (a, b) { return a.days - b.days; });
      function band(title, f, kind) { var l = docs.filter(f); return '<div class="card"><div class="card-head"><h4>' + title + '</h4>' + ui.chip(String(l.length), kind) + '</div><div class="card-body col gap-2">' + (l.length ? l.map(function (x) { return '<div class="row gap-4">' + '<div class="grow">' + ui.docCard(x.d, { actions: false }) + '</div><a class="btn btn-primary btn-sm" href="#/M14-02/' + x.d.id + '">' + icon('refresh-cw', 'ic-sm') + 'Renew</a></div>'; }).join('') : '<p class="text-muted mb-0">None</p>') + '</div></div>'; }
      return O.shell.wsHead('Expiry alerts', 'Documents in your Entity Locker that expire soon.', null, [{ label: 'Entity Locker', href: '#/M6-01' }, { label: 'Expiry alerts' }]) +
        '<div class="col gap-4">' + band('Expired', function (x) { return x.days < 0; }, 'bad') + band('Within 30 days', function (x) { return x.days >= 0 && x.days <= 30; }, 'bad') + band('Within 60 days', function (x) { return x.days > 30 && x.days <= 60; }, 'warn') + band('Within 90 days', function (x) { return x.days > 60 && x.days <= 90; }, 'info') + '</div>';
    }
  });
})(window.OSSC);
