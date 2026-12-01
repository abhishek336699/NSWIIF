/* =====================================================================
   Journey D — grievances (M13) and journey F hand-over
   M13-01 Raise a grievance · M13-02 Tracker · M13-03 Escalation timeline
   M13-05 Closure and feedback (investor)
   M13-04 Helpdesk console (grievance officers / Invest Nepal): one queue for
          phone, chat, email, WhatsApp, walk-in and portal; handed-over
          chats with history; knowledge base.
   Levels (SoP Ch. 8): L1 Grievance Redressal Cell 5 d → L2 NSWIIF
   Management Committee 15 d → L3 ICC (IBN CEO) 30 d. Auto-escalation
   runs when demo time passes a deadline.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };
  var GST = { received: ['Received', 'info'], in_review: ['In review', 'info'], escalated: ['Escalated', 'bad'], resolved: ['Resolved', 'ok'], closed: ['Closed', 'ok'], reopened: ['Reopened', 'warn'] };
  function gchip(g) { var x = GST[g.status] || [g.status, 'idle']; return ui.chip(x[0], x[1]); }
  function lvl(g) { return '<span class="lvl l' + g.level + '">L' + g.level + '</span>'; }
  function timeLeft(s, g) {
    if (['resolved', 'closed'].indexOf(g.status) > -1) return '<span class="text-muted">—</span>';
    var d = O.clock.workingDaysBetween(s.meta.today, g.deadline), past = O.parseDate(g.deadline) < O.parseDate(s.meta.today);
    return past ? ui.chip('Overdue', 'bad', 'siren') : ui.chip(d + ' working day' + (d === 1 ? '' : 's') + ' left', d <= 1 ? 'warn' : 'idle', 'hourglass');
  }
  function who(s, id) { var u = s.users.find(function (x) { return x.id === id; }); return u ? u.name : id === 'system' ? 'System' : id; }

  /* ---------------- M13-01 Raise ---------------- */
  O.screen({
    id: 'M13-01', route: '/M13-01', area: 'investor', roles: ['investor'], title: 'Raise a grievance', keep: true,
    render: function (ctx) {
      var s = ctx.state, apps = E().appsFor(s, ctx.persona);
      /* Prepared by NSWIIF AI from the chat (spec §5.3) — registered only when the investor submits */
      var dr = ctx.query.from === 'chat' ? s.session.grievanceDraft : null;
      var selCat = dr ? dr.category : 'Delay in a decision', selApp = dr ? dr.appId : 'NSWIIF-2026-004902';
      var desc = dr ? dr.description : 'My application to amend our industry registration (change of ownership) has been "Submitted" for a long time and nobody has picked it up. We need the amendment for a bank loan.';
      return O.shell.wsHead('Raise a grievance', 'Tell us what went wrong. You get an acknowledgement within 24 hours, and the grievance moves up automatically if it is not solved in time.', null, [{ label: 'Grievances', href: '#/M13-02' }, { label: 'New' }]) +
        (dr ? ui.alert('info', 'Prepared by NSWIIF AI from your conversation', 'Check the category, application and description, then press Submit. Nothing has been registered yet.', 'sparkles') + '<div class="mt-4"></div>' : '') +
        '<div class="grid" style="grid-template-columns:minmax(0,1.5fr) minmax(280px,1fr);align-items:start"><div class="card card-pad">' +
        '<div class="field"><label>What is it about? <span class="req">*</span></label><div class="option-grid">' + [['Delay in a decision', 'timer'], ['Conduct of an official', 'user-x'], ['System or portal problem', 'monitor-x'], ['Policy or legal issue', 'scale']].map(function (c) {
          return '<button class="option' + (c[0] === selCat ? ' selected' : '') + '" data-cat="' + c[0] + '">' + icon(c[1]) + '<span><span class="o-title">' + c[0] + '</span></span></button>';
        }).join('') + '</div></div>' +
        '<div class="field"><label>Related application</label><select class="select" data-app><option value="">Not about a specific application</option>' + apps.map(function (a) { return '<option value="' + a.id + '"' + (a.id === selApp ? ' selected' : '') + '>' + a.id + ' — ' + esc(O.service(a.serviceId).name) + ' (' + O.workflow.status(a.status).label + ')</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label>Describe the problem <span class="req">*</span></label><textarea class="textarea" data-desc rows="5">' + esc(desc) + '</textarea></div>' +
        '<div class="field"><label>How urgent is it for you?</label><select class="select" data-pri><option>Normal</option><option selected>High</option><option>Urgent</option></select><span class="help">Officers may change the priority; changes are recorded.</span></div>' +
        '<div class="field"><label>Attachments</label><button class="btn btn-secondary btn-sm" data-attach>' + icon('paperclip', 'ic-sm') + 'Attach from Entity Locker</button> <span class="text-sm text-muted" data-attached></span></div>' +
        '<button class="btn btn-primary btn-lg" data-submit>' + icon('send') + 'Submit grievance</button></div>' +
        '<div class="col gap-4"><div class="help-panel"><h5>' + icon('route') + ' How it goes up the line</h5>' + ladderMini() + '</div><div class="card card-pad text-sm">' + icon('info', 'ic-sm') + ' A grievance is separate from general feedback and from helpdesk questions. For quick help, ask the assistant.</div></div></div>';
    },
    mount: function (ctx, root) {
      var dr0 = ctx.query.from === 'chat' ? O.store.get().session.grievanceDraft : null, cat = dr0 ? dr0.category : 'Delay in a decision';
      O.on(root, 'click', '[data-cat]', function (e, el) { cat = el.getAttribute('data-cat'); O.$$('[data-cat]', root).forEach(function (b) { b.classList.toggle('selected', b === el); }); });
      O.on(root, 'click', '[data-attach]', function () { O.$('[data-attached]', root).textContent = '1 document attached (application acknowledgement)'; });
      O.on(root, 'click', '[data-submit]', function () {
        var desc = O.$('[data-desc]', root).value.trim(); if (!desc) { ui.toast('Describe the problem', '', 'warn'); return; }
        var gr;
        O.store.update(function (s) { gr = E().raiseGrievance(s, ctx.persona, { category: cat, appId: O.$('[data-app]', root).value || null, description: desc, priority: O.$('[data-pri]', root).value, source: dr0 ? 'NSWIIF AI chat' : 'Portal', chatKey: dr0 ? dr0.chatKey : null });
          if (dr0) { gr.history[0].text = 'Grievance filed by the investor from the NSWIIF AI chat (intent detected; investor confirmed)'; s.session.grievanceDraft = null; var ch = (s.chats || {})[dr0.chatKey]; if (ch) ch.messages.push({ id: O.uid('m'), from: 'system', text: 'Grievance ' + gr.id + ' registered. You can track it under Grievances.', at: O.store.now() }); } }, { action: 'Grievance filed' });
        ui.toast('Grievance ' + gr.id + ' received', 'Acknowledgement within 24 hours.', 'ok');
        O.go('/M13-03/' + gr.id);
      });
    }
  });
  function ladderMini(cur) {
    return '<ol class="ladder">' + [1, 2, 3].map(function (n) { var L = O.engine.GRIEVANCE_LEVELS[n]; return '<li class="' + (cur === n ? 'cur' : cur > n ? 'past' : '') + '"><span class="lvl l' + n + '">L' + n + '</span><span><b>' + esc(L.body) + '</b><br><span class="text-xs text-muted">' + L.kind + ' · within ' + L.days + ' working days</span></span></li>'; }).join('') + '</ol>';
  }

  /* ---------------- M13-02 Tracker ---------------- */
  O.screen({
    id: 'M13-02', route: '/M13-02', aliases: ['/grievances'], area: 'investor', roles: ['investor'], title: 'Grievances',
    render: function (ctx) {
      var s = ctx.state, list = s.grievances.filter(function (g) { return g.userId === ctx.persona.id; });
      return O.shell.wsHead('My grievances', 'Track each grievance, its level and the time left before it moves up.', '<a class="btn btn-primary" href="#/M13-01">' + icon('plus') + 'Raise a grievance</a>', [{ label: 'Dashboard', href: '#/M9-01' }, { label: 'Grievances' }]) +
        '<div class="card">' + ui.table([{ key: 'id', label: 'ID', render: function (g) { return '<b>' + g.id + '</b>'; } }, { key: 'c', label: 'Category', render: function (g) { return esc(g.category); } },
          { key: 'a', label: 'Application', render: function (g) { return g.appId || '—'; } }, { key: 'st', label: 'Status', render: gchip }, { key: 'l', label: 'Level', render: lvl }, { key: 't', label: 'Time left', sort: false, render: function (g) { return timeLeft(s, g); } }],
          list, { rowLink: function (g) { return ['resolved', 'closed'].indexOf(g.status) > -1 ? '#/M13-05/' + g.id : '#/M13-03/' + g.id; }, emptyTitle: 'No grievances', empty: 'We hope it stays that way.' }) + '</div>';
    }
  });

  /* ---------------- M13-03 Escalation timeline ---------------- */
  O.screen({
    id: 'M13-03', route: '/M13-03/:id', area: 'investor', roles: ['investor', 'manager'], title: 'Grievance',
    render: function (ctx) {
      var s = ctx.state, g = s.grievances.find(function (x) { return x.id === (ctx.params.id || ctx.params.rest); }) || s.grievances[0];
      if (!g) return ui.empty({ icon: 'megaphone', title: 'No grievance', action: '<a class="btn btn-primary" href="#/M13-01">Raise one</a>' });
      var L = E().GRIEVANCE_LEVELS[g.level];
      return O.shell.wsHead(g.id + ' · ' + g.category, (g.appId ? 'About ' + g.appId + ' · ' : '') + 'filed ' + O.fmt.dateTime(g.filedAt), gchip(g) + ' ' + lvl(g), [{ label: 'Grievances', href: '#/M13-02' }, { label: g.id }]) +
        (g.status === 'resolved' ? ui.alert('ok', 'Resolved', esc(g.resolution.note) + ' <a href="#/M13-05/' + g.id + '"><b>Rate the resolution</b></a>') : '') +
        '<div class="grid mt-4" style="grid-template-columns:minmax(0,1fr) minmax(300px,1fr);align-items:start"><div class="card card-pad"><h4>Escalation ladder</h4>' + ladderMini(g.level) +
          (['resolved', 'closed'].indexOf(g.status) === -1 ? '<div class="countdown">' + icon('hourglass') + '<div><b>Now with: ' + esc(L.body) + '</b><br>Deadline ' + O.fmt.date(g.deadline) + ' · ' + timeLeft(s, g) + '<br><span class="text-xs text-muted">If not resolved by then, it moves to level ' + Math.min(3, g.level + 1) + ' automatically.</span></div></div>' : '') + '</div>' +
        '<div class="card card-pad"><h4>What has happened</h4><ul class="timeline">' + g.history.slice().reverse().map(function (h, i) { return '<li class="' + (i ? 'done' : 'current') + '"><span class="tl-dot"></span><div class="tl-title"><span class="lvl l' + h.level + '">L' + h.level + '</span> ' + esc(h.text) + '</div><div class="tl-meta">' + O.fmt.dateTime(h.at) + ' · ' + esc(who(s, h.by)) + '</div></li>'; }).join('') + '</ul>' +
          '<details class="acc mt-2"><summary>Your description' + icon('chevron-down') + '</summary><div class="acc-body">' + esc(g.description) + '</div></details></div></div>';
    }
  });

  /* ---------------- M13-05 Closure and feedback ---------------- */
  O.screen({
    id: 'M13-05', route: '/M13-05/:id', area: 'investor', roles: ['investor'], title: 'Grievance resolution', keep: true,
    render: function (ctx) {
      var s = ctx.state, g = s.grievances.find(function (x) { return x.id === (ctx.params.id || ctx.params.rest); }) || s.grievances.find(function (x) { return x.status === 'resolved'; });
      if (!g || !g.resolution) return ui.empty({ icon: 'megaphone', title: 'Nothing to rate yet' });
      return O.shell.wsHead('Resolution of ' + g.id, esc(g.category), gchip(g), [{ label: 'Grievances', href: '#/M13-02' }, { label: g.id }]) +
        '<div class="card card-pad" style="max-width:760px"><h4>' + icon('circle-check') + ' Resolution note</h4><p>' + esc(g.resolution.note) + '</p><p class="text-xs text-muted">' + esc(who(s, g.resolution.by)) + ' · level ' + g.level + ' · ' + O.fmt.dateTime(g.resolution.at) + '</p><hr>' +
        (g.rating ? ui.alert('ok', 'Thank you for your feedback', 'You rated this ' + g.rating + '/5.' + (g.feedback ? ' "' + esc(g.feedback) + '"' : '')) :
          '<h4>Did this solve your problem?</h4><div class="stars" data-stars>' + [1, 2, 3, 4, 5].map(function (n) { return '<button data-star="' + n + '">' + icon('star') + '</button>'; }).join('') + '</div>' +
          '<div class="field mt-4"><label>Comments (optional)</label><textarea class="textarea" data-fb rows="2"></textarea></div><div class="row gap-2"><button class="btn btn-primary" data-rate>' + icon('send') + 'Submit feedback</button><button class="btn btn-secondary" data-reopen>' + icon('rotate-ccw') + 'Not solved — reopen</button></div>') + '</div>';
    },
    mount: function (ctx, root) {
      var s0 = O.store.get(), g0 = s0.grievances.find(function (x) { return x.id === (ctx.params.id || ctx.params.rest); }) || s0.grievances.find(function (x) { return x.status === 'resolved'; }); if (!g0) return;
      var star = 0;
      O.on(root, 'click', '[data-star]', function (e, el) { star = +el.getAttribute('data-star'); O.$$('[data-star]', root).forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-star') <= star); }); });
      O.on(root, 'click', '[data-rate]', function () {
        if (!star) { ui.toast('Choose a rating', '', 'warn'); return; }
        O.store.update(function (s) { var g = s.grievances.find(function (x) { return x.id === g0.id; }); g.rating = star; g.feedback = O.$('[data-fb]', root).value; g.status = 'closed'; g.history.push({ at: O.store.now(), level: g.level, by: ctx.persona.id, text: 'Closed — investor rated ' + star + '/5' }); }, { action: 'Grievance rated', target: g0.id });
        O.router.refresh();
      });
      O.on(root, 'click', '[data-reopen]', function () {
        O.store.update(function (s) { var g = s.grievances.find(function (x) { return x.id === g0.id; }); g.status = 'reopened'; g.deadline = O.clock.addWorkingDays(s.meta.today, 5); g.history.push({ at: O.store.now(), level: g.level, by: ctx.persona.id, text: 'Reopened by the investor: ' + (O.$('[data-fb]', root).value || 'not solved') }); }, { action: 'Grievance reopened', target: g0.id });
        O.go('/M13-03/' + g0.id);
      });
    }
  });

  /* ---------------- M13-04 Helpdesk console ---------------- */
  var CH = { phone: 'phone', chat: 'message-square', email: 'mail', whatsapp: 'message-circle', walkin: 'footprints', portal: 'globe' };
  var KB = [['How long does company registration take?', '3–5 working days through the NSWIIF (SoP Ch. 5).'], ['Investor says the clock is wrong', 'Check pauses in the case timeline: the clock pauses while a query is open.'], ['Escalation levels', 'L1 GRC 5 days → L2 NSWIIF Management Committee 15 days → L3 ICC (CEO) 30 days.'], ['Work permit documents', 'IBN letter, employer request, contract, passport, certificates, insurance, employer tax registration.']];
  O.screen({
    id: 'M13-04', route: '/M13-04', area: 'agency', roles: ['manager'], title: 'Helpdesk console',
    render: function (ctx) {
      var s = ctx.state, f = ctx.query.f || 'open';
      var items = s.grievances.map(function (g) { return { id: g.id, kind: 'grievance', channel: g.source === 'NSWIIF AI chat' ? 'chat' : 'portal', title: g.category + (g.source === 'NSWIIF AI chat' ? ' (from NSWIIF AI chat)' : ''), who: who(s, g.userId), at: g.filedAt, open: ['resolved', 'closed'].indexOf(g.status) === -1, g: g }; })
        .concat((s.tickets || []).map(function (t) { return { id: t.id, kind: 'ticket', channel: t.channel, title: t.subject, who: t.name, at: t.at, open: t.status !== 'closed', t: t }; }))
        .filter(function (x) { return f === 'all' || (f === 'open' ? x.open : !x.open); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
      var sel = ctx.query.open || (items[0] || {}).id;
      var cur = items.find(function (x) { return x.id === sel; }) || (s.grievances.find(function (g) { return g.id === sel; }) && { kind: 'grievance', g: s.grievances.find(function (g) { return g.id === sel; }) });
      var counts = {}; Object.keys(CH).forEach(function (k) { counts[k] = (s.tickets || []).filter(function (t) { return t.channel === k && t.status !== 'closed'; }).length; }); counts.portal += s.grievances.filter(function (g) { return ['resolved', 'closed'].indexOf(g.status) === -1; }).length;
      var detail = '';
      if (cur && cur.kind === 'grievance') {
        var g = cur.g, L = E().GRIEVANCE_LEVELS[g.level];
        detail = '<div class="card-head"><div><h3>' + g.id + ' ' + lvl(g) + '</h3><span class="text-sm text-muted">' + esc(g.category) + (g.source ? ' · via ' + esc(g.source) : '') + ' · ' + esc(who(s, g.userId)) + (g.appId ? ' · <a href="#/M11-03/' + g.appId + '">' + g.appId + '</a>' : '') + '</span></div>' + gchip(g) + '</div><div class="card-body">' +
          '<div class="countdown">' + icon('hourglass') + '<div><b>' + esc(L.body) + '</b><br>Deadline ' + O.fmt.date(g.deadline) + ' · ' + timeLeft(s, g) + '</div></div>' +
          '<p class="mt-4">' + esc(g.description) + '</p><ul class="timeline">' + g.history.slice().reverse().map(function (h) { return '<li class="done"><span class="tl-dot"></span><div class="tl-title"><span class="lvl l' + h.level + '">L' + h.level + '</span> ' + esc(h.text) + '</div><div class="tl-meta">' + O.fmt.dateTime(h.at) + ' · ' + esc(who(s, h.by)) + '</div></li>'; }).join('') + '</ul>' +
          (['resolved', 'closed'].indexOf(g.status) === -1 ? '<div class="field"><label>Note / response</label><textarea class="textarea" data-note rows="3">' + (g.level >= 2 ? 'The Department of Industry has picked up the amendment application and approved it today. The amended certificate is in your Entity Locker.' : 'We have asked the Department of Industry desk for the status of the application.') + '</textarea></div>' +
            '<div class="row row-wrap gap-2">' + (g.status === 'received' ? '<button class="btn btn-secondary" data-g="ack">' + icon('check') + 'Acknowledge</button>' : '') + '<button class="btn btn-secondary" data-g="note">' + icon('message-square-plus') + 'Add note</button><button class="btn btn-danger" data-g="escalate"' + (g.level >= 3 ? ' disabled' : '') + '>' + icon('arrow-up') + 'Escalate</button><button class="btn btn-success" data-g="resolve">' + icon('circle-check') + 'Resolve</button></div>' : '') + '</div>';
      } else if (cur && cur.kind === 'ticket') {
        var t = cur.t;
        detail = '<div class="card-head"><div><h3>' + t.id + '</h3><span class="text-sm text-muted">' + icon(CH[t.channel], 'ic-sm') + ' ' + t.channel + ' · ' + esc(t.name) + ' · ' + O.fmt.dateTime(t.at) + '</span></div>' + ui.chip(t.status === 'closed' ? 'Closed' : 'Open', t.status === 'closed' ? 'ok' : 'info') + '</div><div class="card-body">' +
          (t.channel === 'chat' ? '<p class="text-sm text-muted">' + icon('bot', 'ic-sm') + ' Handed over by the AI assistant with the full conversation:</p>' : '') +
          '<div class="chat-hist">' + t.history.map(function (m) { return '<div class="msg ' + (m.from === 'user' ? 'me' : 'off') + '"><b>' + (m.from === 'user' ? esc(t.name) : m.from === 'agent' ? 'Agent' : m.from === 'bot' ? 'AI assistant' : 'System') + '</b> <span class="text-xs text-muted">' + O.fmt.dateTime(m.at) + '</span><p class="mb-0">' + esc(m.text) + '</p></div>'; }).join('') + '</div>' +
          (t.status !== 'closed' ? '<div class="field mt-4"><label>Reply as ' + esc(ctx.persona.name) + '</label><textarea class="textarea" data-reply rows="2">Namaste, I am Puja from the NSWIIF helpdesk. I can see the Department of Industry asked for your audited statements and tax clearance — once you upload them in the query thread the clock restarts. Shall I note an extension request?</textarea></div><div class="row gap-2"><button class="btn btn-primary" data-t="reply">' + icon('send') + 'Send</button><button class="btn btn-secondary" data-t="close">' + icon('circle-check') + 'Close ticket</button><button class="btn btn-ghost" data-t="grv">' + icon('megaphone') + 'Convert to grievance</button></div>' : '') + '</div>';
      } else detail = ui.empty({ icon: 'inbox', title: 'Select an item' });
      return O.shell.wsHead('Helpdesk console', 'One queue for every channel. Handed-over chats arrive with their history.', null, [{ label: 'Officer home', href: '#/M11-01' }, { label: 'Helpdesk' }]) +
        '<div class="row row-wrap gap-2 mb-4">' + Object.keys(CH).map(function (k) { return '<span class="chip chip-outline">' + icon(CH[k], 'ic-sm') + ' ' + { phone: 'Phone', chat: 'Chat', email: 'Email', whatsapp: 'WhatsApp', walkin: 'Walk-in', portal: 'Portal / grievance' }[k] + ' <b>' + counts[k] + '</b></span>'; }).join('') + '</div>' +
        '<div class="hd"><div class="card hd-list"><div class="tabs">' + [['open', 'Open'], ['done', 'Closed'], ['all', 'All']].map(function (x) { return '<a href="#/M13-04?f=' + x[0] + '" class="' + (f === x[0] ? 'active' : '') + '">' + x[1] + '</a>'; }).join('') + '</div>' +
          items.map(function (x) { return '<a class="hd-item' + (x.id === sel ? ' active' : '') + '" href="#/M13-04?f=' + f + '&open=' + x.id + '"><span class="hd-ch">' + icon(CH[x.channel]) + '</span><span class="grow"><b>' + x.id + '</b>' + (x.g ? ' ' + lvl(x.g) : '') + '<br><span class="text-sm">' + esc(x.title.slice(0, 60)) + '</span><br><span class="text-xs text-muted">' + esc(x.who) + ' · ' + O.fmt.dateTime(x.at) + '</span></span>' + (x.g ? timeLeft(s, x.g) : '') + '</a>'; }).join('') + '</div>' +
          '<div class="card">' + detail + '</div>' +
          '<div class="card card-pad hd-kb"><h4>' + icon('book-open') + ' Knowledge base</h4><input class="input" placeholder="Search answers…" data-kbq>' + KB.map(function (k) { return '<details class="acc mt-2" data-kb="' + esc(k[0].toLowerCase()) + '"><summary>' + esc(k[0]) + icon('chevron-down') + '</summary><div class="acc-body text-sm">' + esc(k[1]) + '</div></details>'; }).join('') + '</div></div>';
    },
    mount: function (ctx, root) {
      var sel = ctx.query.open;
      O.on(root, 'click', '[data-g]', function (e, el) {
        var act = el.getAttribute('data-g'), note = (O.$('[data-note]', root) || {}).value || '';
        O.store.update(function (s) { var g = s.grievances.find(function (x) { return x.id === sel; }) || s.grievances[0]; E().grievanceAct(s, g, act, ctx.persona.id, note); }, { action: 'Grievance ' + act, target: sel });
        ui.toast({ ack: 'Acknowledged', note: 'Note added', escalate: 'Escalated', resolve: 'Resolved — investor asked to rate' }[act], '', 'ok'); O.router.refresh();
      });
      O.on(root, 'click', '[data-t]', function (e, el) {
        var act = el.getAttribute('data-t');
        O.store.update(function (s) {
          var t = s.tickets.find(function (x) { return x.id === sel; }) || s.tickets[0];
          if (act === 'reply') O.chat.agentReply(s, t, O.$('[data-reply]', root).value, ctx.persona.name + ' (Helpdesk)');
          if (act === 'close') { t.status = 'closed'; t.history.push({ from: 'system', text: 'Ticket closed', at: O.store.now() }); }
          if (act === 'grv' && t.userId) { var u = s.users.find(function (x) { return x.id === t.userId; }); E().raiseGrievance(s, u, { category: 'Delay in a decision', description: t.subject, priority: 'Normal' }); t.status = 'closed'; }
        }, { action: 'Helpdesk ticket ' + act, target: sel });
        ui.toast(act === 'reply' ? 'Reply sent — the investor sees it in the chat window' : act === 'close' ? 'Ticket closed' : 'Converted to a grievance', '', 'ok'); O.router.refresh();
      });
      var q = O.$('[data-kbq]', root); if (q) q.addEventListener('input', function () { O.$$('[data-kb]', root).forEach(function (d) { d.style.display = d.getAttribute('data-kb').indexOf(q.value.toLowerCase()) > -1 ? '' : 'none'; }); });
    }
  });
})(window.OSSC);
