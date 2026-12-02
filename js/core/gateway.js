/* =====================================================================
   Green channel gateways (to-be, Dec 2026 — energy slide p.21)
   A green-channel business (b.greenChannel) deals with one front door,
   one case number and one shared clock. Its filings are grouped into
   5 gateways (O.data.HYDRO_GATEWAYS): Start, Site, Connect, Operate,
   Transfer — 9 front-door interactions instead of 39 touch points.
   E.gateway
     list / get / of(s, bizId, key)
     open(s, b, key)              gateway record (s.gateways[])
     interactions(s, bizId)       the investor's front-door interactions
     clock(s, gw)                 shared clock: day N of the SLA, paused days
     lanes(s, gw)                 one lane per agency or office (parallel)
     query / answer               one query pauses the clock (max 15 days)
     mark(s, gw, key, text)       a milestone of the green channel's fixed clock
     escalate(s, gw, note)        day 60 without a decision → L2 issue
   Each filing (E.submitDraft) of a green-channel business is counted here.
   ===================================================================== */
(function (O) {
  'use strict';
  var E = O.engine; if (!E) return;
  function GWS() { return (O.data && O.data.HYDRO_GATEWAYS) || []; }
  function def(key) { return GWS().find(function (g) { return g.key === key; }) || null; }
  function list(s) { return (s.gateways = s.gateways || []); }
  function biz(s, id) { return (s.businesses || []).find(function (b) { return b.id === id; }) || null; }
  function today(s) { return s.meta.today; }
  function dateOf(x) { return String(x || '').slice(0, 10); }
  /* when an application was decided (approved), from its timeline */
  function decidedOn(a) { if (!a || a.status !== 'approved') return null; var t = (a.timeline || []).filter(function (x) { return x.status === 'approved'; }).pop(); return t ? dateOf(t.at) : null; }

  var G = E.gateway = {
    defs: GWS, def: def,
    list: function (s, bizId) { return list(s).filter(function (g) { return !bizId || g.businessId === bizId; }); },
    get: function (s, id) { return list(s).find(function (g) { return g.id === id; }) || null; },
    of: function (s, bizId, key) { return list(s).find(function (g) { return g.businessId === bizId && g.key === key; }) || null; },
    open: function (s, b, key) {
      var g = G.of(s, b.id, key); if (g) return g;
      var d = def(key), c = E.caseOf(s, b.id);
      g = { id: 'GW-' + String(list(s).length + 1).padStart(3, '0'), businessId: b.id, caseId: c ? c.id : null, key: key, openedAt: today(s), sla: d.sla, slaServices: d.slaServices || d.services,
        appIds: [], filings: 0, interactions: [], pauses: [], marks: {}, query: null, history: [], rules: 'Rules in force on ' + O.fmt.date(today(s)) + ' apply to this gateway (pending files keep the rules at filing)' };
      list(s).push(g);
      if (key === 'start') {
        var plan = (s.plans || []).filter(function (p) { return p.businessId === b.id; }).pop();
        g.interactions.push({ n: 1, at: plan ? dateOf(plan.createdAt || plan.at) || today(s) : today(s), label: d.interactions[0], kind: 'plan' });
        g.filings = 1;
      }
      G.note(s, g, d.kicker + ' ' + d.label + ' opened — ' + d.slaText);
      return g;
    },
    note: function (s, g, text) { g.history.push({ at: O.store.now(), text: text }); },
    count: function (s, bizId) { return G.interactions(s, bizId).length; },
    interactions: function (s, bizId) {
      var out = []; G.list(s, bizId).forEach(function (g) { g.interactions.forEach(function (x) { out.push(Object.assign({ gateway: g.key }, x)); }); });
      return out.sort(function (a, b) { return a.n - b.n; });
    },
    /* a filing or an answer by the investor = one front-door interaction */
    interact: function (s, g, kind, label) {
      var d = def(g.key), n = G.count(s, g.businessId) + 1;
      var x = { n: n, at: today(s), label: label || d.interactions[Math.min(g.filings, d.interactions.length - 1)], kind: kind };
      g.interactions.push(x); g.filings++;
      G.note(s, g, 'Front-door interaction ' + n + ': ' + x.label);
      return x;
    },
    apps: function (s, g) { return g.appIds.map(function (id) { return E.app(s, id); }).filter(Boolean); },
    /* the shared clock of a gateway */
    clock: function (s, g) {
      var slaApps = G.apps(s, g).filter(function (a) { return g.slaServices.indexOf(a.serviceId) > -1; });
      var done = slaApps.length && slaApps.every(function (a) { return a.status === 'approved'; });
      var stop = done ? slaApps.map(decidedOn).filter(Boolean).sort().pop() : null, end = stop || today(s);
      var paused = 0; g.pauses.forEach(function (p) { paused += O.clock.workingDaysBetween(p.from, p.to || end); });
      var day = Math.max(0, O.clock.workingDaysBetween(g.openedAt, end) - paused), open = g.pauses.some(function (p) { return !p.to; });
      var state = !g.sla ? (done ? 'done' : 'online') : done ? (day <= g.sla ? 'done' : 'late') : open ? 'paused' : day > g.sla ? 'breach' : day >= g.sla * 0.8 ? 'warn' : 'ok';
      return { day: day, sla: g.sla, paused: paused, pausedNow: open, left: g.sla ? g.sla - day : null, done: !!done, stoppedAt: stop, state: state };
    },
    status: function (s, g) { var apps = G.apps(s, g); return apps.length && apps.every(function (a) { return a.status === 'approved'; }) ? 'done' : 'open'; },
    /* one lane per application: the agency's profile (online) or the office the Case Manager works with (offline) */
    lanes: function (s, g) {
      return G.apps(s, g).map(function (a) {
        var svc = O.service(a.serviceId) || {}, f = a.offline && E.offline ? E.offline.forApp(s, a.id, 'clearance')[0] : null, leg = f ? E.offline.leg(f) : null;
        return { app: a, svc: svc, offline: !!a.offline, file: f, who: f ? O.agency(leg.office).short : O.agency(a.agency).short, step: f ? (f.status === 'closed' ? 'Decision in the Entity Locker' : leg.act) : null,
          days: a.status === 'approved' ? O.clock.workingDaysBetween(dateOf(a.submittedAt) || g.openedAt, decidedOn(a) || today(s)) : O.clock.workingDaysBetween(dateOf(a.submittedAt) || g.openedAt, today(s)), limit: svc.standard || null };
      });
    },
    /* one query (green channel): the clock pauses until the investor answers, at most 15 days */
    query: function (s, g, o) {
      o = o || {};
      g.query = { from: o.from || 'MOFE', text: o.text, raisedAt: today(s), by: (O.persona() || {}).id, answer: null };
      g.pauses.push({ from: today(s), reason: 'Query from ' + O.agency(g.query.from).short });
      G.mark(s, g, 'query', 'Query from ' + O.agency(g.query.from).short + ': clock paused');
      var own = E.ownerOf(s, g.businessId);
      if (own) O.notify.add(s, { to: own.id, type: 'action', title: 'One query on your ' + def(g.key).label + ' gateway — clock paused', body: O.agency(g.query.from).short + ': ' + o.text, link: '#/gateways', channels: ['app', 'email'] });
      return g.query;
    },
    answer: function (s, g, text) {
      if (!g.query || g.query.answer) return null;
      g.query.answer = text; g.query.answeredAt = today(s);
      g.pauses.forEach(function (p) { if (!p.to) p.to = today(s); });
      var x = G.interact(s, g, 'answer', def(g.key).interactions[1] || 'Answer to the query');
      G.note(s, g, 'Query answered after ' + O.clock.workingDaysBetween(g.query.raisedAt, today(s)) + ' working days; the clock runs again');
      return x;
    },
    mark: function (s, g, key, text) { g.marks[key] = { at: today(s), day: G.clock(s, g).day, text: text }; G.note(s, g, text); },
    /* Day 60 without the decision: escalated automatically (Annex 6 ladder, straight to L2 for the green channel) */
    escalate: function (s, g, note) {
      var st = O.pm && O.pm.state(s); if (!st || g.issueId) return null;
      var prj = O.pm.list(s).find(function (p) { return p.biz === g.businessId; });
      var iss = { id: 'IS-4' + String(100 + st.issues.length), project: prj ? prj.id : null, biz: g.businessId, title: 'Green channel day ' + G.clock(s, g).day + ': Cabinet decision pending (' + (biz(s, g.businessId) || {}).name + ')', agency: 'OPMCM', level: 2, originLevel: 2,
        raised: today(s), impact: note || 'The green channel\'s fixed clock reached day 60 without the Cabinet decision on forest land and the buffer zone. Escalated automatically to the NSWIIF Head.', status: 'open', source: 'gateway', gatewayId: g.id };
      st.issues.push(iss); g.issueId = iss.id;
      G.mark(s, g, 'cabinet', 'Day ' + G.clock(s, g).day + ': no Cabinet decision — escalated automatically to L2 (' + iss.id + ')');
      return iss;
    }
  };

  /* Each filing of a green-channel business is grouped into its gateway and counted once */
  var submit = E.submitDraft;
  E.submitDraft = function (s, draft) {
    var r = submit.apply(this, arguments), b = biz(s, draft.businessId);
    if (!b || !b.greenChannel || !GWS().length) return r;
    GWS().forEach(function (d) {
      var mine = (r.apps || []).filter(function (a) { return d.services.indexOf(a.serviceId) > -1; }); if (!mine.length) return;
      var g = G.open(s, b, d.key);
      mine.forEach(function (a) { a.gateway = d.key; a.gatewayId = g.id; if (g.appIds.indexOf(a.id) === -1) g.appIds.push(a.id); });
      G.interact(s, g, 'filing');
      if (d.key === 'site' && !g.marks.filed) G.mark(s, g, 'filed', 'Day 0: filed with the EIA');
    });
    return r;
  };
})(window.OSSC);
