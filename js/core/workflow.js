/* =====================================================================
   Workflow: the single status list used everywhere (brief §9.1),
   allowed transitions, who acts next and what happens to the clock.
   ===================================================================== */
(function (O) {
  'use strict';

  /* key: label, meaning, actor (who acts next), clock behaviour, chip style, icon */
  var STATUSES = {
    draft:        { label: 'Draft',                meaning: 'Saved, not submitted',                         actor: 'Investor',       clock: 'notstarted', chip: 'idle',   icon: 'file-pen-line' },
    submitted:    { label: 'Submitted',            meaning: 'Received; fee paid',                           actor: 'Agency',         clock: 'running',    chip: 'info',   icon: 'send' },
    scrutiny:     { label: 'Under scrutiny',       meaning: 'Officer is checking',                          actor: 'Agency',         clock: 'running',    chip: 'info',   icon: 'search-check' },
    query:        { label: 'Query raised',         meaning: 'Agency needs more information',                actor: 'Investor',       clock: 'paused',     chip: 'warn',   icon: 'message-circle-question' },
    replied:      { label: 'Reply received',       meaning: 'Investor has answered',                        actor: 'Agency',         clock: 'running',    chip: 'info',   icon: 'message-circle-reply' },
    insp_sched:   { label: 'Inspection scheduled', meaning: 'Site visit planned',                           actor: 'Both',           clock: 'running',    chip: 'purple', icon: 'calendar-clock' },
    insp_done:    { label: 'Inspection done',      meaning: 'Report available',                             actor: 'Agency',         clock: 'running',    chip: 'purple', icon: 'clipboard-check' },
    referred:     { label: 'Referred',             meaning: 'Sent to another agency for comment',           actor: 'Other agency',   clock: 'running',    chip: 'purple', icon: 'share-2' },
    approved:     { label: 'Approved',             meaning: 'Certificate issued to the Entity Locker',      actor: 'None',           clock: 'stopped',    chip: 'ok',     icon: 'badge-check' },
    rejected:     { label: 'Rejected',             meaning: 'Decision with reasons; appeal route shown',    actor: 'Investor (appeal)', clock: 'stopped', chip: 'bad',    icon: 'circle-x' },
    withdrawn:    { label: 'Withdrawn',            meaning: 'Investor cancelled',                           actor: 'None',           clock: 'stopped',    chip: 'idle',   icon: 'undo-2' },
    escalated:    { label: 'Escalated',            meaning: 'Time standard breached; raised to the next level', actor: 'Supervisor', clock: 'running',    chip: 'bad',    icon: 'siren' }
  };

  var NEXT = {
    draft: ['submitted', 'withdrawn'],
    submitted: ['scrutiny', 'withdrawn'],
    scrutiny: ['query', 'referred', 'insp_sched', 'approved', 'rejected', 'escalated'],
    query: ['replied', 'withdrawn', 'escalated'],
    replied: ['scrutiny', 'query', 'approved', 'rejected', 'referred', 'insp_sched'],
    insp_sched: ['insp_done'],
    insp_done: ['scrutiny', 'approved', 'rejected', 'query'],
    referred: ['scrutiny', 'replied'],
    escalated: ['scrutiny', 'query', 'approved', 'rejected'],
    approved: [], rejected: [], withdrawn: []
  };

  function status(key) { return STATUSES[key] || { label: key, chip: 'idle', icon: 'circle', actor: '—', clock: 'running' }; }

  /* Move an application to a new status inside an O.store.update mutator.
     opts: { by, note, reason, at } */
  function transition(s, app, to, opts) {
    opts = opts || {};
    var from = app.status;
    var at = opts.at || O.store.now();
    var day = at.slice(0, 10);
    if (from === to) return;
    if (NEXT[from] && NEXT[from].indexOf(to) === -1) console.warn('[NSWIIF] unusual transition', from, '→', to, app.id);
    app.status = to;
    app.clock = app.clock || { start: null, standard: app.standard || 10, pauses: [] };
    var cb = status(to).clock;
    if (to === 'submitted' && !app.clock.start) app.clock.start = day;
    if (cb === 'paused') O.clock.pause(app.clock, opts.reason || status(to).meaning, day);
    if (cb === 'running') O.clock.resume(app.clock, day);
    if (cb === 'stopped') O.clock.stop(app.clock, day);
    app.timeline = app.timeline || [];
    app.timeline.push({ at: at, status: to, by: opts.by || (O.persona() || {}).id, note: opts.note || '' });
    app.updatedAt = at;
  }

  O.workflow = {
    STATUSES: STATUSES,
    NEXT: NEXT,
    status: status,
    transition: transition,
    isOpen: function (key) { return ['approved', 'rejected', 'withdrawn', 'draft'].indexOf(key) === -1; }
  };
})(window.OSSC);
