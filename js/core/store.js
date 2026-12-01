/* =====================================================================
   Demo store: one data object in localStorage, shared by index.html,
   mobile.html and tablet.html (cross-tab sync via the 'storage' event).
   Seed comes from js/data/seed.js (OSSC.seed()).
   Optional shared JSON data file (js/core/datafile.js): every change is
   also handed to O.store.onWrite so it can be saved to the file, and
   changes made in another browser arrive through O.store.adopt().
   'session' (who is signed in, chosen organisation and business) always
   stays in this browser only.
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
    } catch (e) { console.warn('[NSWIIF] could not read saved demo state', e); }
    state = freshSeed();
    save();
    return state;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { console.warn('[NSWIIF] could not save demo state', e); }
  }

  function emit(source) { subs.slice().forEach(function (fn) { try { fn(state, source); } catch (e) { console.error(e); } }); }

  var LOCAL = ['session']; /* never shared between browsers */
  /* Apply one change (and its audit entry) to a state object */
  function apply(s, mutator, audit) {
    mutator(s);
    if (audit) {
      s.audit.unshift(Object.assign({ id: O.uid('au'), at: O.store.now(), by: (O.persona() || {}).id }, audit));
      if (s.audit.length > 500) s.audit.length = 500;
    }
  }

  O.store = {
    get: function () { return state || load(); },
    /* Current data without loading or seeding (safe to call while the seed is being built) */
    peek: function () { return state; },

    /* Change data. mutator(state) edits in place. audit = {action, by?, target?, detail?} */
    update: function (mutator, audit) {
      apply(O.store.get(), mutator, audit);
      save();
      emit('local');
      if (O.store.onWrite) O.store.onWrite(mutator, audit);
    },

    reset: function () { state = freshSeed(); save(); emit('reset'); if (O.store.onReset) O.store.onReset(); },

    /* --- used by the shared data file --- */
    apply: apply,
    LOCAL: LOCAL,
    /* Copy of the data without this browser's session */
    shared: function () {
      var s = O.store.get(), out = {};
      Object.keys(s).forEach(function (k) { if (LOCAL.indexOf(k) < 0) out[k] = s[k]; });
      return JSON.parse(JSON.stringify(out));
    },
    /* Take data from elsewhere (the shared file), keeping this browser's session */
    adopt: function (data, source) {
      var keep = O.store.get();
      var next = JSON.parse(JSON.stringify(data));
      LOCAL.forEach(function (k) { next[k] = keep[k]; });
      if (!next.session) next.session = freshSeed().session;
      state = next; save(); emit(source || 'remote');
    },
    fresh: freshSeed,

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
    if (e.key !== KEY) return;
    try {
      var s = e.newValue && JSON.parse(e.newValue);
      /* Ignore a cleared or older-version value: this tab keeps its data */
      if (s && s.meta && s.meta.seedVersion === O.SEED_VERSION) { state = s; emit('remote'); }
    } catch (err) { console.warn('[NSWIIF] could not read data from another tab', err); }
  });

  /* Current persona helpers */
  O.persona = function () {
    var s = O.store.get();
    var u = s.users.find(function (x) { return x.id === s.session.personaId; }) || null;
    /* The single Agency profile acts for the organisation chosen in the switcher (spec §19.3) */
    if (u && u.role === 'agency') u = Object.assign({}, u, { agency: s.session.orgId || 'DOI', title: 'Agency officer — ' + ((O.agency && O.agency(s.session.orgId || 'DOI')) || { name: '' }).name });
    /* Case Manager (brief 2 §10): works on ONE active case at a time, only among the cases assigned to them.
       Investor-facing screens therefore see only that case's business. */
    if (u && u.role === 'casemanager') {
      var ac = (s.cases || []).find(function (c) { return c.id === s.session.activeCase && c.caseManagerId === u.id; });
      u = Object.assign({}, u, { businesses: ac ? [ac.businessId] : [], activeCase: ac ? ac.id : null });
    }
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
