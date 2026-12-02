/* =====================================================================
   Simulated integrations (user rule 10): a short progress card that
   makes the user feel the portal is talking to another system.
   Each sequence lasts at most 3 seconds in total.

   O.simulate({
     system: 'nagarik' | 'connectips' | 'camis' | 'ird' | 'nid' | 'nrb' | 'nnsw' | 'otp' | 'esign' | 'agency',
     title, subtitle,               // optional overrides
     steps: ['Connecting…', 'Fetching…'],  // 1–4 messages
     result: 'Verified',            // final line
     qr: true                       // show a QR "scan with app" box (Nagarik App)
   }).then(...)
   ===================================================================== */
(function (O) {
  'use strict';

  var MAX_MS = 3000;

  /* Generic, clearly simulated system marks (not real logos) */
  var SYSTEMS = {
    nagarik:    { mark: 'NA',  name: 'Nagarik App',                  sub: 'Government of Nepal digital identity', color: '#003893' },
    nid:        { mark: 'NID', name: 'National ID (DoNIDCR)',        sub: 'National identity verification',     color: '#0b2d5c' },
    camis:      { mark: 'OCR', name: 'CAMIS — Office of the Company Registrar', sub: 'Company records',          color: '#264f8b' },
    ird:        { mark: 'IRD', name: 'IRD Taxpayer Portal',          sub: 'PAN / VAT records',                  color: '#1e6b52' },
    connectips: { mark: 'IPS', name: 'connectIPS (NCHL)',            sub: 'Secure payment gateway',             color: '#005aa9' },
    nrb:        { mark: 'NRB', name: 'Nepal Rastra Bank',            sub: 'Foreign investment recording',       color: '#7a5b00' },
    nnsw:       { mark: 'NSW', name: 'Nepal National Single Window', sub: 'Customs (Department of Customs)',    color: '#5a3d8a' },
    otp:        { mark: 'OTP', name: 'One-time password',            sub: 'SMS and email',                       color: '#264f8b' },
    esign:      { mark: 'DSC', name: 'Digital signature',            sub: 'Signing certificate',                color: '#264f8b' },
    agency:     { mark: 'API', name: 'Agency system',                sub: 'NSWIIF integration layer',             color: '#264f8b' },
    lookup:     { mark: 'WEB', name: 'Regulator status page',        sub: 'Public status lookup (read only)',     color: '#5b6b7f' },
    scan:       { mark: 'SCN', name: 'Document scanner',             sub: 'Scan to the Entity Locker',            color: '#264f8b' },
    bank:       { mark: 'BNK', name: 'Investor\'s bank',            sub: 'Inward remittance to NRB',             color: '#7a5b00' }
  };

  function qrSvg(text) {
    try {
      if (window.qrcode) {
        var q = window.qrcode(0, 'M'); q.addData(text); q.make();
        return q.createSvgTag({ cellSize: 3, margin: 0, scalable: true });
      }
    } catch (e) { /* fall through */ }
    return O.icon('qr-code', 'ic-xl');
  }

  O.qrSvg = qrSvg;

  O.simulate = function (opts) {
    opts = opts || {};
    var sys = SYSTEMS[opts.system] || SYSTEMS.agency;
    var steps = (opts.steps && opts.steps.length ? opts.steps : ['Connecting…', 'Fetching details…']).slice(0, 4);
    var per = Math.floor((MAX_MS - 500) / steps.length); // keep total ≤ 3 s, incl. the result beat
    /* inside a demo journey the simulation follows the playback speed, pauses with it, and ends at once on Previous */
    var demo = O.player && O.player.running && O.player.running(), scale = O.ai && O.ai.instant ? 0 : demo ? ((O.ai && O.ai.pace) || 1) : 1;
    var paused = function () { return demo && O.player.isPaused && O.player.isPaused(); }, aborted = function () { return demo && O.player.aborting && O.player.aborting(); };
    per = Math.round(per * scale);

    var back = document.createElement('div');
    back.className = 'modal-backdrop';
    back.innerHTML =
      '<div class="sim" role="dialog" aria-live="polite">' +
        '<div class="sim-head"><span class="sim-mark" style="color:' + sys.color + '">' + O.esc(sys.mark) + '</span>' +
        '<div><b>' + O.esc(opts.title || sys.name) + '</b><span>' + O.esc(opts.subtitle || sys.sub) + '</span></div></div>' +
        '<div class="sim-body">' +
          (opts.qr ? '<div class="sim-qr"><div class="qr">' + qrSvg('NSWIIF-DEMO-' + Date.now()) + '</div><div class="text-sm">Scan with <b>' + O.esc(sys.name) + '</b> on your phone, or approve the request sent to your registered mobile.</div></div>' : '') +
          '<ul class="sim-steps">' + steps.map(function (m) {
            return '<li><span class="s-ic">' + O.icon('circle', 'ic-sm') + '</span><span>' + O.esc(m) + '</span></li>';
          }).join('') + '</ul>' +
          '<div class="sim-result hidden">' + O.icon('circle-check') + '<span>' + O.esc(opts.result || 'Done') + '</span></div>' +
        '</div>' +
        '<div class="sim-foot">' + O.icon('flask-conical', 'ic-sm') + ' Simulated connection for demonstration — no real data is exchanged.</div>' +
      '</div>';
    document.body.appendChild(back);

    var lis = O.$$('.sim-steps li', back);
    return new Promise(function (resolve) {
      var i = 0;
      function tick() {
        if (aborted()) { back.remove(); resolve(false); return; }
        if (paused()) { setTimeout(tick, 100); return; }
        if (i > 0) {
          var prev = lis[i - 1];
          prev.className = 'done';
          prev.querySelector('.s-ic').innerHTML = O.icon('circle-check', 'ic-sm');
        }
        if (i < lis.length) {
          lis[i].className = 'active';
          lis[i].querySelector('.s-ic').innerHTML = '<span class="spinner" style="width:16px;height:16px;border-width:2px"></span>';
          i++;
          setTimeout(tick, per);
        } else {
          O.$('.sim-result', back).classList.remove('hidden');
          (function end(left) { if (aborted()) { back.remove(); resolve(false); return; } if (paused()) return setTimeout(function () { end(left); }, 100); if (left <= 0) { back.remove(); resolve(true); return; } setTimeout(function () { end(left - 100); }, 100); })(Math.round(450 * scale));
        }
      }
      tick();
    });
  };

  O.simulate.SYSTEMS = SYSTEMS;
})(window.OSSC);
