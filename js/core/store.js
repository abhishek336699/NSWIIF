/* =====================================================================
   Demo store: one data object in localStorage, shared by index.html,
   mobile.html and tablet.html (cross-tab sync via the 'storage' event).
   Seed comes from js/data/seed.js (OSSC.seed()).
   ===================================================================== */
(function (O) {
  'use strict';

  var KEY = 'ossc-demo-state';
  var state = null;
  var subs = [];

  function freshSeed() { return O.clone(O.seed()); }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var s = JSON.parse(raw);
        if (s && s.meta && s.meta.seedVersion === O.SEED_VERSION) { state = s; return state; }
      }
    } catch (e) { console.warn('[OSSC] could not read saved demo state', e); }
    state = freshSeed();
    save();
    return state;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { console.warn('[OSSC] could not save demo state', e); }
  }

  function emit(source) { subs.slice().forEach(function (fn) { try { fn(state, source); } catch (e) { console.error(e); } }); }

  O.store = {
    get: function () { return state || load(); },

    /* Change data. mutator(state) edits in place. audit = {action, by?, target?, detail?} */
    update: function (mutator, audit) {
      var s = O.store.get();
      mutator(s);
      if (audit) {
        s.audit.unshift(Object.assign({ id: O.uid('au'), at: O.store.now(), by: (O.persona() || {}).id }, audit));
        if (s.audit.length > 500) s.audit.length = 500;
      }
      save();
      emit('local');
    },

    reset: function () { state = freshSeed(); save(); emit('reset'); },

    subscribe: function (fn) { subs.push(fn); return function () { subs = subs.filter(function (f) { return f !== fn; }); }; },

    /* Demo "today" (ISO date) — moved by time travel */
    today: function () { return O.store.get().meta.today; },
    /* ISO timestamp using demo today + real clock time */
    now: function () {
      var d = new Date();
      return O.store.today() + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    }
  };

  /* Another tab (e.g. the iPhone page) changed the data */
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { state = null; load(); emit('remote'); }
  });

  /* Current persona helpers */
  O.persona = function () {
    var s = O.store.get();
    var u = s.users.find(function (x) { return x.id === s.session.personaId; }) || null;
    /* The single Agency profile acts for the organisation chosen in the switcher (spec §19.3) */
    if (u && u.role === 'agency') u = Object.assign({}, u, { agency: s.session.orgId || 'DOI', title: 'Agency officer — ' + ((O.agency && O.agency(s.session.orgId || 'DOI')) || { name: '' }).name });
    return u;
  };
  O.org = function () { return O.store.get().session.orgId || 'DOI'; };
  O.setPersona = function (id) {
    O.store.update(function (s) {
      s.session.personaId = id; s.session.loggedIn = true;
      var u = s.users.find(function (x) { return x.id === id; });
      if (u && u.businesses && u.businesses.length) s.session.businessId = u.businesses[0];
    });
  };
  O.business = function (id) {
    var s = O.store.get();
    return s.businesses.find(function (b) { return b.id === (id || s.session.businessId); }) || null;
  };
})(window.OSSC);
