/* =====================================================================
   ECharts wrapper: one theme matching the tokens, auto-resize,
   disposal on route change, optional Nepal province map.
   ===================================================================== */
(function (O) {
  'use strict';

  var instances = [];
  /* Categorical (identity), validated with the dataviz validator (CVD ΔE ≥ 9, normal ≥ 19).
     Fixed order, never cycled; light hues carry labels or a table view. */
  var PALETTE = ['#2f6cc4', '#eb6834', '#1baf7a', '#6250d6', '#e87ba4', '#eda100'];
  /* Sequential (magnitude): one hue, light → dark */
  var SEQ = ['#e4ebf5', '#b9cfeb', '#86acdc', '#4f84c8', '#2f6cc4', '#1c3a66'];
  /* Status (state) — reserved, always with a label */
  var STATUS = { good: '#1e8e3e', warning: '#f29900', critical: '#c62828', neutral: '#9aa3af' };

  function registerTheme() {
    if (!window.echarts || registerTheme.done) return;
    registerTheme.done = true;
    window.echarts.registerTheme('ossc', {
      color: PALETTE,
      backgroundColor: 'transparent',
      textStyle: { fontFamily: 'Mukta, "Segoe UI", system-ui, sans-serif', color: '#3a475b' },
      title: { textStyle: { color: '#142033', fontWeight: 600, fontSize: 15 }, subtextStyle: { color: '#7a8596' } },
      legend: { textStyle: { color: '#3a475b' }, icon: 'roundRect', itemWidth: 12, itemHeight: 8 },
      tooltip: { backgroundColor: '#ffffff', borderColor: '#dde2e8', borderWidth: 1, textStyle: { color: '#142033', fontSize: 12 }, extraCssText: 'border-radius:8px;box-shadow:0 8px 24px rgba(16,32,64,.15);' },
      categoryAxis: { axisLine: { lineStyle: { color: '#c9d0da' } }, axisTick: { show: false }, axisLabel: { color: '#5d6a7d' }, splitLine: { show: false } },
      valueAxis: { axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#7a8596' }, splitLine: { lineStyle: { color: '#eceff3' } } },
      line: { symbol: 'circle', symbolSize: 8, lineStyle: { width: 2 }, smooth: false },
      bar: { barMaxWidth: 28, itemStyle: { borderRadius: [4, 4, 0, 0] } },
      gauge: { axisLine: { lineStyle: { color: [[1, '#e1e4ea']] } } }
    });
    if (window.OSSC_GEO_NEPAL) window.echarts.registerMap('nepal', window.OSSC_GEO_NEPAL);
  }

  function resizeAll() { instances.forEach(function (c) { if (!c.isDisposed()) c.resize(); }); }
  window.addEventListener('resize', O.debounce(resizeAll, 120));

  O.charts = {
    PALETTE: PALETTE, SEQ: SEQ, STATUS: STATUS, INK: '#142033', INK2: '#3a475b', MUTED: '#7a8596',
    /* Card with a chart and a Chart / Table toggle (table view = accessible alternative) */
    card: function (id, title, sub, tableHtml, opts) {
      opts = opts || {};
      return '<div class="card chart-card' + (opts.cls ? ' ' + opts.cls : '') + '"><div class="card-head"><div><h4>' + O.esc(title) + '</h4>' + (sub ? '<span class="text-xs text-muted">' + sub + '</span>' : '') + '</div>' +
        (tableHtml ? '<div class="seg-mini"><button class="on" data-view="chart" data-for="' + id + '">Chart</button><button data-view="table" data-for="' + id + '">Table</button></div>' : '') + '</div>' +
        '<div class="chart-body"><div class="chart" id="' + id + '" style="height:' + (opts.h || 300) + 'px"></div>' + (tableHtml ? '<div class="chart-table hidden" data-table-for="' + id + '">' + tableHtml + '</div>' : '') + '</div>' +
        (opts.foot ? '<div class="card-foot text-xs text-muted">' + opts.foot + '</div>' : '') + '</div>';
    },
    simpleTable: function (head, rows) {
      return '<div class="table-wrap"><table class="table"><thead><tr>' + head.map(function (h, i) { return '<th' + (i ? ' class="num"' : '') + '>' + O.esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + O.esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    },
    /* Create a chart in element (or selector). Returns the ECharts instance. */
    make: function (el, option) {
      registerTheme();
      if (typeof el === 'string') el = O.$(el);
      if (!el || !window.echarts) return null;
      var c = window.echarts.init(el, 'ossc', { renderer: 'canvas' });
      c.setOption(option);
      instances.push(c);
      if (window.ResizeObserver) { new ResizeObserver(function () { if (!c.isDisposed()) c.resize(); }).observe(el); }
      return c;
    },
    disposeAll: function () { instances.forEach(function (c) { if (!c.isDisposed()) c.dispose(); }); instances = []; },
    resizeAll: resizeAll,
    /* Small sparkline option */
    spark: function (data, color) {
      return {
        grid: { left: 0, right: 0, top: 2, bottom: 2 }, xAxis: { type: 'category', show: false, data: data.map(function (_, i) { return i; }) },
        yAxis: { type: 'value', show: false, min: 'dataMin' }, tooltip: { show: false },
        series: [{ type: 'line', data: data, showSymbol: false, smooth: true, lineStyle: { width: 2, color: color || '#264f8b' },
          areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: (color || '#264f8b') + '33' }, { offset: 1, color: (color || '#264f8b') + '00' }] } } }]
      };
    }
  };
})(window.OSSC);
