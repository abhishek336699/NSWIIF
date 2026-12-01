/* =====================================================================
   Seed data: the starting state of the demo (Reset demo returns here).
   All people, companies and numbers are INVENTED for demonstration.
   Bump SEED_VERSION whenever the shape of the seed changes.
   ===================================================================== */
(function (O) {
  'use strict';

  O.SEED_VERSION = 'b4-4';
  var TODAY = '2026-11-30'; // Monday — demo start date

  /* Working days back from TODAY (weekends skipped), for seeding dates */
  function wdAgo(n) {
    var d = O.parseDate(TODAY), k = 0;
    while (k < n) { d.setDate(d.getDate() - 1); if (d.getDay() !== 6 && d.getDay() !== 0) k++; }
    return O.isoDate(d);
  }
  function daysFrom(n) { var d = O.parseDate(TODAY); d.setDate(d.getDate() + n); return O.isoDate(d); }

  function app(id, biz, svc, status, startAgo, extra) {
    var s = O.service(svc) || { standard: 10, agency: '' };
    var a = Object.assign({
      id: id, businessId: biz, serviceId: svc, agency: s.agency, status: status,
      submittedAt: startAgo != null ? wdAgo(startAgo) : null,
      clock: { start: startAgo != null ? wdAgo(startAgo) : null, standard: s.standard, pauses: [], stoppedAt: null },
      assignedTo: null, priority: 'normal', timeline: [], queries: [], flags: [], docs: [], bundle: null, form: {}
    }, extra || {});
    if (a.submittedAt) a.timeline.push({ at: a.submittedAt + 'T10:15', status: 'submitted', by: 'system', note: 'Submitted through the NSWIIF; fee paid' });
    if (['scrutiny', 'query', 'replied', 'referred', 'escalated', 'approved'].indexOf(status) > -1 && a.submittedAt) {
      a.timeline.push({ at: wdAgo(Math.max(0, startAgo - 1)) + 'T11:00', status: 'scrutiny', by: a.assignedTo || 'system', note: 'Picked up by the agency desk' });
    }
    if (status === 'approved' && a.clock.start) { a.clock.stoppedAt = wdAgo(Math.max(0, startAgo - 3)); a.timeline.push({ at: a.clock.stoppedAt + 'T15:30', status: 'approved', by: 'system', note: 'Approved' }); }
    if (status === 'escalated') a.timeline.push({ at: wdAgo(4) + 'T09:00', status: 'escalated', by: 'system', note: 'Time standard breached — escalated to the NSWIIF Coordinator' });
    return a;
  }

  /* inspection record with its agencies' checklists (answers given for completed ones) */
  function insp(o) {
    o.checklist = {}; o.photos = []; o.signatures = {}; o.acks = o.acks || {}; o.inspectorId = 'u-desk'; o.apps = o.appId ? [o.appId] : []; o.createdAt = (o.history[0] || {}).at;
    o.agencies.forEach(function (a) { o.checklist[a] = ((O.engine && O.engine.CHECKLISTS[a]) || []).map(function (q, i) { return { q: q, ans: o.done ? (o.done[i] === 0 ? 'no' : 'yes') : null, comment: '' }; }); });
    delete o.done; return o;
  }
  function biz(id, name, sector, activity, prov, dist, inv, fshare, status) {
    return { id: id, name: name, type: fshare >= 100 ? 'foreign' : fshare > 0 ? 'jv' : 'domestic', status: status, sector: sector, activity: activity, location: { province: prov, district: dist, municipality: '', ward: 1 },
      investment: inv, foreignShare: fshare, uid: 'NSWIIF-B-' + id.slice(2).toUpperCase(), companyNo: '2' + Math.abs(id.charCodeAt(2) * 7919 % 90000) + '/080/081', pan: '61' + (id.charCodeAt(3) * 104729 % 9000000), completeness: 80,
      profile: { legalForm: 'Private limited company', shareholders: [], directors: [], products: activity, capacity: activity, employees: { nepali: 120, foreign: 4 } } };
  }
  /* Spec §19.7: distinct volumes, services and stages for every participating organisation */
  function orgQueues() {
    var n = 4950, out = [];
    var T = [
      ['OCR', [['b-kgs', 'OCR-REG', 'submitted', 1], ['b-hpp', 'OCR-SHARE', 'scrutiny', 3], ['b-ktd', 'OCR-AMEND', 'approved', 9], ['b-smx', 'OCR-NAME', 'approved', 4], ['b-dmc', 'OCR-COPY', 'scrutiny', 1], ['b-bdp', 'OCR-AMEND', 'query', 6]]],
      ['DOC', [['b-bdp', 'DOC-EXEMPT', 'scrutiny', 4], ['b-ktd', 'DOC-EXEMPT', 'approved', 12], ['b-kgs', 'DOC-EXIM', 'submitted', 1]]],
      ['DOIMM', [['b-ktd', 'IMM-BIZ', 'scrutiny', 3], ['b-dmc', 'IMM-PROJ', 'approved', 8], ['b-hpp', 'IMM-RES', 'replied', 9], ['b-kgs', 'IMM-BIZ', 'submitted', 0]]],
      ['NTA', [['b-ktd', 'NTA-LIC', 'scrutiny', 8, { missingDocs: ['spectrum-requirements'] }], ['b-ktd', 'NTA-SPEC', 'submitted', 2]]],
      ['DOI', [['b-hpp', 'DOI-IND', 'submitted', 1], ['b-dmc', 'DOI-RENEW', 'approved', 7], ['b-kgs', 'DOI-FDI', 'replied', 11]]],
      ['DOLOS', [['b-dmc', 'DOLOS-WP', 'scrutiny', 6, { expiredDocs: ['passport'] }], ['b-bdp', 'DOLOS-WP', 'query', 9], ['b-ktd', 'DOLOS-WPR', 'approved', 5], ['b-hpp', 'DOLOS-WP', 'submitted', 1], ['b-thp', 'DOLOS-WP', 'escalated', 14]]],
      ['IRD', [['b-kgs', 'IRD-PAN', 'scrutiny', 2], ['b-smx', 'IRD-TCC', 'approved', 4], ['b-bdp', 'IRD-VAT', 'submitted', 1]]],
      ['MOFE', [['b-hpp', 'MOFE-EIA', 'scrutiny', 40, { missingDocs: ['public-hearing'], inconsistent: [{ title: 'Installed capacity differs', why: 'EIA report: 25 MW (p. 14) · application: 32 MW.', query: 'The EIA report assesses a 25 MW plant (page 14) but the application states 32 MW. Please confirm the capacity, or submit a supplementary EIA for the revised capacity.', dpr: 'EIA report assesses 25 MW; application states 32 MW' }] }], ['b-smx', 'MOFE-IEE', 'query', 25], ['b-kgs', 'MOFE-FOREST', 'referred', 30]]],
      ['MOLMCPA', [['b-kgs', 'LAND-LEASE', 'scrutiny', 45, { missingFields: ['Lease period (years)'] }], ['b-smx', 'LAND-LEASE', 'escalated', 75]]],
      ['MOPIT', [['b-bdp', 'MOPIT-REVIEW', 'scrutiny', 12], ['b-ktd', 'MOPIT-REVIEW', 'submitted', 2]]],
      ['DOED', [['b-kgs', 'DOED-SURVEY', 'scrutiny', 18], ['b-kgs', 'DOED-GRID', 'submitted', 3]]],
      ['NEA', [['b-ktd', 'NEA-PERM', 'scrutiny', 9], ['b-dmc', 'NEA-PERM', 'approved', 15], ['b-hpp', 'NEA-TEMP', 'replied', 6]]],
      ['DOMG', [['b-smx', 'DOMG-MINE', 'scrutiny', 4, { missingDocs: ['mining-scheme'] }]]],
      ['NRB', [['b-kgs', 'NRB-FDI', 'scrutiny', 7, { checkFail: [{ item: 'Inflow amount matches the FDI approval', why: 'SWIFT message: USD 4.2 million · FDI approval: USD 5.0 million.', query: 'The SWIFT inflow (USD 4.2 million) is less than the approved FDI (USD 5.0 million). Please confirm whether the balance will follow, and attach the bank certificate for each tranche.' }] }], ['b-ktd', 'NRB-LOAN', 'query', 16], ['b-dmc', 'NRB-REPAT', 'approved', 14], ['b-hpp', 'NRB-FX', 'submitted', 1]]]
    ];
    T.forEach(function (o) {
      o[1].forEach(function (r) {
        var a = app('NSWIIF-2026-00' + (n++), r[0], r[1], r[2], r[3], Object.assign({ assignedTo: r[2] === 'submitted' ? null : 'u-desk' }, r[4] || {}));
        if (r[2] === 'query' || r[2] === 'replied') {
          var asked = wdAgo(Math.max(1, Math.floor(r[3] / 2)));
          a.queries.push({ id: 'q-' + a.id, round: 1, text: 'Please submit the missing supporting document listed in the checklist and confirm the figures in section 3.', by: 'u-desk', at: asked + 'T13:10', due: addWd(asked, 7),
            reply: r[2] === 'replied' ? { text: 'The document is now attached and the figures are confirmed as per the audited report.', at: wdAgo(1) + 'T10:30', docs: [] } : null });
          a.clock.pauses.push({ from: asked, to: r[2] === 'replied' ? wdAgo(1) : null, reason: 'Query raised — waiting for investor' });
          a.timeline.push({ at: asked + 'T13:10', status: 'query', by: 'u-desk', note: 'Query raised' });
          if (r[2] === 'replied') a.timeline.push({ at: wdAgo(1) + 'T10:30', status: 'replied', by: 'investor', note: 'Clarification submitted by the investor' });
        }
        if (r[2] === 'referred') a.timeline.push({ at: wdAgo(5) + 'T12:00', status: 'referred', by: 'u-desk', note: 'Referred to DoED and MoLMCPA for comment' });
        out.push(a);
      });
    });
    return out;
  }

  O.seed = function () {
    var QUEUES = orgQueues();
    var byS = function (b, svc) { return (QUEUES.find(function (a) { return a.businessId === b && a.serviceId === svc; }) || {}).id; };
    var journeyB = app('NSWIIF-2026-004812', 'b-nsc', 'DOI-IND', 'scrutiny', 10, {
      assignedTo: 'u-desk', priority: 'high',
      docs: ['d-nsc-inc', 'd-nsc-pan', 'd-nsc-moa', 'd-nsc-lease', 'd-nsc-report', 'd-nsc-iee', 'd-nsc-board'],
      form: { capacity: '3,000 tonnes of clinker per day', investment: 9800000000, products: 'Ordinary Portland Cement, Portland Pozzolana Cement', employmentNepali: 420, employmentForeign: 12, landArea: '42 ropani (lease)', startDate: '2027-04-01' }
    });
    var queried = app('NSWIIF-2026-004870', 'b-thp', 'DOI-INC', 'query', 12, { assignedTo: 'u-desk' });
    /* §14: a query the investor has answered (back with the agency) */
    var answered = app('NSWIIF-2026-004798', 'b-thp', 'NEA-TEMP', 'replied', 9, { assignedTo: 'u-desk' });
    answered.queries.push({ id: 'q-seed-2', round: 1, text: 'Please submit the single-line diagram of the construction power connection and the load schedule.', by: 'u-desk', at: wdAgo(5) + 'T11:40', due: addWd(wdAgo(5), 7), reply: { text: 'The single-line diagram and the load schedule (250 kVA) are attached.', at: wdAgo(1) + 'T09:50', docs: [] } });
    answered.clock.pauses.push({ from: wdAgo(5), to: wdAgo(1), reason: 'Query raised — waiting for investor' });
    answered.timeline.push({ at: wdAgo(5) + 'T11:40', status: 'query', by: 'u-desk', note: 'Query raised' }, { at: wdAgo(1) + 'T09:50', status: 'replied', by: 'u-cons', note: 'Investor replied' });
    queried.queries.push({ id: 'q-seed-1', round: 1, text: 'Please attach the audited financial statements for FY 2081/82 and the tax clearance certificate.', by: 'u-desk', at: wdAgo(3) + 'T14:20', due: addWd(wdAgo(3), 7), reply: null });
    queried.clock.pauses.push({ from: wdAgo(3), to: null, reason: 'Query raised — waiting for investor' });
    queried.timeline.push({ at: wdAgo(3) + 'T14:20', status: 'query', by: 'u-desk', note: 'Query raised' });

    return {
      meta: {
        seedVersion: O.SEED_VERSION,
        today: TODAY, seq: 5000,
        /* Demo holiday calendar (admin master data) — illustrative */
        holidays: ['2026-12-25', '2027-01-11', '2027-01-15', '2027-02-19', '2027-03-08']
      },
      session: { personaId: null, loggedIn: false, businessId: 'b-avr', orgId: 'DOI', kyaDraft: null },

      /* ---------- Demo personas (fictional) ---------- */
      users: [
        /* Spec §1: only four demonstration profiles */
        { id: 'u-cons',  name: 'Sabina Shrestha', role: 'investor', demo: true, title: 'Investor — authorised representative of 4 companies', businesses: ['b-avr', 'b-haf', 'b-nsc', 'b-thp'], device: 'web', kyc: 'verified', nationality: 'Nepali', email: 'sabina@everestadvisory.example', mobile: '+977 98410 77881', color: '#8e5bd0' },
        { id: 'u-desk',  name: 'Anjana K.C.',     role: 'agency',   demo: true, title: 'Agency officer', device: 'web', color: '#3b78d8' },
        { id: 'u-case',  name: 'Bikash Thapa',    role: 'manager',  demo: true, title: 'NSWIIF Manager, IPF Directorate, Invest Nepal', agency: 'OIBN', device: 'web', color: '#00a3a3' },
        { id: 'u-admin', name: 'Kritika Rai',     role: 'admin',    demo: true, title: 'System Administrator, NSWIIF', agency: 'OIBN', device: 'web', color: '#5f6773' },
        /* Brief 2 §10: NSWIIF Case Managers assist investors (not an approval authority) */
        { id: 'u-cm',    name: 'Sushila Rana',    role: 'casemanager', demo: true, title: 'Case Manager, NSWIIF, Invest Nepal', agency: 'OIBN', device: 'web', color: '#1baf7a', mobile: '+977 98510 22014' },
        { id: 'u-cm2',   name: 'Nirmala Bhattarai', role: 'casemanager', demo: false, title: 'Case Manager, NSWIIF, Invest Nepal', agency: 'OIBN', device: 'web', color: '#6250d6' }
      ],

      /* ---------- Investment cases: one per business; the NSWIIF assigns a Case Manager (SoP p.40, Annex 8) ---------- */
      caseLog: [
        { id: 'cl-s1', caseId: 'CASE-2026-004', at: wdAgo(1) + 'T15:20', by: 'u-cm', byRole: 'casemanager', text: 'Aftercare AC-2026-0298: asked the Department of Immigration about a business visa for a food technologist', ref: 'AC-2026-0298' },
        { id: 'cl-s2', caseId: 'CASE-2026-004', at: wdAgo(5) + 'T14:30', by: 'u-cm', byRole: 'casemanager', text: 'Aftercare AC-2026-0298: started work on the request', ref: 'AC-2026-0298' },
        { id: 'cl-s3', caseId: 'CASE-2026-004', at: wdAgo(8) + 'T11:00', by: 'u-cm', byRole: 'casemanager', text: 'Aftercare AC-2026-0311: resolved — NEA connected the three-phase supply', ref: 'AC-2026-0311' },
        { id: 'cl-s4', caseId: 'CASE-2026-002', at: wdAgo(6) + 'T10:15', by: 'u-cm', byRole: 'casemanager', text: 'Uploaded the revised hydrology report to the Entity Locker on behalf of the investor' },
        { id: 'cl-s5', caseId: 'CASE-2026-011', at: wdAgo(9) + 'T16:40', by: 'u-cm', byRole: 'casemanager', text: 'Explained the approval roadmap to the investor at the NSWIIF desk' },
        { id: 'cl-s6', caseId: 'CASE-2026-009', at: wdAgo(12) + 'T12:00', by: 'u-cm', byRole: 'casemanager', text: 'Followed up the DoI query on the lease deed with the company secretary' }
      ],
      cases: [
        { id: 'CASE-2026-011', businessId: 'b-avr', investorId: 'u-cons', caseManagerId: 'u-cm', assignedAt: wdAgo(40) },
        { id: 'CASE-2026-004', businessId: 'b-haf', investorId: 'u-cons', caseManagerId: 'u-cm', assignedAt: wdAgo(160) },
        { id: 'CASE-2026-002', businessId: 'b-thp', investorId: 'u-cons', caseManagerId: 'u-cm', assignedAt: wdAgo(220) },
        { id: 'CASE-2026-009', businessId: 'b-nsc', investorId: 'u-cons', caseManagerId: 'u-cm', assignedAt: wdAgo(70) },
        { id: 'CASE-2026-013', businessId: 'b-kgs', investorName: 'Omar Al Mansoori', caseManagerId: 'u-cm2', assignedAt: wdAgo(55) },
        { id: 'CASE-2026-006', businessId: 'b-bdp', investorName: 'Hiroshi Tanaka', caseManagerId: 'u-cm2', assignedAt: wdAgo(120) },
        { id: 'CASE-2026-010', businessId: 'b-ktd', investorName: 'Lim Wei Jie', caseManagerId: 'u-cm2', assignedAt: wdAgo(90) },
        { id: 'CASE-2026-012', businessId: 'b-hpp', investorName: 'Farhana Rahman', caseManagerId: 'u-cm2', assignedAt: wdAgo(60) },
        { id: 'CASE-2026-003', businessId: 'b-dmc', investorName: 'Anil Kapoor Sharma', caseManagerId: 'u-cm2', assignedAt: wdAgo(200) },
        { id: 'CASE-2026-014', businessId: 'b-smx', investorName: 'Chen Hao', caseManagerId: null, assignedAt: null }
      ],

      /* ---------- Businesses (brief §9.5, adjusted to the NPR 6 bn Invest Nepal threshold) ---------- */
      businesses: [
        { id: 'b-avr', name: 'Annapurna Valley Resorts Pvt. Ltd.', nameNe: 'अन्नपूर्ण भ्याली रिसोर्ट्स प्रा. लि.', type: 'jv', status: 'new',
          sector: 'tourism', activity: 'Luxury hotel and integrated resort (60 rooms)', location: { province: 'Gandaki', district: 'Kaski', municipality: 'Pokhara Metropolitan City', ward: 17 },
          investment: 7200000000, foreignShare: 60, uid: 'NSWIIF-B-000184', companyNo: null, pan: null, completeness: 30,
          profile: { legalForm: 'Private limited company (proposed)', authorisedCapital: 2500000000, paidUpCapital: null,
            shareholders: [{ name: 'Nordic Hospitality AS', nationality: 'Norway', share: 60 }, { name: 'Machhapuchhre Holdings Pvt. Ltd.', nationality: 'Nepal', share: 40 }],
            directors: [{ name: 'Ingrid Larsen', nationality: 'Norwegian', role: 'Director' }, { name: 'Prakash Gurung', nationality: 'Nepali', role: 'Director' }],
            products: 'Accommodation, food and beverage, conference and wellness services', capacity: '60 rooms, 120 beds', employees: { nepali: 136, foreign: 4 } } },
        { id: 'b-haf', name: 'Himal Agro Foods Pvt. Ltd.', nameNe: 'हिमाल एग्रो फुड्स प्रा. लि.', type: 'domestic', status: 'operating',
          sector: 'agro', activity: 'Fruit and vegetable processing unit', location: { province: 'Bagmati', district: 'Chitwan', municipality: 'Bharatpur Metropolitan City', ward: 11 },
          investment: 450000000, foreignShare: 0, uid: 'NSWIIF-B-000092', companyNo: '187654/074/075', pan: '609876543', completeness: 88,
          profile: { legalForm: 'Private limited company', incorporated: '2017-09-12', authorisedCapital: 200000000, paidUpCapital: 150000000,
            shareholders: [{ name: 'Ramesh Adhikari', nationality: 'Nepal', share: 70 }, { name: 'Sita Adhikari', nationality: 'Nepal', share: 30 }],
            directors: [{ name: 'Ramesh Adhikari', nationality: 'Nepali', role: 'Managing Director' }], products: 'Juices, pickles, dried vegetables', capacity: '25 tonnes per day', employees: { nepali: 86, foreign: 0 } } },
        { id: 'b-thp', name: 'Trishuli Hydro Power Ltd.', nameNe: 'त्रिशूली हाइड्रो पावर लि.', type: 'jv', status: 'construction',
          sector: 'energy', activity: 'Run-of-river hydropower project, 25 MW', location: { province: 'Bagmati', district: 'Nuwakot', municipality: 'Bidur Municipality', ward: 4 },
          investment: 6400000000, foreignShare: 49, uid: 'NSWIIF-B-000057', companyNo: '154321/072/073', pan: '605443221', completeness: 94,
          profile: { legalForm: 'Public limited company', incorporated: '2015-12-02', authorisedCapital: 2000000000, paidUpCapital: 1600000000,
            shareholders: [{ name: 'Himalayan Power Partners Pte. Ltd.', nationality: 'Singapore', share: 49 }, { name: 'Nuwakot Energy Holdings', nationality: 'Nepal', share: 51 }],
            directors: [{ name: 'Rajan Shrestha', nationality: 'Nepali', role: 'Chairman' }], products: 'Electricity sold to NEA under PPA', capacity: '25 MW', employees: { nepali: 310, foreign: 6 } } },
        { id: 'b-nsc', name: 'Nilgiri Cement Industries Pvt. Ltd.', nameNe: 'नीलगिरि सिमेन्ट इन्डस्ट्रिज प्रा. लि.', type: 'jv', status: 'setup',
          sector: 'manufacturing', activity: 'Clinker and cement plant, 3,000 tonnes per day', location: { province: 'Lumbini', district: 'Palpa', municipality: 'Tansen Municipality', ward: 6 },
          investment: 9800000000, foreignShare: 51, uid: 'NSWIIF-B-000163', companyNo: '201876/080/081', pan: '612345678', completeness: 76,
          profile: { legalForm: 'Private limited company', incorporated: '2023-08-01', authorisedCapital: 9800000000, paidUpCapital: 4900000000,
            shareholders: [{ name: 'Ganga Cement Holdings Ltd.', nationality: 'India', share: 51 }, { name: 'Palpa Industrial Group', nationality: 'Nepal', share: 49 }],
            directors: [{ name: 'Arvind Mehta', nationality: 'Indian', role: 'Director' }, { name: 'Krishna Bahadur Thapa', nationality: 'Nepali', role: 'Managing Director' }],
            products: 'Ordinary Portland Cement, Portland Pozzolana Cement', capacity: '3,000 tonnes of clinker per day', employees: { nepali: 420, foreign: 12 } } },
        /* Other investors' companies (no demo login) — give every organisation its own queue */
        biz('b-kgs', 'Western Terai Solar Park Pvt. Ltd.', 'energy', 'Solar farm, 120 MW', 'Lumbini', 'Kapilvastu', 11.5e9, 100, 'setup'),
        biz('b-bdp', 'Birgunj Dry Port Operations Ltd.', 'transport', 'Dry port expansion (PPP)', 'Madhesh', 'Parsa', 8.6e9, 40, 'construction'),
        biz('b-ktd', 'Kathmandu Valley Data Centre Pvt. Ltd.', 'ict', 'Tier III data centre and cloud services', 'Bagmati', 'Lalitpur', 6.9e9, 70, 'construction'),
        biz('b-hpp', 'Hetauda Pharmaceutical Park Pvt. Ltd.', 'manufacturing', 'Pharmaceutical manufacturing park', 'Bagmati', 'Makwanpur', 7.4e9, 35, 'setup'),
        biz('b-dmc', 'Dhulikhel Medical City Pvt. Ltd.', 'health', 'Hospital and medical college', 'Bagmati', 'Kavrepalanchok', 6.2e9, 30, 'operating'),
        biz('b-smx', 'Siwalik Minerals and Cement Pvt. Ltd.', 'mining', 'Limestone mining for cement', 'Lumbini', 'Palpa', 6.4e9, 49, 'setup')
      ],

      /* ---------- Applications ---------- */
      applications: [
        journeyB, answered,
        app('NSWIIF-2026-004833', 'b-thp', 'DOI-AMEND', 'scrutiny', 7, { assignedTo: 'u-desk', docs: ['d-thp-gen'] }),
        app('NSWIIF-2026-004845', 'b-thp', 'DOI-RENEW', 'scrutiny', 5, { assignedTo: 'u-desk', docs: ['d-thp-gen'] }),
        app('NSWIIF-2026-004790', 'b-nsc', 'DOI-TTA', 'scrutiny', 13, { assignedTo: 'u-desk', priority: 'high' }),
        app('NSWIIF-2026-004851', 'b-nsc', 'DOI-FDI', 'scrutiny', 4, { assignedTo: 'u-desk' }),
        queried,
        app('NSWIIF-2026-004902', 'b-haf', 'DOI-AMEND', 'submitted', 1, {}),
        app('NSWIIF-2026-004377', 'b-thp', 'DOED-GEN', 'referred', 41, {}),
        app('NSWIIF-2026-004121', 'b-thp', 'NEA-PPA', 'escalated', 64, {}),
        app('NSWIIF-2026-003980', 'b-haf', 'IRD-TCC', 'approved', 20, {}),
        /* Annapurna Valley Resorts — plan PLAN-AVR-1: some approvals applied, others pending */
        app('NSWIIF-2026-004701', 'b-avr', 'OCR-REG', 'approved', 18, { planId: 'PLAN-AVR-1', cafId: 'CAF-004700' }),
        app('NSWIIF-2026-004702', 'b-avr', 'IRD-PAN', 'approved', 15, { planId: 'PLAN-AVR-1', cafId: 'CAF-004700' }),
        app('NSWIIF-2026-004703', 'b-avr', 'DOI-FDI', 'scrutiny', 6, { planId: 'PLAN-AVR-1', cafId: 'CAF-004700', assignedTo: 'u-desk' })
      ].concat(QUEUES),

      documents: [
        { id: 'd-haf-inc', businessId: 'b-haf', type: 'incorporation', title: 'Certificate of Incorporation', issuer: 'Office of the Company Registrar', number: '187654/074/075', issued: '2017-09-12', expiry: null, status: 'issued', kind: 'issued' },
        { id: 'd-haf-pan', businessId: 'b-haf', type: 'pan', title: 'PAN certificate', issuer: 'Inland Revenue Department', number: '609876543', issued: '2017-09-20', expiry: null, status: 'issued', kind: 'issued' },
        { id: 'd-haf-ind', businessId: 'b-haf', type: 'industry-reg', title: 'Industry registration certificate', issuer: 'Department of Industry', number: 'DOI-IR-2074-1182', issued: '2017-10-30', expiry: daysFrom(58), status: 'issued', kind: 'issued' },
        { id: 'd-haf-lease', businessId: 'b-haf', type: 'lease-deed', title: 'Factory land lease deed', issuer: 'Self-uploaded', number: 'LD-CTW-0441', issued: '2021-04-02', expiry: '2031-04-01', status: 'verified', kind: 'uploaded' },

        { id: 'd-nsc-inc', businessId: 'b-nsc', type: 'incorporation', title: 'Certificate of Incorporation', issuer: 'Office of the Company Registrar', number: '201876/080/081', issued: '2023-08-01', expiry: null, status: 'issued', kind: 'issued', fields: { name: 'Nilgiri Cement Industries Pvt. Ltd.' }, usedIn: ['NSWIIF-2026-004812'] },
        { id: 'd-nsc-pan', businessId: 'b-nsc', type: 'pan', title: 'PAN certificate', issuer: 'Inland Revenue Department', number: '612345678', issued: '2023-08-09', expiry: null, status: 'issued', kind: 'issued', fields: { name: 'Nilgiri Cement Industries Pvt. Ltd.' }, usedIn: ['NSWIIF-2026-004812'] },
        { id: 'd-nsc-moa', businessId: 'b-nsc', type: 'moa', title: 'Memorandum of Association', issuer: 'Office of the Company Registrar', number: '201876/080/081', issued: '2023-08-01', expiry: null, status: 'issued', kind: 'issued', pages: 14, fields: { name: 'Nilgiri Cement Industries Pvt. Ltd.', capital: 9800000000, capitalPage: 3 }, usedIn: ['NSWIIF-2026-004812'] },
        { id: 'd-nsc-lease', businessId: 'b-nsc', type: 'lease-deed', title: 'Land lease deed (plant site)', issuer: 'Self-uploaded', number: 'LD-PLP-2210', issued: '2021-11-15', expiry: '2026-11-14', status: 'self', kind: 'uploaded', pages: 6, usedIn: ['NSWIIF-2026-004812'] },
        { id: 'd-nsc-report', businessId: 'b-nsc', type: 'project-report', title: 'Detailed project report', issuer: 'Self-uploaded', number: 'DPR-v2.1', issued: '2026-09-18', expiry: null, status: 'self', kind: 'uploaded', pages: 186, fields: { name: 'Nilgiri Cement Industries Pvt. Ltd.', capital: 9500000000, capitalPage: 12 }, usedIn: ['NSWIIF-2026-004812'] },
        { id: 'd-nsc-iee', businessId: 'b-nsc', type: 'iee', title: 'IEE approval letter', issuer: 'Ministry of Industry, Commerce and Supplies', number: 'MoICS-IEE-2083-114', issued: '2026-10-02', expiry: null, status: 'issued', kind: 'issued', usedIn: ['NSWIIF-2026-004812'] },
        { id: 'd-nsc-board', businessId: 'b-nsc', type: 'board-resolution', title: 'Board resolution to apply', issuer: 'Self-uploaded', number: 'BR-2026-07', issued: '2026-11-02', expiry: null, status: 'self', kind: 'uploaded', usedIn: ['NSWIIF-2026-004812'] },
        /* Prepared for journey B, step 4: the investor's renewed lease and corrected report */
        { id: 'd-nsc-lease2', businessId: 'b-nsc', type: 'lease-deed', title: 'Land lease deed (plant site) — renewed', issuer: 'Land Revenue Office, Palpa', number: 'LD-PLP-2210/R1', issued: '2026-11-20', expiry: '2036-11-19', status: 'verified', kind: 'uploaded', pages: 6 },
        { id: 'd-nsc-report2', businessId: 'b-nsc', type: 'project-report', title: 'Detailed project report — revised', issuer: 'Self-uploaded', number: 'DPR-v2.2', issued: '2026-11-26', expiry: null, status: 'self', kind: 'uploaded', pages: 186, fields: { name: 'Nilgiri Cement Industries Pvt. Ltd.', capital: 9800000000, capitalPage: 12 } },

        { id: 'd-thp-gen', businessId: 'b-thp', type: 'licence', title: 'Generation licence', issuer: 'Department of Electricity Development', number: 'DOED-GL-2078-033', issued: '2021-06-10', expiry: '2051-06-09', status: 'issued', kind: 'issued' },
        { id: 'd-thp-inc', businessId: 'b-thp', type: 'incorporation', title: 'Certificate of Incorporation', issuer: 'Office of the Company Registrar', number: '154321/072/073', issued: '2015-12-02', expiry: null, status: 'issued', kind: 'issued' }
      ],

      kyaPlans: [],
      /* Spec §13: project ↔ business, plan ↔ project; plans lock once an application uses them */
      projects: [
        { id: 'PRJ-AVR', businessId: 'b-avr', name: 'Annapurna Valley Resort — 60 rooms, Pokhara', stage: 'pre-establishment', established: false },
        { id: 'PRJ-HAF', businessId: 'b-haf', name: 'Himal Agro Foods processing unit, Bharatpur', stage: 'post-establishment', established: true, establishedOn: '2018-03-15' },
        { id: 'PRJ-NSC', businessId: 'b-nsc', name: 'Nilgiri Cement plant, Palpa', stage: 'pre-establishment', established: false },
        { id: 'PRJ-THP', businessId: 'b-thp', name: 'Trishuli 25 MW hydropower, Nuwakot', stage: 'pre-establishment', established: false }
      ],
      plans: [
        { id: 'PLAN-AVR-1', projectId: 'PRJ-AVR', businessId: 'b-avr', userId: 'u-cons', title: 'Hotel or resort — Pokhara Metropolitan City', createdAt: wdAgo(22) + 'T16:40', source: 'guided',
          answers: O.clone(O.data.KYA_SAMPLE), approvals: O.data.KYA_RULES.filter(function (r) { return r.when(O.data.KYA_SAMPLE); }).map(function (r) { return r.svc; }) /* rules applied directly: the engine reads the store, which is being seeded */, conversation: [
            { from: 'bot', text: 'Namaste! I am NSWIIF AI. I will work out which approvals your project needs. Shall I ask you a few questions, or would you like to describe the project in your own words?' },
            { from: 'user', text: 'Ask me questions' }, { from: 'bot', text: 'Who is investing — a Nepali investor, a foreign investor, or a joint venture?' }, { from: 'user', text: 'Joint venture' },
            { from: 'bot', text: 'Which sector is the project in?' }, { from: 'user', text: 'Tourism — a hotel or resort' }, { from: 'bot', text: 'How many beds will the hotel have?' }, { from: 'user', text: '120 beds' },
            { from: 'bot', text: 'Where will it be located?' }, { from: 'user', text: 'Pokhara Metropolitan City, Kaski, Gandaki' }, { from: 'bot', text: 'Will you own the land, lease it, or acquire it?' }, { from: 'user', text: 'Lease private land' },
            { from: 'bot', text: 'Thank you. Your project needs **12 approvals** from **11 organisations**, in three stages. I have saved this plan to your Investor Workspace.' }
          ], locked: true }
      ],
      /* §14: an application form saved as a draft (plan PLAN-AVR-1, not yet submitted) */
      drafts: [{ id: 'CAF-004990-21', businessId: 'b-avr', services: ['NRB-FDI'], source: 'plan', planId: 'PLAN-AVR-1', data: {}, docs: {}, step: 'service', createdAt: wdAgo(2) + 'T16:05', savedAt: wdAgo(2) + 'T16:20', status: 'draft' }],
      payments: [
        { id: 'PAY-77120394', businessId: 'b-nsc', method: 'connectIPS', amount: 25500, status: 'success', at: wdAgo(10) + 'T10:12', ref: 'CIPS-551902', lines: [{ svc: 'DOI-IND', agency: 'DOI', amount: 25000 }] }
      ],
      notifications: [
        { id: 'nt-1', to: 'u-cons', type: 'expiry', icon: 'calendar-x', title: 'Licence expiring in 58 days', body: 'Industry registration certificate DOI-IR-2074-1182 expires soon. Renew now to avoid penalties.', link: '#/M14-01', channels: ['app', 'sms', 'email'], at: TODAY + 'T08:00', read: false },
        { id: 'nt-2', to: 'role:agency', type: 'sla_risk', icon: 'timer', title: '3 cases due today', body: 'Three applications in your queue reach their time standard today.', link: '#/M11-02', channels: ['app'], at: TODAY + 'T08:05', read: false },
        { id: 'nt-3', to: 'u-cons', type: 'query', icon: 'message-circle-question', title: 'Query raised', body: 'NSWIIF-2026-004870 — Industrial incentives: please attach audited statements and tax clearance.', link: '#/M10-02/NSWIIF-2026-004870', channels: ['app', 'sms', 'email'], at: wdAgo(3) + 'T14:21', read: false }
      ],
      /* Inter-agency consultations, different for each organisation (spec §19.7) */
      consultations: [
        { id: 'ic-1', appId: byS('b-kgs', 'MOFE-FOREST'), from: 'MOFE', to: 'DOED', question: 'Please confirm the survey licence boundary for the forest area requested (14.2 ha).', due: addWd(wdAgo(5), 5), at: wdAgo(5), reply: null },
        { id: 'ic-2', appId: byS('b-kgs', 'MOFE-FOREST'), from: 'MOFE', to: 'MOLMCPA', question: 'Is any part of the requested area private or guthi land?', due: addWd(wdAgo(5), 5), at: wdAgo(5), reply: 'No. All 14.2 ha are national forest; no private or guthi land is included.' },
        { id: 'ic-3', appId: byS('b-kgs', 'NRB-FDI'), from: 'NRB', to: 'DOI', question: 'Please confirm the approved FDI amount and the date of the FDI approval.', due: addWd(wdAgo(2), 5), at: wdAgo(2), reply: null },
        { id: 'ic-4', appId: byS('b-ktd', 'NTA-LIC'), from: 'NTA', to: 'DOC', question: 'Has the import permission for the listed network equipment been applied for?', due: addWd(wdAgo(3), 3), at: wdAgo(3), reply: 'Yes, DOC-EXIM is in process for the same company.' },
        { id: 'ic-5', appId: byS('b-dmc', 'DOLOS-WP'), from: 'DOLOS', to: 'DOIMM', question: 'Please confirm the current visa status of the foreign employee.', due: addWd(wdAgo(1), 3), at: wdAgo(1), reply: null },
        { id: 'ic-6', appId: byS('b-ktd', 'NEA-PERM'), from: 'NEA', to: 'DOED', question: 'Please share the approved capacity in the generation licence.', due: addWd(wdAgo(4), 5), at: wdAgo(4), reply: null }
      ],
      /* §14: grievances at different stages */
      grievances: [
        { id: 'GRV-2026-301', userId: 'u-cons', businessId: 'b-thp', appId: byS('b-thp', 'DOLOS-WP'), category: 'Delay in a decision', description: 'The work permit for our foreign hydro-mechanical engineer has been pending for three weeks, beyond the 10-day standard. Commissioning is waiting for him.', priority: 'High', source: 'Portal',
          level: 1, status: 'in_review', filedAt: wdAgo(3) + 'T10:10', deadline: addWd(wdAgo(3), 5), ack: wdAgo(3) + 'T15:00', resolution: null, rating: null,
          history: [{ at: wdAgo(3) + 'T10:10', level: 1, by: 'u-cons', text: 'Grievance filed through the portal' }, { at: wdAgo(3) + 'T15:00', level: 1, by: 'u-case', text: 'Acknowledged; DoLOS asked for a decision date' }] },
        { id: 'GRV-2026-296', userId: 'u-cons', businessId: 'b-haf', appId: 'NSWIIF-2026-003980', category: 'System or portal problem', description: 'We paid the fee for the tax clearance certificate but the payment did not show for two days.', priority: 'Normal', source: 'NSWIIF AI chat',
          level: 1, status: 'resolved', filedAt: wdAgo(14) + 'T09:30', deadline: addWd(wdAgo(14), 5), ack: wdAgo(14) + 'T11:00', resolution: { note: 'The bank reconciliation file had not arrived. Payment matched manually and the receipt issued; the reconciliation job now runs every hour.', by: 'u-case', at: wdAgo(11) + 'T14:20' }, rating: null,
          history: [{ at: wdAgo(14) + 'T09:30', level: 1, by: 'u-cons', text: 'Grievance filed by the investor from the NSWIIF AI chat' }, { at: wdAgo(14) + 'T11:00', level: 1, by: 'u-case', text: 'Acknowledged and categorised' }, { at: wdAgo(11) + 'T14:20', level: 1, by: 'u-case', text: 'Resolved — payment matched and receipt issued' }] }
      ],
      /* §14: aftercare requests for the established project (Himal Agro Foods) */
      later: { claims: [], repat: [], exit: {}, tickets: [
        /* Aftercare lifecycle (brief 2 §11): received → assigned by the NSWIIF Manager → Case Manager works and resolves */
        { id: 'AC-2026-0311', biz: 'b-haf', cat: 'Power, water or road access', cls: 'B', subject: 'Three-phase supply to the new cold store is delayed', detail: 'NEA demand letter paid on 2 Nov.', at: wdAgo(12), status: 'resolved', assignedTo: 'u-cm', assignedAt: wdAgo(12) + 'T15:00', resolvedAt: wdAgo(3) + 'T16:00', csat: null,
          history: [{ at: wdAgo(12) + 'T10:20', by: 'u-cons', status: 'received', text: 'Request raised by the investor' }, { at: wdAgo(12) + 'T15:00', by: 'u-case', status: 'assigned', text: 'Assigned to Sushila Rana (Case Manager) by the NSWIIF Manager' }, { at: wdAgo(10) + 'T11:00', by: 'u-cm', status: 'in progress', kind: 'update', text: 'Asked the NEA Bharatpur distribution centre for a connection date.' }, { at: wdAgo(3) + 'T16:00', by: 'u-cm', status: 'resolved', kind: 'update', text: 'Resolved: NEA crew scheduled; line energised on ' + O.fmt.date(wdAgo(3)) + '.' }] },
        { id: 'AC-2026-0298', biz: 'b-haf', cat: 'Policy question', cls: 'C', subject: 'Can we hire a foreign food technologist on a business visa?', at: wdAgo(5), status: 'in progress', assignedTo: 'u-cm', assignedAt: wdAgo(5) + 'T14:00', csat: null,
          history: [{ at: wdAgo(5) + 'T09:40', by: 'u-cons', status: 'received', text: 'Request raised by the investor' }, { at: wdAgo(5) + 'T14:00', by: 'u-case', status: 'assigned', text: 'Assigned to Sushila Rana (Case Manager) by the NSWIIF Manager' }, { at: wdAgo(4) + 'T10:30', by: 'u-cm', status: 'in progress', kind: 'update', text: 'Checking with the Department of Immigration and DoLOS; a work permit will be needed.' }] },
        { id: 'AC-2026-0327', biz: 'b-haf', cat: 'Customs clearance', cls: 'B', subject: 'Spare parts for the packaging line held at Birgunj customs', detail: 'Bill of entry BRJ-2026-88124.', at: wdAgo(1), status: 'assigned', assignedTo: 'u-cm', assignedAt: wdAgo(1) + 'T12:10', csat: null,
          history: [{ at: wdAgo(1) + 'T09:15', by: 'u-cons', status: 'received', text: 'Request raised by the investor' }, { at: wdAgo(1) + 'T12:10', by: 'u-case', status: 'assigned', text: 'Assigned to Sushila Rana (Case Manager) by the NSWIIF Manager' }] },
        /* received, not yet assigned: waits for the NSWIIF Manager */
        { id: 'AC-2026-0331', biz: 'b-haf', cat: 'Tax or VAT issue', cls: 'B', subject: 'TDS certificate for the cold-store contractor not issued', detail: 'Contractor invoice INV-2083-114; IRD portal shows the TDS as unpaid.', at: wdAgo(0), status: 'received', csat: null,
          history: [{ at: wdAgo(0) + 'T09:05', by: 'u-cons', status: 'received', text: 'Request raised by the investor' }] }
      ] },
      /* Journey C: three agencies ask to inspect the same construction site */
      inspections: [
        /* Scheduled joint inspection, ready for the inspector's iPhone app (brief §4.2); linked to the DoI amendment case */
        (function () {
          var j = { id: 'INSP-090', kind: 'joint', businessId: 'b-haf', site: 'Food processing plant, Ward 11, Bharatpur Metropolitan City, Chitwan', agencies: ['DOI', 'DOLOS'], requestedBy: 'DOI', appId: 'NSWIIF-2026-004902',
            internalAuth: { by: 'Director General, Department of Industry', at: wdAgo(6) + 'T15:00' }, acks: { DOI: wdAgo(5) + 'T10:00', DOLOS: wdAgo(5) + 'T13:20' }, by: addWd(TODAY, 3), scheduledOnce: true,
            fromRequests: [], apps: ['NSWIIF-2026-004902'], date: TODAY, time: '10:30', status: 'confirmed', risk: 'Low', inspectorId: 'u-desk',
            purpose: 'Plant check before the industry amendment is approved: installed capacity and machinery (DoI); workplace safety (DoLOS)',
            checklist: {}, photos: [], signatures: {}, createdAt: wdAgo(4) + 'T11:00',
            history: [{ at: wdAgo(6) + 'T15:00', by: 'u-desk', text: 'Joint-agency inspection requested by DoI (internally authorised by the Director General) with DoLOS' }, { at: wdAgo(5) + 'T09:30', by: 'u-case', text: 'Approved by the NSWIIF Manager — participating agencies asked to acknowledge' }, { at: wdAgo(5) + 'T13:20', by: 'u-desk', text: 'DoLOS acknowledged participation — all agencies confirmed' }, { at: wdAgo(4) + 'T11:00', by: 'u-desk', text: 'Slot proposed by DoI: ' + O.fmt.date(TODAY) + ' 10:30 — investor to confirm' }, { at: wdAgo(3) + 'T09:40', by: 'u-cons', text: 'Slot confirmed by the investor' }] };
          j.agencies.forEach(function (a) { j.checklist[a] = ((O.engine && O.engine.CHECKLISTS[a]) || []).map(function (q) { return { q: q, ans: null, comment: '' }; }); });
          return j;
        })(),
        /* Joint request waiting for the NSWIIF Manager's approval (journey C / K) */
        insp({ id: 'INSP-101', kind: 'joint', businessId: 'b-thp', appId: 'NSWIIF-2026-004377', requestedBy: 'DOED', agencies: ['DOED', 'DOLOS', 'MOFE'], site: 'Headworks and tunnel adit, Bidur-4, Nuwakot',
          purpose: 'Construction progress against the generation licence (DoED), occupational safety and work permits (DoLOS), Environmental Management Plan compliance (MoFE)', by: addWd(TODAY, 10), status: 'pending_approval',
          internalAuth: { by: 'Director General, Department of Electricity Development', at: wdAgo(1) + 'T14:00' }, history: [{ at: wdAgo(1) + 'T14:00', by: 'u-desk', text: 'Joint-agency inspection requested by DoED (internally authorised by the Director General) with DoLOS, MoFE' }] }),
        /* Single-agency inspection: approved, DoLOS to schedule */
        insp({ id: 'INSP-098', kind: 'single', businessId: 'b-nsc', appId: null, requestedBy: 'DOLOS', agencies: ['DOLOS'], site: 'Plant site, Ward 6, Tansen, Palpa', purpose: 'Workplace safety before the foreign workers\' permits are renewed', by: addWd(TODAY, 8), status: 'approved',
          internalAuth: { by: 'Director General, Department of Labour and Occupational Safety', at: wdAgo(3) + 'T11:00' }, history: [{ at: wdAgo(3) + 'T11:00', by: 'u-desk', text: 'Single-agency inspection requested by DoLOS (internally authorised by the Director General)' }, { at: wdAgo(2) + 'T10:00', by: 'u-case', text: 'Approved by the NSWIIF Manager — DoLOS to schedule it' }] }),
        /* Completed single-agency inspection with a report */
        insp({ id: 'INSP-094', kind: 'single', businessId: 'b-dmc', appId: null, requestedBy: 'MOFE', agencies: ['MOFE'], site: 'Hospital campus, Dhulikhel, Kavrepalanchok', purpose: 'IEE condition compliance', by: wdAgo(6), date: wdAgo(8), time: '11:00', status: 'reported', scheduledOnce: true,
          internalAuth: { by: 'Secretary, Ministry of Forests and Environment', at: wdAgo(15) + 'T10:00' }, done: [1, 1, 0, 1], report: { at: wdAgo(7) + 'T16:00', id: 'RPT-094', nonCompliance: [{ agency: 'MOFE', item: 'Spoil disposed of only at approved sites', comment: 'Construction debris near the north boundary', action: 'Correct and send evidence (photo or document) through the NSWIIF', due: addWd(TODAY, 8) }] },
          history: [{ at: wdAgo(15) + 'T10:00', by: 'u-desk', text: 'Single-agency inspection requested by MoFE' }, { at: wdAgo(14) + 'T09:00', by: 'u-case', text: 'Approved by the NSWIIF Manager' }, { at: wdAgo(12) + 'T12:00', by: 'u-desk', text: 'Scheduled by MoFE: ' + O.fmt.date(wdAgo(8)) + ' 11:00' }, { at: wdAgo(7) + 'T16:00', by: 'system', text: 'Report generated and shared with the investor (1 corrective action)' }] }),
        /* Cancelled joint request */
        insp({ id: 'INSP-092', kind: 'joint', businessId: 'b-bdp', appId: null, requestedBy: 'DOC', agencies: ['DOC', 'MOPIT'], site: 'Dry port yard, Birgunj, Parsa', purpose: 'Customs bonded area layout', by: wdAgo(2), status: 'cancelled',
          internalAuth: { by: 'Director General, Department of Customs', at: wdAgo(9) + 'T10:00' }, history: [{ at: wdAgo(9) + 'T10:00', by: 'u-desk', text: 'Joint-agency inspection requested by DoC with MoPIT' }, { at: wdAgo(8) + 'T15:00', by: 'u-case', text: 'Cancelled by the NSWIIF Manager: the layout was approved on documents; no visit needed' }] })
      ],
      /* Helpdesk queue (all channels) */
      tickets: [
        { id: 'TKT-2026-1391', channel: 'phone', userId: null, name: 'Caller (+977 98510 xxxxx)', subject: 'How to get a business visa extension for our CFO?', status: 'open', at: wdAgo(1) + 'T11:20', assignedTo: 'u-case', history: [{ from: 'agent', text: 'Logged from phone call: caller wants to extend a business visa; asked to share passport and tax clearance.', at: wdAgo(1) + 'T11:24' }] },
        { id: 'TKT-2026-1393', channel: 'email', userId: 'u-cons', name: 'Sabina Shrestha', subject: 'Receipt for payment PAY-77120394 not received by email', status: 'open', at: wdAgo(1) + 'T15:02', assignedTo: 'u-case', history: [{ from: 'user', text: 'We paid for the industry registration of Nilgiri Cement but did not get the receipt by email.', at: wdAgo(1) + 'T15:02' }] },
        { id: 'TKT-2026-1395', channel: 'whatsapp', userId: null, name: 'WhatsApp +91 98xxx', subject: 'Is 100% foreign ownership allowed for a resort?', status: 'open', at: TODAY + 'T08:41', assignedTo: 'u-case', history: [{ from: 'user', text: 'Is 100% foreign ownership allowed for a resort?', at: TODAY + 'T08:41' }] },
        { id: 'TKT-2026-1388', channel: 'walkin', userId: 'u-cons', name: 'Sabina Shrestha', subject: 'Help to fill the amendment form', status: 'closed', at: wdAgo(4) + 'T10:05', assignedTo: 'u-case', history: [{ from: 'agent', text: 'Helped at the NSWIIF desk in assisted mode; application submitted.', at: wdAgo(4) + 'T10:40' }] }
      ],
      chats: {},
      audit: []
    };
  };

  function addWd(from, n) {
    var d = O.parseDate(from), k = 0;
    while (k < n) { d.setDate(d.getDate() + 1); if (d.getDay() !== 6 && d.getDay() !== 0) k++; }
    return O.isoDate(d);
  }
})(window.OSSC);
