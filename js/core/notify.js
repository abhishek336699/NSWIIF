/* =====================================================================
   Notifications (brief §9.4): in-app bell + simulated SMS / email /
   WhatsApp copies. Always called inside an O.store.update mutator.
   ===================================================================== */
(function (O) {
  'use strict';

  var TYPES = {
    submitted:   { icon: 'send',                    title: 'Application submitted' },
    payment:     { icon: 'receipt',                 title: 'Payment received' },
    query:       { icon: 'message-circle-question', title: 'Query raised' },
    query_due:   { icon: 'alarm-clock',             title: 'Reply due soon' },
    reply:       { icon: 'message-circle-reply',    title: 'Reply received' },
    inspection:  { icon: 'calendar-clock',          title: 'Inspection update' },
    approved:    { icon: 'badge-check',             title: 'Approved — certificate in your locker' },
    rejected:    { icon: 'circle-x',                title: 'Application rejected' },
    sla_risk:    { icon: 'timer',                   title: 'Time standard at risk' },
    sla_breach:  { icon: 'siren',                   title: 'Time standard breached' },
    expiry:      { icon: 'calendar-x',              title: 'Licence expiring' },
    grievance:   { icon: 'megaphone',               title: 'Grievance update' },
    info:        { icon: 'info',                    title: 'Notice' }
  };

  /* n: { to: userId | role:<role>, org?, type, title?, body, link?, channels? } */
  function add(s, n) {
    var t = TYPES[n.type] || TYPES.info;
    s.notifications.unshift({
      id: O.uid('nt'),
      to: n.to,
      org: n.org || null, /* agency notifications: only officers of this organisation see them */
      type: n.type || 'info',
      icon: t.icon,
      title: n.title || t.title,
      body: n.body || '',
      link: n.link || '',
      channels: n.channels || ['app', 'sms', 'email'],
      at: n.at || O.store.now(),
      read: false
    });
  }

  function forUser(s, user) {
    if (!user) return [];
    /* Agency notifications carry the organisation (n.org): an officer sees only those of the organisation selected */
    return s.notifications.filter(function (n) { return n.to === user.id || (n.to === 'role:' + user.role && (!n.org || !user.agency || user.agency === 'OIBN' || n.org === user.agency)); });
  }

  O.notify = {
    TYPES: TYPES,
    add: add,
    forUser: forUser,
    unreadCount: function (s, user) { return forUser(s, user).filter(function (n) { return !n.read; }).length; }
  };
})(window.OSSC);
