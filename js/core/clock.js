/* =====================================================================
   Time clock (brief §9.2)
   - Working days only: Monday–Friday (government offices, as published on
     doind.gov.np), minus public holidays from the admin calendar
     (store.meta.holidays).
   - Green < 75% of the time standard, amber >= 75%, red when breached.
   - Paused while waiting for the investor (query, payment), with reason.
   A clock object on an application looks like:
     { start: '2026-11-20', standard: 15, pauses: [{from, to|null, reason}], stoppedAt: null }
   ===================================================================== */
(function (O) {
  'use strict';

  function holidays() { return (O.store.get().meta.holidays || []); }

  function isWorkingDay(d) {
    d = O.parseDate(d);
    if (d.getDay() === 6 || d.getDay() === 0) return false; // Saturday, Sunday
    return holidays().indexOf(O.isoDate(d)) === -1;
  }

  /* Working days after `from` up to and including `to` */
  function workingDaysBetween(from, to) {
    var a = O.parseDate(from), b = O.parseDate(to);
    if (b <= a) return 0;
    var n = 0, d = new Date(a);
    while (d < b) { d.setDate(d.getDate() + 1); if (isWorkingDay(d)) n++; }
    return n;
  }

  function addWorkingDays(from, n) {
    var d = O.parseDate(from), added = 0, step = n < 0 ? -1 : 1;
    n = Math.abs(n);
    while (added < n) { d.setDate(d.getDate() + step); if (isWorkingDay(d)) added++; }
    return O.isoDate(d);
  }

  /* Evaluate a clock against demo today */
  function evaluate(clock, today) {
    today = today || O.store.today();
    if (!clock || !clock.start) return { state: 'notstarted', label: 'Not started', used: 0, standard: (clock && clock.standard) || 0, pct: 0 };
    var end = clock.stoppedAt || today;
    var used = workingDaysBetween(clock.start, end);
    var openPause = null;
    (clock.pauses || []).forEach(function (p) {
      var pEnd = p.to || end;
      used -= workingDaysBetween(p.from, pEnd);
      if (!p.to) openPause = p;
    });
    used = Math.max(0, used);
    var std = clock.standard || 1;
    var pct = Math.round((used / std) * 100);
    var res = { used: used, standard: std, pct: pct, remaining: std - used, due: null };
    // projected due date: remaining working days from today (only while running)
    if (!clock.stoppedAt && !openPause) res.due = addWorkingDays(today, Math.max(0, std - used));
    if (clock.stoppedAt) { res.state = 'stopped'; res.label = clock.noStd ? 'Decided in ' + used + ' days (no published standard)' : 'Decided in ' + used + ' of ' + std + ' days'; }
    else if (openPause) { res.state = 'paused'; res.label = 'Paused'; res.pauseReason = openPause.reason; res.pausedSince = openPause.from; }
    else if (clock.noStd) { res.state = 'nostd'; res.label = 'No published time · ' + used + ' d'; res.due = null; }
    else if (used > std) { res.state = 'red'; res.label = 'Breached by ' + (used - std) + ' d'; }
    else if (pct >= 75) { res.state = 'amber'; res.label = 'At risk'; }
    else { res.state = 'green'; res.label = 'On track'; }
    return res;
  }

  O.clock = {
    isWorkingDay: isWorkingDay,
    workingDaysBetween: workingDaysBetween,
    addWorkingDays: addWorkingDays,
    evaluate: evaluate,
    pause: function (clock, reason, at) { clock.pauses = clock.pauses || []; if (!clock.pauses.some(function (p) { return !p.to; })) clock.pauses.push({ from: at || O.store.today(), to: null, reason: reason }); },
    resume: function (clock, at) { (clock.pauses || []).forEach(function (p) { if (!p.to) p.to = at || O.store.today(); }); },
    stop: function (clock, at) { O.clock.resume(clock, at); clock.stoppedAt = at || O.store.today(); }
  };
})(window.OSSC);
