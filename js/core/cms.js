/* =====================================================================
   Content managed by the administrator (M18-08, brief §6.2).
   Kinds: pages (page texts by key), faqs, notices, chatbot (approved
   answers of NSWIIF AI). The built-in content is the starting point; edits
   are saved in s.admin.cms and every consuming screen reads them here:
     O.cms.list(kind)            all items (edited or built-in)
     O.cms.published(kind)       only items with status 'Published'
     O.cms.text(key, fallback)   page text in the current language
     O.cms.answer(kbId)          edited chatbot answer {en, ne} or null
   ===================================================================== */
(function (O) {
  'use strict';
  var PAGES = [
    { id: 'home.hero.title', title: 'Home — hero heading', en: 'One front door for investing in Nepal' },
    { id: 'home.hero.lead', title: 'Home — hero text', en: 'One account, one application form, one payment and one place to track every approval across 14 government agencies.' },
    { id: 'charter.lead', title: 'Citizen charter — introduction', en: 'Our service standards, the questions investors ask most, and how to reach us.' }
  ];
  function defaults(kind) {
    var d = O.data || {};
    if (kind === 'pages') return PAGES.map(function (p) { return Object.assign({ status: 'Published', ne: '', updated: '2026-11-24' }, p); });
    if (kind === 'faqs') return (d.FAQS || []).map(function (f, i) { return { id: 'faq-' + (i + 1), title: f[0], en: f[1], titleNe: '', ne: '', status: 'Published', updated: '2026-11-10' }; });
    if (kind === 'notices') return (d.NEWS || []).map(function (n, i) { return { id: 'ntc-' + (i + 1), title: n.title, titleNe: '', en: '', date: n.date, tag: n.tag, href: n.href, source: n.source, status: 'Published', updated: n.date }; });
    if (kind === 'chatbot') return ((O.chat && O.chat.KB) || []).map(function (k) { return { id: k.id, title: k.topic || (k.source ? k.source[0].replace(/^Service: /, '') : k.id), en: k.en, ne: k.ne, status: 'Published', updated: '2026-11-20' }; });
    return [];
  }
  function store() { var s = O.store.peek && O.store.peek(); return (s && s.admin && s.admin.cms) || {}; }
  function list(kind) { var saved = store()[kind]; return saved ? saved : defaults(kind); }
  function lang() { try { return O.i18n && O.i18n.active() ? 'ne' : 'en'; } catch (e) { return 'en'; } }
  O.cms = {
    KINDS: ['pages', 'faqs', 'notices', 'chatbot'],
    defaults: defaults,
    list: list,
    published: function (kind) { return list(kind).filter(function (x) { return x.status === 'Published'; }); },
    get: function (kind, id) { return list(kind).find(function (x) { return x.id === id; }) || null; },
    text: function (key, fallback) {
      var it = list('pages').find(function (x) { return x.id === key; });
      if (!it || it.status !== 'Published' || !store().pages) return fallback; /* unedited: keep the translated built-in text */
      return lang() === 'ne' && it.ne ? it.ne : it.en || fallback;
    },
    answer: function (id) { var saved = store().chatbot; if (!saved) return null; var it = saved.find(function (x) { return x.id === id; }); return it ? it : null; },
    /* Save one item (create when id is new); seeds the kind from the built-in content first */
    save: function (s, kind, item) {
      s.admin = s.admin || {}; s.admin.cms = s.admin.cms || {};
      var arr = s.admin.cms[kind] = s.admin.cms[kind] || defaults(kind);
      var i = arr.findIndex(function (x) { return x.id === item.id; });
      item.updated = s.meta.today;
      if (i > -1) arr[i] = Object.assign({}, arr[i], item); else arr.unshift(item);
    }
  };
})(window.OSSC);
