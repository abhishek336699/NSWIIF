/* =====================================================================
   Shared field renderer for metadata-driven forms (CAF, assisted mode on
   web and iPad, Form Builder preview). Field types:
   text, textarea, number, money, email, tel, date, select (single choice),
   yesno, multiselect (checkboxes; stored as "A, B"), file is handled by the
   documents step.
   Layout exception to the one-column form (Dec 2026): choice questions show
   their options side by side — Yes/No as two pills, a single choice with up
   to 6 short options as a radio grid ([data-single]), multi-select as a
   checkbox grid. Longer lists stay a dropdown; text, numbers, dates and
   uploads stay one column.
   O.cafUi.input(fd, value)              the control (data-k = field key)
   O.cafUi.fieldHtml(fd, d, pf, err)     label + control + help / error
   O.cafUi.read(el)                      value of a control (multi → "A, B")
   O.cafUi.bind(root, onChange)          wire every [data-k] control
   ===================================================================== */
(function (O) {
  'use strict';
  var esc = O.esc, icon = O.icon;

  function split(v) { return String(v || '').split(/\s*,\s*/).filter(Boolean); }
  var uid = 0;
  /* a single choice is shown as side-by-side options when it is short enough */
  function inline(fd) { var o = fd.type === 'yesno' ? ['Yes', 'No'] : (fd.options || []); return fd.type === 'yesno' || (o.length > 1 && o.length <= 6 && o.every(function (x) { return String(x).length <= 48; })); }

  function input(fd, v) {
    var a = ' data-k="' + esc(fd.key) + '"' + (fd.lock ? ' readonly' : '');
    if (fd.type === 'multiselect') {
      var cur = split(v);
      return '<div class="ms-group" data-k="' + esc(fd.key) + '" data-multi>' + (fd.options || []).map(function (o) {
        return '<label class="check"><input type="checkbox" value="' + esc(o) + '"' + (cur.indexOf(o) > -1 ? ' checked' : '') + (fd.lock ? ' disabled' : '') + '><span>' + esc(o) + '</span></label>';
      }).join('') + '</div>';
    }
    if ((fd.type === 'select' || fd.type === 'yesno') && inline(fd)) {
      var ro = fd.type === 'yesno' ? ['Yes', 'No'] : fd.options, nm = 'opt-' + (++uid);
      return '<div class="opt-group' + (fd.type === 'yesno' ? ' opt-yn' : '') + (fd.lock ? ' locked' : '') + '" role="radiogroup" data-k="' + esc(fd.key) + '" data-single>' + ro.map(function (o) {
        return '<label class="opt-pill"><input type="radio" name="' + nm + '" value="' + esc(o) + '"' + (o === v ? ' checked' : '') + (fd.lock ? ' disabled' : '') + '><span>' + esc(o) + '</span></label>';
      }).join('') + '</div>';
    }
    if (fd.type === 'select' || fd.type === 'yesno') {
      var opts = fd.type === 'yesno' ? ['Yes', 'No'] : (fd.options || []);
      return '<select class="select' + (fd.lock ? ' locked' : '') + '"' + a + '><option value="">Choose…</option>' + opts.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
    }
    if (fd.type === 'textarea') return '<textarea class="textarea" rows="3"' + a + '>' + esc(v) + '</textarea>';
    var t = { number: 'number', money: 'number', email: 'email', tel: 'tel', date: 'date' }[fd.type] || 'text', r = fd.validation || {};
    var lim = t === 'number' ? (r.min != null ? ' min="' + r.min + '"' : '') + (r.max != null ? ' max="' + r.max + '"' : '') : '';
    return '<input class="input' + (fd.lock ? ' locked' : '') + '" type="' + t + '"' + a + lim + ' value="' + esc(v) + '">';
  }

  function fieldHtml(fd, d, pf, err) {
    pf = pf || {}; d = d || { data: {} };
    var v = O.caf ? O.caf.value(d, pf, fd.key) : (d.data[fd.key] || '');
    var src = pf[fd.key] && pf[fd.key][1] && d.data[fd.key] == null && v ? pf[fd.key][1] : null;
    var shared = fd.usedBy && fd.usedBy.length > 1 ? '<span class="tag" title="Collected once for all selected approvals">' + icon('link', 'ic-sm') + 'Used by ' + fd.usedBy.map(function (x) { return O.agency(O.service(x).agency).short; }).filter(function (x, i, arr) { return arr.indexOf(x) === i; }).join(', ') + '</span>' : '';
    return '<div class="field' + (err ? ' has-err' : '') + '"><label>' + esc(fd.label) + (fd.required ? ' <span class="req">*</span>' : '') + (src ? ' ' + O.ui.sourceTag(src) : '') + ' ' + shared + '</label>' + input(fd, v) +
      (fd.lock ? '<span class="help">' + icon('lock', 'ic-sm') + ' From an agency system — cannot be edited here</span>'
        : err ? '<span class="err">' + icon('circle-alert', 'ic-sm') + ' ' + esc(fd.label) + ' ' + esc(err) + '</span>'
        : fd.help ? '<span class="help">' + esc(fd.help) + '</span>'
        : fd.type === 'multiselect' ? '<span class="help">Select all that apply.</span>' : '') + '</div>';
  }

  function read(el) {
    if (el.hasAttribute('data-single')) { var c = O.$('input:checked', el); return c ? c.value : ''; }
    if (el.hasAttribute('data-multi')) return O.$$('input:checked', el).map(function (c) { return c.value; }).join(', ');
    return el.value;
  }

  /* onChange(key, value, el) — debounced for typing, immediate for choices */
  function bind(root, onChange) {
    O.$$('[data-k]', root).forEach(function (el) {
      var k = el.getAttribute('data-k'), choice = el.tagName === 'SELECT' || el.hasAttribute('data-multi') || el.hasAttribute('data-single');
      el.addEventListener(choice ? 'change' : 'input', O.debounce(function () { onChange(k, read(el), el); }, choice ? 0 : 400));
    });
  }

  O.cafUi = { inline: inline, input: input, fieldHtml: fieldHtml, read: read, bind: bind, split: split };
})(window.OSSC);
