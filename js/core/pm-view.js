/* =====================================================================
   M15 project page sections shared by the web (M15-02) and the iPad
   (tablet M15-02): approvals pulled from linked cases, investment and jobs
   realised, documents, meeting notes (brief §5.2). Data: O.pm (js/data/projects.js).
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui;
  function pct(n) { return Math.max(0, Math.min(100, n)); }
  /* ---- Project page sections (brief §5.2) — shared with the iPad page via O.pmView ---- */
  function bar2(label, done, total, fmt) { var pc = total ? Math.round(done / total * 100) : 0; return '<div class="pm-meter"><div class="row row-between text-sm"><span>' + label + '</span><b>' + fmt(done) + ' <span class="text-muted" style="font-weight:400">of ' + fmt(total) + '</span></b></div><div class="pm-bar"><span class="act" style="width:' + pct(pc) + '%"></span></div><span class="text-xs text-muted">' + pc + '% realised</span></div>'; }
  function approvalsCard(s, p, inv) {
    var apps = O.pm.approvals(s, p), ok = apps.filter(function (a) { return a.status === 'approved'; }).length;
    return '<div class="card"><div class="card-head"><h4>' + icon('stamp') + ' Approvals</h4><span class="text-xs text-muted">' + (p.biz ? 'Pulled live from the application cases · ' + ok + ' of ' + apps.length + ' approved' : 'No linked cases') + '</span></div>' +
      (apps.length ? ui.table([{ key: 's', label: 'Approval', render: function (a) { return '<b>' + esc(O.service(a.serviceId).name) + '</b><div class="text-xs text-muted">' + a.id + '</div>'; } },
        { key: 'o', label: 'Agency', render: function (a) { return esc(O.agency(a.agency).short); } }, { key: 'd', label: 'Submitted', render: function (a) { return O.fmt.date(a.submittedAt); } },
        { key: 'st', label: 'Status', render: function (a) { return O.ui.statusChip(a.status); } }], apps, { rowLink: function (a) { return inv ? '#/M9-03/' + a.id : '#/M11-03/' + a.id; } })
        : '<div class="card-body"><p class="text-sm text-muted mb-0">This project\'s approvals were issued before it was tracked in the NSWIIF system, so there are no linked cases. New applications by the company appear here automatically.</p></div>') + '</div>';
  }
  function jobsCard(p) {
    var u = p.lastUpdate;
    return '<div class="card card-pad"><h4>' + icon('banknote') + ' Investment and jobs realised</h4>' +
      bar2('Investment spent', p.spent, p.investment, O.fmt.nprShort) + bar2('Jobs created', p.jobsRealised, p.jobsPlanned, function (n) { return O.fmt.num(n); }) +
      (u && u.pending ? '<div class="text-sm mt-2"><b>Pending items</b> <span class="text-xs text-muted">(' + esc(u.month) + ' update)</span><p class="mb-0 text-2">' + esc(u.pending) + '</p></div>' : '') +
      '<p class="text-xs text-muted mb-0 mt-2">' + (u ? 'From the investor\'s ' + esc(u.month) + ' update' : 'Baseline figures (illustrative) until the investor\'s next monthly update') + '</p></div>';
  }
  function docsCard(p) {
    return '<div class="card"><div class="card-head"><h4>' + icon('folder-open') + ' Documents</h4><span class="text-xs text-muted">' + p.docs.length + '</span></div><div class="card-body col gap-2">' + p.docs.map(function (d) {
      return '<div class="row gap-2 note-row">' + icon(d.fromUpdate ? 'file-up' : 'file-text', 'ic-sm') + '<span class="grow"><b class="text-sm">' + esc(d.title) + '</b><br><span class="text-xs text-muted">' + esc(d.kind) + ' · ' + O.fmt.date(d.date) + (d.fromUpdate ? ' · sent with a progress update' : '') + '</span></span></div>'; }).join('') + '</div></div>';
  }
  function notesCard(p, canAdd) {
    return '<div class="card"><div class="card-head"><h4>' + icon('notebook-pen') + ' Meeting notes</h4>' + (canAdd ? '<button class="btn btn-secondary btn-sm" data-add-note>' + icon('plus', 'ic-sm') + 'Add note</button>' : '') + '</div><div class="card-body col gap-3">' + p.notes.map(function (n) {
      return '<div class="pm-note"><div class="row row-between gap-2"><b>' + esc(n.title) + '</b><span class="text-xs text-muted">' + O.fmt.date(n.date) + '</span></div><div class="text-xs text-muted">' + esc(n.attendees || '') + '</div><p class="text-sm mb-1 mt-1">' + esc(n.text) + '</p>' + (n.actions ? '<div class="text-xs">' + icon('list-todo', 'ic-sm') + ' <b>Follow-up:</b> ' + esc(n.actions) + '</div>' : '') + '</div>'; }).join('') + '</div></div>';
  }
  function addNote(projectId) {
    var m = ui.modal({ title: 'Add meeting note', body: '<div class="field"><label>Meeting <span class="req">*</span></label><input class="input" data-nt value="Monthly review with the developer"></div><div class="field"><label>Date</label><input class="input" type="date" data-nd value="' + O.store.today() + '"></div>' +
      '<div class="field"><label>Attendees</label><input class="input" data-na placeholder="e.g. Aftercare Case Manager; developer\'s project director"></div><div class="field"><label>Notes <span class="req">*</span></label><textarea class="textarea" rows="4" data-nx></textarea></div><div class="field"><label>Follow-up actions</label><input class="input" data-nf></div>',
      foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-save-note>' + icon('save') + 'Save note</button>' });
    O.on(m.el, 'click', '[data-save-note]', function () {
      var v = function (k) { return O.$('[data-' + k + ']', m.el).value.trim(); };
      if (!v('nt') || !v('nx')) { ui.toast('Meeting and notes are needed', '', 'warn'); return; }
      O.store.update(function (st) { O.pm.state(st).notes.unshift({ id: O.uid('pn'), project: projectId, date: v('nd') || st.meta.today, title: v('nt'), attendees: v('na'), text: v('nx'), actions: v('nf'), by: (O.persona() || {}).id }); }, { action: 'Meeting note added', target: projectId });
      m.close(); ui.toast('Meeting note saved', '', 'ok');
    });
  }
  O.pmView = { approvalsCard: approvalsCard, jobsCard: jobsCard, docsCard: docsCard, notesCard: notesCard, addNote: addNote };
})(window.OSSC);
