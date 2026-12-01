/* =====================================================================
   Direct entry points for screens that live inside other screens, so
   every Appendix A ID can be opened from the screen index:
   M3-01 … M3-06  the assistant window (opens on the home page)
   M11-06 Actions → case view, panel highlighted (M11-04 is its own screen)
   M11-05 Suggested queries → case view, suggested queries highlighted
   M3-07  Voice input → assistant window, listening
   ===================================================================== */
(function (O) {
  'use strict';
  ['M3-01', 'M3-02', 'M3-03', 'M3-04', 'M3-05', 'M3-06'].forEach(function (id) {
    O.screen({ id: id, route: '/' + id, area: 'public', title: 'AI assistant', keep: true,
      render: function (ctx) { return O.screenDef('M1-01').render(ctx); },
      mount: function (ctx, root) { O.screenDef('M1-01').mount(ctx, root); setTimeout(function () { if (O.chatbot && O.chatbot.open) O.chatbot.open(); }, 120); } });
  });
  O.screen({ id: 'M3-07', route: '/M3-07', area: 'public', title: 'Voice input', keep: true,
    render: function (ctx) { return O.screenDef('M1-01').render(ctx); },
    mount: function (ctx, root) { O.screenDef('M1-01').mount(ctx, root); setTimeout(function () { if (O.chatbot) { O.chatbot.open(); setTimeout(O.chatbot.voice, 300); } }, 120); } });
  /* the journey B case has AI flags; fall back to the first case with an open scrutiny */
  function pick(ctx) { if (ctx.params.id) return; var org = ctx.persona && ctx.persona.agency, mine = function (x) { return !org || org === 'OIBN' || x.agency === org; }; var a = ctx.state.applications.find(function (x) { return x.id === 'NSWIIF-2026-004812' && x.status === 'scrutiny' && mine(x); }) || ctx.state.applications.find(function (x) { return x.status === 'scrutiny' && mine(x); }); if (a) ctx.params.id = a.id; }
  O.screen({ id: 'M11-05', route: '/M11-05', area: 'agency', roles: ['agency', 'manager'], title: 'Suggested queries',
    render: function (ctx) { pick(ctx); return O.screenDef('M11-03').render(ctx); },
    mount: function (ctx, root) {
      pick(ctx); O.screenDef('M11-03').mount(ctx, root);
      /* opened from the index: show the suggested queries (starts NSWIIF AI if no report yet) */
      var b = O.$('.ai-sq', root) || O.$('[data-ai-start]', root);
      if (b) { b.classList.add('spotlight'); b.scrollIntoView({ block: 'center' }); if (b.hasAttribute('data-ai-start')) setTimeout(function () { b.click(); }, 400); }
    } });
  [['M11-06', '.case > aside:last-child > .card:last-child']].forEach(function (x) {
    O.screen({ id: x[0], route: '/' + x[0], area: 'agency', roles: ['agency', 'manager'], title: 'Case actions',
      render: function (ctx) { return O.screenDef('M11-03').render(ctx); },
      mount: function (ctx, root) {
        O.screenDef('M11-03').mount(ctx, root);
        var el = O.$(x[1], root);
        if (el) { el.classList.add('spotlight'); el.scrollIntoView({ block: 'center' }); }
      } });
  });
})(window.OSSC);
