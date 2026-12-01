/* =====================================================================
   M1-07 Investment opportunities and GIS land bank (public, bilingual)
   ECharts map of Nepal with switchable layers: land-bank parcels,
   investment opportunities, industrial areas, SEZs, main roads and
   high-voltage lines. A list view is the fallback; clicking a parcel
   opens its card. ALL locations, lines and figures are indicative
   placeholders (content register "landbank-data") — not survey data.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, t = function (k, e) { return O.t(k, e); };

  /* Parcels: id, name, district, province, [lon,lat], hectares, owner, zoning, road km, power km, NPR per ha per year, status */
  var PARCELS = [
    ['LB-001', 'Simara industrial extension', 'Bara', 'Madhesh', [84.98, 27.16], 42, 'Government of Nepal', 'Industrial', 1.2, 2.5, 180000, 'available'],
    ['LB-002', 'Bhairahawa SEZ phase II plots', 'Rupandehi', 'Lumbini', [83.42, 27.53], 65, 'SEZ Authority', 'Special economic zone', 0.5, 1.0, 150000, 'available'],
    ['LB-003', 'Panchkhal agro-processing land', 'Kavrepalanchok', 'Bagmati', [85.63, 27.65], 18, 'Government of Nepal', 'Agro-industrial', 0.8, 3.0, 210000, 'reserved'],
    ['LB-004', 'Pokhara lakeside tourism parcel', 'Kaski', 'Gandaki', [83.94, 28.2], 9, 'Government of Nepal', 'Tourism', 0.3, 0.5, 450000, 'available'],
    ['LB-005', 'Biratnagar logistics land', 'Morang', 'Koshi', [87.27, 26.47], 30, 'Government of Nepal', 'Logistics', 0.6, 1.8, 160000, 'available'],
    ['LB-006', 'Nepalgunj trade and warehousing land', 'Banke', 'Lumbini', [81.62, 28.07], 25, 'Government of Nepal', 'Logistics', 1.0, 2.2, 120000, 'available'],
    ['LB-007', 'Dhangadhi agro park land', 'Kailali', 'Sudurpashchim', [80.6, 28.72], 48, 'Province government', 'Agro-industrial', 2.0, 4.0, 90000, 'under offer'],
    ['LB-008', 'Hetauda industrial district extension', 'Makwanpur', 'Bagmati', [85.05, 27.41], 22, 'Industrial District Management Ltd.', 'Industrial', 0.4, 0.8, 200000, 'available'],
    ['LB-009', 'Surkhet valley mixed-use land', 'Surkhet', 'Karnali', [81.63, 28.6], 15, 'Province government', 'Mixed use', 1.5, 3.5, 70000, 'available'],
    ['LB-010', 'Janakpur heritage hospitality land', 'Dhanusha', 'Madhesh', [85.93, 26.73], 6, 'Municipality', 'Tourism', 0.2, 0.6, 260000, 'reserved']
  ].map(function (r) { return { id: r[0], name: r[1], district: r[2], province: r[3], xy: r[4], ha: r[5], owner: r[6], zoning: r[7], road: r[8], power: r[9], rate: r[10], status: r[11] }; });

  /* Opportunities (project bank examples): name, sector, [lon,lat], NPR, route */
  var OPPS = [
    ['Cable car and viewpoint resort', 'tourism', [83.87, 28.26], 3.2e9, 'Private investment'], ['Run-of-river hydropower, 140 MW', 'energy', [84.75, 28.2], 24e9, 'PPP — solicited'],
    ['Solar plus storage, 50 MW', 'energy', [81.3, 28.3], 5.5e9, 'PPP — solicited'], ['Cold-chain hub', 'agro', [85.4, 26.9], 1.8e9, 'Private investment'],
    ['Medical college and teaching hospital', 'health', [87.28, 26.8], 7.5e9, 'Private investment'], ['Inland container depot', 'transport', [87.7, 26.5], 6.2e9, 'PPP — unsolicited'],
    ['IT park', 'ict', [85.35, 27.6], 4.0e9, 'PPP — solicited'], ['Cement-grade limestone block', 'mining', [83.35, 27.95], 9.0e9, 'Private investment'],
    ['Waste-to-energy plant', 'urban', [85.3, 27.72], 3.5e9, 'PPP — solicited']
  ].map(function (r, i) { return { id: 'OP-' + (101 + i), name: r[0], sector: r[1], xy: r[2], npr: r[3], route: r[4] }; });

  var IND_AREAS = [['Balaju', [85.3, 27.73]], ['Patan', [85.32, 27.66]], ['Bhaktapur', [85.42, 27.67]], ['Hetauda', [85.03, 27.43]], ['Birgunj', [84.88, 27.03]], ['Butwal', [83.45, 27.69]], ['Pokhara', [83.98, 28.22]], ['Dharan', [87.28, 26.81]], ['Nepalgunj', [81.62, 28.05]], ['Rajbiraj', [86.75, 26.54]], ['Dhankuta', [87.33, 26.98]], ['Gajendranarayan Singh (Sunsari)', [87.15, 26.62]]];
  var SEZS = [['Bhairahawa SEZ', [83.44, 27.51]], ['Simara SEZ', [84.98, 27.17]], ['Panchkhal SEZ', [85.62, 27.64]], ['Biratnagar SEZ', [87.28, 26.48]], ['Jumla SEZ', [82.18, 29.27]], ['Nawalparasi SEZ', [83.68, 27.53]], ['Dhangadhi SEZ', [80.62, 28.68]]];
  var ROADS = [
    { name: 'East–West Highway (indicative)', coords: [[88.05, 26.65], [87.27, 26.66], [86.48, 26.72], [85.9, 26.98], [85.0, 27.17], [84.43, 27.7], [83.45, 27.7], [82.48, 27.98], [81.68, 28.18], [80.6, 28.8], [80.18, 28.96]] },
    { name: 'Prithvi Highway (indicative)', coords: [[85.32, 27.7], [85.17, 27.73], [84.56, 27.85], [83.98, 28.21]] },
    { name: 'Tribhuvan Rajpath / Fast Track corridor (indicative)', coords: [[85.32, 27.7], [85.15, 27.5], [85.03, 27.43], [85.0, 27.17], [84.88, 27.03]] },
    { name: 'Siddhartha Highway (indicative)', coords: [[83.98, 28.21], [83.55, 27.87], [83.45, 27.7], [83.45, 27.51]] }
  ];
  var POWER = [
    { name: 'Hetauda–Dhalkebar–Inaruwa 400 kV (indicative)', coords: [[85.03, 27.43], [85.95, 26.95], [87.15, 26.6]] },
    { name: 'Dhalkebar–Muzaffarpur cross-border line (indicative)', coords: [[85.95, 26.95], [85.8, 26.4]] },
    { name: 'Marsyangdi corridor 220 kV (indicative)', coords: [[84.4, 28.15], [84.6, 27.85], [85.03, 27.43]] },
    { name: 'Kaligandaki corridor 220 kV (indicative)', coords: [[83.6, 28.4], [83.55, 27.87], [83.45, 27.6]] }
  ];
  /* Layer definitions: colours follow the categorical palette order */
  var LAYERS = [
    { key: 'parcels', label: 'Land-bank parcels', ne: 'भूमि बैंकका जग्गा', icon: 'land-plot', color: '#2f6cc4', n: PARCELS.length },
    { key: 'opps', label: 'Investment opportunities', ne: 'लगानीका अवसर', icon: 'lightbulb', color: '#eb6834', n: OPPS.length },
    { key: 'ind', label: 'Industrial areas', ne: 'औद्योगिक क्षेत्र', icon: 'factory', color: '#1baf7a', n: IND_AREAS.length },
    { key: 'sez', label: 'Special economic zones', ne: 'विशेष आर्थिक क्षेत्र', icon: 'warehouse', color: '#6250d6', n: SEZS.length },
    { key: 'roads', label: 'Main roads', ne: 'मुख्य सडक', icon: 'route', color: '#5d6a7d', n: ROADS.length },
    { key: 'power', label: 'High-voltage lines', ne: 'उच्च भोल्टेज प्रसारण लाइन', icon: 'zap', color: '#eda100', n: POWER.length }
  ];
  function ne() { return O.i18n && O.i18n.active(); }
  function lname(l) { return ne() ? l.ne : l.label; }
  function sector(id) { var x = (O.data.SECTORS || []).find(function (s) { return s.id === id; }); return x ? x.label : id; }
  function statusChip(st) { return st === 'available' ? ui.chip(t('lb.avail', 'Available'), 'ok', 'circle-check') : st === 'reserved' ? ui.chip(t('lb.reserved', 'Reserved'), 'idle', 'lock') : ui.chip(t('lb.offer', 'Under offer'), 'warn', 'clock'); }

  function parcelCard(p) {
    return '<div class="lb-card"><div class="row row-between"><span class="text-xs text-muted">' + p.id + ' · ' + esc(p.district) + ', ' + esc(p.province) + '</span>' + statusChip(p.status) + '</div><h4>' + esc(p.name) + '</h4>' +
      '<dl class="kv"><dt>' + esc(t('lb.area', 'Area')) + '</dt><dd>' + p.ha + ' ha</dd><dt>' + esc(t('lb.owner', 'Owner')) + '</dt><dd>' + esc(p.owner) + '</dd><dt>' + esc(t('lb.zoning', 'Zoning')) + '</dt><dd>' + esc(p.zoning) + '</dd><dt>' + esc(t('lb.road', 'Nearest main road')) + '</dt><dd>' + p.road + ' km</dd><dt>' + esc(t('lb.power', 'Nearest substation')) + '</dt><dd>' + p.power + ' km</dd><dt>' + esc(t('lb.rate', 'Indicative lease')) + '</dt><dd>NPR ' + O.fmt.num(p.rate) + ' / ha / year</dd></dl>' +
      '<p class="text-xs text-muted">' + icon('info', 'ic-sm') + ' ' + esc(t('lb.note', 'Government land is leased under the Land Use, Registration and Lease Policy after a Council of Ministers decision. Figures are indicative.')) + ' ' + ui.todoTag('landbank-data') + '</p>' +
      '<div class="col gap-2"><button class="btn btn-primary" data-interest="' + p.id + '"' + (p.status === 'reserved' ? ' disabled' : '') + '>' + icon('hand') + esc(t('lb.interest', 'Express interest')) + '</button><a class="btn btn-secondary" href="#/M2-02?province=' + encodeURIComponent(p.province) + '&land=lease_govt">' + icon('route') + esc(t('lb.kya', 'Which approvals would I need here?')) + '</a><button class="btn btn-ghost" data-visit="' + p.id + '">' + icon('calendar-plus') + esc(t('lb.visit', 'Request a site visit')) + '</button></div></div>';
  }

  O.screen({
    id: 'M1-07', route: '/M1-07', aliases: ['/opportunities', '/landbank'], area: 'public', title: 'Opportunities and land bank', keep: true,
    render: function (ctx) {
      var view = ctx.query.view || 'map';
      return O.shell.pageHead(t('lb.title', 'Investment opportunities and land bank'), esc(t('lb.lead', 'Find land and projects open for investment, with industrial areas, special economic zones, roads and power lines. Click a parcel for details.')), [{ label: t('nav.home', 'Home'), href: '#/home' }, { label: t('nav.invest', 'Invest in Nepal') }, { label: t('lb.crumb', 'Opportunities and land bank') }]) +
        '<div class="container"><div class="row row-wrap gap-2 mb-4">' + ui.tabs([{ key: 'map', label: t('lb.map', 'Map'), icon: 'map' }, { key: 'list', label: t('lb.list', 'List'), icon: 'list' }], view).replace(/data-tab="([a-z]+)"/g, 'data-href="#/M1-07?view=$1"') + '<span class="grow"></span>' + ui.alert('warn', null, esc(t('lb.disclaimer', 'Indicative locations for demonstration — not survey or cadastral data.'))) + '</div>' +
        (view === 'list' ? listView() :
        '<div class="lb-wrap"><aside class="card card-pad lb-layers"><h5>' + esc(t('lb.layers', 'Layers')) + '</h5>' + LAYERS.map(function (l) { return '<label class="lb-layer"><input type="checkbox" data-layer="' + l.key + '" checked><i style="background:' + l.color + '"></i><span class="grow">' + esc(lname(l)) + '</span><span class="text-xs text-muted">' + l.n + '</span></label>'; }).join('') +
          '<h5 class="mt-4">' + esc(t('lb.filter', 'Filter parcels')) + '</h5><div class="field"><label>' + esc(t('lb.province', 'Province')) + '</label><select class="select" data-prov><option value="">' + esc(t('lb.all', 'All')) + '</option>' + Object.keys(O.data.PROVINCES).map(function (n) { return '<option>' + esc(n) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>' + esc(t('lb.minarea', 'Minimum area (ha)')) + '</label><input class="input" type="number" data-minha value="0" min="0"></div><label class="check"><input type="checkbox" data-availonly><span>' + esc(t('lb.availonly', 'Available only')) + '</span></label></aside>' +
          '<div class="card lb-mapcard"><div id="lb-map" style="height:600px"></div></div><aside class="card card-pad lb-side" data-side>' + ui.empty({ icon: 'mouse-pointer-click', title: t('lb.pick', 'Click a parcel or opportunity'), text: t('lb.pick2', 'Details appear here.') }) + '</aside></div>') + '</div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-interest]', function (e, el) {
        var id = el.getAttribute('data-interest');
        var m = ui.modal({ title: t('lb.interest', 'Express interest') + ' · ' + id, body: '<div class="field"><label>Name / company</label><input class="input" value="Nordic Hospitality AS"></div><div class="field"><label>Email</label><input class="input" value="invest@example.com"></div><div class="field"><label>Planned use</label><textarea class="textarea" rows="3">Hotel and wellness resort; about NPR 7 billion.</textarea></div><p class="text-xs text-muted">The Invest Nepal land facilitation desk replies within 5 working days (illustrative).</p>', foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-send>Send</button>' });
        O.on(m.el, 'click', '[data-send]', function () { m.close(); ui.toast(t('lb.sent', 'Interest registered'), 'Reference EOI-' + id + '-' + Math.floor(100 + Math.random() * 800) + '. The land facilitation desk will contact you.', 'ok'); });
      });
      O.on(root, 'click', '[data-visit]', function (e, el) { ui.toast(t('lb.visitok', 'Site visit requested'), el.getAttribute('data-visit') + ' — the NSWIIF will propose dates by email.', 'ok'); });
      O.on(root, 'click', '[data-pick]', function (e, el) { var p = PARCELS.find(function (x) { return x.id === el.getAttribute('data-pick'); }); var side = O.$('[data-lbcard]', root); if (side) { side.innerHTML = parcelCard(p); side.scrollIntoView({ block: 'nearest' }); } });
      var el = O.$('#lb-map', root); if (!el) return;
      var C = O.charts, chart;
      function filtered() {
        var pr = O.$('[data-prov]', root).value, min = +O.$('[data-minha]', root).value || 0, av = O.$('[data-availonly]', root).checked;
        return PARCELS.filter(function (p) { return (!pr || p.province === pr) && p.ha >= min && (!av || p.status === 'available'); });
      }
      function on(k) { var x = O.$('[data-layer="' + k + '"]', root); return x && x.checked; }
      function pts(list, color, sym, size, kind) { return { type: 'scatter', coordinateSystem: 'geo', symbol: sym, symbolSize: size, z: 5, data: list, itemStyle: { color: color, borderColor: '#fff', borderWidth: 1.5 }, emphasis: { scale: 1.3, label: { show: true, formatter: '{b}', position: 'top', color: C.INK, backgroundColor: '#fff', padding: [2, 4], borderRadius: 3 } }, kind: kind }; }
      function draw() {
        var L = {}; LAYERS.forEach(function (l) { L[l.key] = l; });
        var series = [];
        if (on('roads')) series.push({ name: lname(L.roads), type: 'lines', coordinateSystem: 'geo', polyline: true, silent: false, z: 2, lineStyle: { color: L.roads.color, width: 2.5, opacity: .75 }, data: ROADS });
        if (on('power')) series.push({ name: lname(L.power), type: 'lines', coordinateSystem: 'geo', polyline: true, z: 2, lineStyle: { color: L.power.color, width: 2, type: 'dashed', opacity: .9 }, data: POWER });
        if (on('ind')) series.push(Object.assign(pts(IND_AREAS.map(function (x) { return { name: x[0] + ' industrial area', value: x[1] }; }), L.ind.color, 'rect', 10, 'ind'), { name: lname(L.ind) }));
        if (on('sez')) series.push(Object.assign(pts(SEZS.map(function (x) { return { name: x[0], value: x[1] }; }), L.sez.color, 'diamond', 14, 'sez'), { name: lname(L.sez) }));
        if (on('opps')) series.push(Object.assign(pts(OPPS.map(function (o) { return { name: o.name, value: o.xy.concat([o.npr]), id: o.id }; }), L.opps.color, 'triangle', 14, 'opps'), { name: lname(L.opps) }));
        if (on('parcels')) series.push(Object.assign(pts(filtered().map(function (p) { return { name: p.name, value: p.xy.concat([p.ha]), id: p.id }; }), L.parcels.color, 'circle', function (v) { return 9 + Math.sqrt(v[2]) * 1.6; }, 'parcels'), { name: lname(L.parcels) }));
        var opt = { tooltip: { trigger: 'item', formatter: function (x) { var v = x.data && x.data.value; if (x.seriesType === 'lines') return esc(x.data.name); if (x.data && x.data.id && x.data.id.indexOf('LB') === 0) return '<b>' + esc(x.name) + '</b><br>' + v[2] + ' ha · ' + t('lb.clickfor', 'click for details'); if (x.data && x.data.id) return '<b>' + esc(x.name) + '</b><br>' + O.fmt.nprShort(v[2]); return esc(x.name); } },
          geo: { map: 'nepal', roam: true, scaleLimit: { min: 1, max: 6 }, layoutCenter: ['50%', '50%'], layoutSize: '98%', itemStyle: { areaColor: '#eef2f7', borderColor: '#b9c6d6', borderWidth: 1 }, emphasis: { disabled: true }, label: { show: true, color: '#7a8596', fontSize: 11 } }, series: series };
        if (!chart) { chart = C.make(el, opt); chart.on('click', function (x) { if (!x.data || !x.data.id) return; var side = O.$('[data-side]', root); if (x.data.id.indexOf('LB') === 0) side.innerHTML = parcelCard(PARCELS.find(function (p) { return p.id === x.data.id; })); else { var o = OPPS.find(function (p) { return p.id === x.data.id; }); side.innerHTML = '<div class="lb-card"><span class="text-xs text-muted">' + o.id + ' · ' + esc(sector(o.sector)) + '</span><h4>' + esc(o.name) + '</h4><dl class="kv"><dt>' + esc(t('lb.size', 'Indicative size')) + '</dt><dd>' + O.fmt.nprShort(o.npr) + '</dd><dt>' + esc(t('lb.route', 'Route')) + '</dt><dd>' + esc(o.route) + '</dd></dl><p class="text-sm">' + esc(ui.lorem(26)) + ' ' + ui.todoTag('project-bank') + '</p><a class="btn btn-primary btn-block" href="#/M2-01">' + icon('route') + esc(t('lb.kya2', 'Check approvals')) + '</a></div>'; } }); }
        else chart.setOption(opt, { replaceMerge: ['series'] });
      }
      O.on(root, 'change', '[data-layer],[data-prov],[data-minha],[data-availonly]', draw);
      O.on(root, 'input', '[data-minha]', draw);
      draw();
    }
  });

  function listView() {
    return '<div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(300px,1fr);align-items:start"><div class="col gap-4"><div class="card"><div class="card-head"><h4>' + icon('land-plot') + ' ' + esc(t('lb.parcels', 'Land-bank parcels')) + '</h4></div>' +
      ui.table([{ key: 'id', label: 'ID', render: function (p) { return '<b>' + p.id + '</b>'; } }, { key: 'name', label: t('lb.name', 'Parcel'), render: function (p) { return esc(p.name) + '<div class="text-xs text-muted">' + esc(p.district) + ', ' + esc(p.province) + '</div>'; } }, { key: 'ha', label: t('lb.area', 'Area') + ' (ha)', num: true, render: function (p) { return String(p.ha); } },
        { key: 'zoning', label: t('lb.zoning', 'Zoning'), render: function (p) { return esc(p.zoning); } }, { key: 'rate', label: 'NPR/ha/yr', num: true, render: function (p) { return O.fmt.num(p.rate); } }, { key: 'status', label: t('lb.status', 'Status'), render: function (p) { return statusChip(p.status); } },
        { key: 'x', label: '', sort: false, render: function (p) { return '<button class="btn btn-secondary btn-sm" data-pick="' + p.id + '">' + esc(t('lb.details', 'Details')) + '</button>'; } }], PARCELS) + '</div>' +
      '<div class="card"><div class="card-head"><h4>' + icon('lightbulb') + ' ' + esc(t('lb.opps', 'Investment opportunities')) + '</h4></div>' + ui.table([{ key: 'id', label: 'ID', render: function (o) { return '<b>' + o.id + '</b>'; } }, { key: 'name', label: t('lb.project', 'Project'), render: function (o) { return esc(o.name); } }, { key: 'sector', label: t('lb.sector', 'Sector'), render: function (o) { return esc(sector(o.sector)); } }, { key: 'npr', label: t('lb.size', 'Indicative size'), num: true, render: function (o) { return O.fmt.nprShort(o.npr); } }, { key: 'route', label: t('lb.route', 'Route'), render: function (o) { return esc(o.route); } }], OPPS) + '</div>' +
      '<div class="grid grid-2"><div class="card card-pad"><h5>' + icon('factory', 'ic-sm') + ' ' + esc(t('lb.ind', 'Industrial areas')) + '</h5><p class="text-sm mb-0">' + IND_AREAS.map(function (x) { return esc(x[0]); }).join(' · ') + '</p></div><div class="card card-pad"><h5>' + icon('warehouse', 'ic-sm') + ' ' + esc(t('lb.sez', 'Special economic zones')) + '</h5><p class="text-sm mb-0">' + SEZS.map(function (x) { return esc(x[0]); }).join(' · ') + '</p></div></div></div>' +
      '<aside class="card card-pad lb-side" data-lbcard>' + parcelCard(PARCELS[0]) + '</aside></div>';
  }
})(window.OSSC);
