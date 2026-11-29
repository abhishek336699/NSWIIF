/* =====================================================================
   Seed data: the starting state of the demo (Reset demo returns here).
   All people, companies and numbers are INVENTED for demonstration.
   Bump SEED_VERSION whenever the shape of the seed changes.
   ===================================================================== */
(function (O) {
  'use strict';

  O.SEED_VERSION = 'r2-1';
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
    if (a.submittedAt) a.timeline.push({ at: a.submittedAt + 'T10:15', status: 'submitted', by: 'system', note: 'Submitted through the OSSC single window; fee paid' });
    if (['scrutiny', 'query', 'replied', 'referred', 'escalated', 'approved'].indexOf(status) > -1 && a.submittedAt) {
      a.timeline.push({ at: wdAgo(Math.max(0, startAgo - 1)) + 'T11:00', status: 'scrutiny', by: a.assignedTo || 'system', note: 'Picked up by the agency desk' });
    }
    if (status === 'approved' && a.clock.start) { a.clock.stoppedAt = wdAgo(Math.max(0, startAgo - 3)); a.timeline.push({ at: a.clock.stoppedAt + 'T15:30', status: 'approved', by: 'system', note: 'Approved' }); }
    if (status === 'escalated') a.timeline.push({ at: wdAgo(4) + 'T09:00', status: 'escalated', by: 'system', note: 'Time standard breached — escalated to the OSSC Coordinator' });
    return a;
  }

  O.seed = function () {
    var journeyB = app('OSSC-2026-004812', 'b-nsc', 'DOI-IND', 'scrutiny', 10, {
      assignedTo: 'u-desk', priority: 'high',
      docs: ['d-nsc-inc', 'd-nsc-pan', 'd-nsc-moa', 'd-nsc-lease', 'd-nsc-report', 'd-nsc-iee', 'd-nsc-board'],
      form: { capacity: '3,000 tonnes of clinker per day', investment: 9800000000, products: 'Ordinary Portland Cement, Portland Pozzolana Cement', employmentNepali: 420, employmentForeign: 12, landArea: '42 ropani (lease)', startDate: '2027-04-01' }
    });
    var queried = app('OSSC-2026-004870', 'b-thp', 'DOI-INC', 'query', 12, { assignedTo: 'u-desk' });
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
      session: { personaId: null, loggedIn: false, businessId: 'b-avr', kyaDraft: null },

      /* ---------- Demo personas (fictional) ---------- */
      users: [
        { id: 'u-fdi',      name: 'Ingrid Larsen',        role: 'investor',  title: 'Director, Annapurna Valley Resorts (JV partner, Norway)', businesses: ['b-avr'], device: 'web', kyc: 'none', nationality: 'Norwegian', email: 'ingrid.larsen@nordichospitality.example', mobile: '+47 912 34 567', passport: 'NO-31847502', color: '#264f8b' },
        { id: 'u-dom',      name: 'Ramesh Adhikari',      role: 'investor',  title: 'Managing Director, Himal Agro Foods', businesses: ['b-haf'], device: 'web', kyc: 'verified', nationality: 'Nepali', email: 'ramesh@himalagro.example', mobile: '+977 98510 23456', color: '#1e8e3e' },
        { id: 'u-cons',     name: 'Sabina Shrestha',      role: 'investor',  title: 'Consultant, Everest Investment Advisory (3 clients)', businesses: ['b-nsc', 'b-thp', 'b-haf'], device: 'web', kyc: 'verified', consultant: true, nationality: 'Nepali', email: 'sabina@everestadvisory.example', mobile: '+977 98410 77881', color: '#8e5bd0' },
        { id: 'u-case',     name: 'Bikash Thapa',         role: 'ossc',      title: 'OSSC Case Manager, IPF Directorate', agency: 'OIBN', device: 'web', color: '#00a3a3' },
        { id: 'u-desk',     name: 'Anjana K.C.',          role: 'agency',    title: 'Focal Officer (Desk), Department of Industry', agency: 'DOI', device: 'web', color: '#3b78d8' },
        { id: 'u-approver', name: 'Hari Prasad Koirala',  role: 'approver',  title: 'Director General, Department of Industry', agency: 'DOI', device: 'tablet', color: '#004289' },
        { id: 'u-insp',     name: 'Suresh Gurung',        role: 'inspector', title: 'Inspector, Department of Labour and Occupational Safety', agency: 'DOLOS', device: 'mobile', color: '#c77700' },
        { id: 'u-griev',    name: 'Puja Maharjan',        role: 'grievance', title: 'Grievance Redressal Cell, OSSC', agency: 'OIBN', device: 'web', color: '#c62828' },
        { id: 'u-oibn',     name: 'Deepak Raj Joshi',     role: 'oversight', title: 'Joint Secretary, IPF Directorate, OIBN', agency: 'OIBN', device: 'tablet', color: '#305489' },
        { id: 'u-admin',    name: 'Kritika Rai',          role: 'admin',     title: 'System Administrator, OSSC', agency: 'OIBN', device: 'web', color: '#5f6773' }
      ],

      /* ---------- Businesses (brief §9.5, adjusted to the NPR 6 bn OIBN threshold) ---------- */
      businesses: [
        { id: 'b-avr', name: 'Annapurna Valley Resorts Pvt. Ltd.', nameNe: 'अन्नपूर्ण भ्याली रिसोर्ट्स प्रा. लि.', type: 'jv', status: 'new',
          sector: 'tourism', activity: 'Luxury hotel and integrated resort (60 rooms)', location: { province: 'Gandaki', district: 'Kaski', municipality: 'Pokhara Metropolitan City', ward: 17 },
          investment: 7200000000, foreignShare: 60, uid: 'OSSC-B-000184', companyNo: null, pan: null, completeness: 30,
          profile: { legalForm: 'Private limited company (proposed)', authorisedCapital: 2500000000, paidUpCapital: null,
            shareholders: [{ name: 'Nordic Hospitality AS', nationality: 'Norway', share: 60 }, { name: 'Machhapuchhre Holdings Pvt. Ltd.', nationality: 'Nepal', share: 40 }],
            directors: [{ name: 'Ingrid Larsen', nationality: 'Norwegian', role: 'Director' }, { name: 'Prakash Gurung', nationality: 'Nepali', role: 'Director' }],
            products: 'Accommodation, food and beverage, conference and wellness services', capacity: '60 rooms, 120 beds', employees: { nepali: 136, foreign: 4 } } },
        { id: 'b-haf', name: 'Himal Agro Foods Pvt. Ltd.', nameNe: 'हिमाल एग्रो फुड्स प्रा. लि.', type: 'domestic', status: 'operating',
          sector: 'agro', activity: 'Fruit and vegetable processing unit', location: { province: 'Bagmati', district: 'Chitwan', municipality: 'Bharatpur Metropolitan City', ward: 11 },
          investment: 450000000, foreignShare: 0, uid: 'OSSC-B-000092', companyNo: '187654/074/075', pan: '609876543', completeness: 88,
          profile: { legalForm: 'Private limited company', incorporated: '2017-09-12', authorisedCapital: 200000000, paidUpCapital: 150000000,
            shareholders: [{ name: 'Ramesh Adhikari', nationality: 'Nepal', share: 70 }, { name: 'Sita Adhikari', nationality: 'Nepal', share: 30 }],
            directors: [{ name: 'Ramesh Adhikari', nationality: 'Nepali', role: 'Managing Director' }], products: 'Juices, pickles, dried vegetables', capacity: '25 tonnes per day', employees: { nepali: 86, foreign: 0 } } },
        { id: 'b-thp', name: 'Trishuli Hydro Power Ltd.', nameNe: 'त्रिशूली हाइड्रो पावर लि.', type: 'jv', status: 'construction',
          sector: 'energy', activity: 'Run-of-river hydropower project, 25 MW', location: { province: 'Bagmati', district: 'Nuwakot', municipality: 'Bidur Municipality', ward: 4 },
          investment: 6400000000, foreignShare: 49, uid: 'OSSC-B-000057', companyNo: '154321/072/073', pan: '605443221', completeness: 94,
          profile: { legalForm: 'Public limited company', incorporated: '2015-12-02', authorisedCapital: 2000000000, paidUpCapital: 1600000000,
            shareholders: [{ name: 'Himalayan Power Partners Pte. Ltd.', nationality: 'Singapore', share: 49 }, { name: 'Nuwakot Energy Holdings', nationality: 'Nepal', share: 51 }],
            directors: [{ name: 'Rajan Shrestha', nationality: 'Nepali', role: 'Chairman' }], products: 'Electricity sold to NEA under PPA', capacity: '25 MW', employees: { nepali: 310, foreign: 6 } } },
        { id: 'b-nsc', name: 'Nilgiri Cement Industries Pvt. Ltd.', nameNe: 'नीलगिरि सिमेन्ट इन्डस्ट्रिज प्रा. लि.', type: 'jv', status: 'setup',
          sector: 'manufacturing', activity: 'Clinker and cement plant, 3,000 tonnes per day', location: { province: 'Lumbini', district: 'Palpa', municipality: 'Tansen Municipality', ward: 6 },
          investment: 9800000000, foreignShare: 51, uid: 'OSSC-B-000163', companyNo: '201876/080/081', pan: '612345678', completeness: 76,
          profile: { legalForm: 'Private limited company', incorporated: '2023-08-01', authorisedCapital: 9800000000, paidUpCapital: 4900000000,
            shareholders: [{ name: 'Ganga Cement Holdings Ltd.', nationality: 'India', share: 51 }, { name: 'Palpa Industrial Group', nationality: 'Nepal', share: 49 }],
            directors: [{ name: 'Arvind Mehta', nationality: 'Indian', role: 'Director' }, { name: 'Krishna Bahadur Thapa', nationality: 'Nepali', role: 'Managing Director' }],
            products: 'Ordinary Portland Cement, Portland Pozzolana Cement', capacity: '3,000 tonnes of clinker per day', employees: { nepali: 420, foreign: 12 } } }
      ],

      /* ---------- Applications ---------- */
      applications: [
        journeyB,
        app('OSSC-2026-004833', 'b-thp', 'DOI-AMEND', 'scrutiny', 7, { assignedTo: 'u-desk', docs: ['d-thp-gen'] }),
        app('OSSC-2026-004845', 'b-thp', 'DOI-RENEW', 'scrutiny', 5, { assignedTo: 'u-desk', docs: ['d-thp-gen'] }),
        app('OSSC-2026-004790', 'b-nsc', 'DOI-TTA', 'scrutiny', 13, { assignedTo: 'u-desk', priority: 'high' }),
        app('OSSC-2026-004851', 'b-nsc', 'DOI-FDI', 'scrutiny', 4, { assignedTo: 'u-desk' }),
        queried,
        app('OSSC-2026-004902', 'b-haf', 'DOI-AMEND', 'submitted', 1, {}),
        app('OSSC-2026-004377', 'b-thp', 'DOED-GEN', 'referred', 41, {}),
        app('OSSC-2026-004121', 'b-thp', 'NEA-PPA', 'escalated', 64, {}),
        app('OSSC-2026-003980', 'b-haf', 'IRD-TCC', 'approved', 20, {})
      ],

      documents: [
        { id: 'd-haf-inc', businessId: 'b-haf', type: 'incorporation', title: 'Certificate of Incorporation', issuer: 'Office of the Company Registrar', number: '187654/074/075', issued: '2017-09-12', expiry: null, status: 'issued', kind: 'issued' },
        { id: 'd-haf-pan', businessId: 'b-haf', type: 'pan', title: 'PAN certificate', issuer: 'Inland Revenue Department', number: '609876543', issued: '2017-09-20', expiry: null, status: 'issued', kind: 'issued' },
        { id: 'd-haf-ind', businessId: 'b-haf', type: 'industry-reg', title: 'Industry registration certificate', issuer: 'Department of Industry', number: 'DOI-IR-2074-1182', issued: '2017-10-30', expiry: daysFrom(58), status: 'issued', kind: 'issued' },
        { id: 'd-haf-lease', businessId: 'b-haf', type: 'lease-deed', title: 'Factory land lease deed', issuer: 'Self-uploaded', number: 'LD-CTW-0441', issued: '2021-04-02', expiry: '2031-04-01', status: 'verified', kind: 'uploaded' },

        { id: 'd-nsc-inc', businessId: 'b-nsc', type: 'incorporation', title: 'Certificate of Incorporation', issuer: 'Office of the Company Registrar', number: '201876/080/081', issued: '2023-08-01', expiry: null, status: 'issued', kind: 'issued', fields: { name: 'Nilgiri Cement Industries Pvt. Ltd.' }, usedIn: ['OSSC-2026-004812'] },
        { id: 'd-nsc-pan', businessId: 'b-nsc', type: 'pan', title: 'PAN certificate', issuer: 'Inland Revenue Department', number: '612345678', issued: '2023-08-09', expiry: null, status: 'issued', kind: 'issued', fields: { name: 'Nilgiri Cement Industries Pvt. Ltd.' }, usedIn: ['OSSC-2026-004812'] },
        { id: 'd-nsc-moa', businessId: 'b-nsc', type: 'moa', title: 'Memorandum of Association', issuer: 'Office of the Company Registrar', number: '201876/080/081', issued: '2023-08-01', expiry: null, status: 'issued', kind: 'issued', pages: 14, fields: { name: 'Nilgiri Cement Industries Pvt. Ltd.', capital: 9800000000, capitalPage: 3 }, usedIn: ['OSSC-2026-004812'] },
        { id: 'd-nsc-lease', businessId: 'b-nsc', type: 'lease-deed', title: 'Land lease deed (plant site)', issuer: 'Self-uploaded', number: 'LD-PLP-2210', issued: '2021-11-15', expiry: '2026-11-14', status: 'self', kind: 'uploaded', pages: 6, usedIn: ['OSSC-2026-004812'] },
        { id: 'd-nsc-report', businessId: 'b-nsc', type: 'project-report', title: 'Detailed project report', issuer: 'Self-uploaded', number: 'DPR-v2.1', issued: '2026-09-18', expiry: null, status: 'self', kind: 'uploaded', pages: 186, fields: { name: 'Nilgiri Cement Industries Pvt. Ltd.', capital: 9500000000, capitalPage: 12 }, usedIn: ['OSSC-2026-004812'] },
        { id: 'd-nsc-iee', businessId: 'b-nsc', type: 'iee', title: 'IEE approval letter', issuer: 'Ministry of Industry, Commerce and Supplies', number: 'MoICS-IEE-2083-114', issued: '2026-10-02', expiry: null, status: 'issued', kind: 'issued', usedIn: ['OSSC-2026-004812'] },
        { id: 'd-nsc-board', businessId: 'b-nsc', type: 'board-resolution', title: 'Board resolution to apply', issuer: 'Self-uploaded', number: 'BR-2026-07', issued: '2026-11-02', expiry: null, status: 'self', kind: 'uploaded', usedIn: ['OSSC-2026-004812'] },
        /* Prepared for journey B, step 4: the investor's renewed lease and corrected report */
        { id: 'd-nsc-lease2', businessId: 'b-nsc', type: 'lease-deed', title: 'Land lease deed (plant site) — renewed', issuer: 'Land Revenue Office, Palpa', number: 'LD-PLP-2210/R1', issued: '2026-11-20', expiry: '2036-11-19', status: 'verified', kind: 'uploaded', pages: 6 },
        { id: 'd-nsc-report2', businessId: 'b-nsc', type: 'project-report', title: 'Detailed project report — revised', issuer: 'Self-uploaded', number: 'DPR-v2.2', issued: '2026-11-26', expiry: null, status: 'self', kind: 'uploaded', pages: 186, fields: { name: 'Nilgiri Cement Industries Pvt. Ltd.', capital: 9800000000, capitalPage: 12 } },

        { id: 'd-thp-gen', businessId: 'b-thp', type: 'licence', title: 'Generation licence', issuer: 'Department of Electricity Development', number: 'DOED-GL-2078-033', issued: '2021-06-10', expiry: '2051-06-09', status: 'issued', kind: 'issued' },
        { id: 'd-thp-inc', businessId: 'b-thp', type: 'incorporation', title: 'Certificate of Incorporation', issuer: 'Office of the Company Registrar', number: '154321/072/073', issued: '2015-12-02', expiry: null, status: 'issued', kind: 'issued' }
      ],

      kyaPlans: [],
      drafts: [],
      payments: [
        { id: 'PAY-77120394', businessId: 'b-nsc', method: 'connectIPS', amount: 25500, status: 'success', at: wdAgo(10) + 'T10:12', ref: 'CIPS-551902', lines: [{ svc: 'DOI-IND', agency: 'DOI', amount: 25000 }] }
      ],
      notifications: [
        { id: 'nt-1', to: 'u-dom', type: 'expiry', icon: 'calendar-x', title: 'Licence expiring in 58 days', body: 'Industry registration certificate DOI-IR-2074-1182 expires soon. Renew now to avoid penalties.', link: '#/M14-01', channels: ['app', 'sms', 'email'], at: TODAY + 'T08:00', read: false },
        { id: 'nt-2', to: 'role:agency', type: 'sla_risk', icon: 'timer', title: '3 cases due today', body: 'Three applications in your queue reach their time standard today.', link: '#/M11-02', channels: ['app'], at: TODAY + 'T08:05', read: false },
        { id: 'nt-3', to: 'u-cons', type: 'query', icon: 'message-circle-question', title: 'Query raised', body: 'OSSC-2026-004870 — Industrial incentives: please attach audited statements and tax clearance.', link: '#/M10-02/OSSC-2026-004870', channels: ['app', 'sms', 'email'], at: wdAgo(3) + 'T14:21', read: false }
      ],
      grievances: [],
      /* Journey C: three agencies ask to inspect the same construction site */
      inspections: [
        { id: 'REQ-0091', kind: 'request', businessId: 'b-thp', agency: 'DOLOS', site: 'Headworks and tunnel adit, Bidur-4, Nuwakot', purpose: 'Occupational safety and work permits', by: addWd(TODAY, 8), status: 'requested', fromApp: 'OSSC-2026-004377' },
        { id: 'REQ-0094', kind: 'request', businessId: 'b-thp', agency: 'DOED', site: 'Headworks and tunnel adit, Bidur-4, Nuwakot', purpose: 'Construction progress against the licence', by: addWd(TODAY, 10), status: 'requested', fromApp: 'OSSC-2026-004377' },
        { id: 'REQ-0097', kind: 'request', businessId: 'b-thp', agency: 'MOFE', site: 'Headworks and tunnel adit, Bidur-4, Nuwakot', purpose: 'Environmental Management Plan compliance', by: addWd(TODAY, 12), status: 'requested', fromApp: 'OSSC-2026-004377' }
      ],
      /* Helpdesk queue (all channels) */
      tickets: [
        { id: 'TKT-2026-1391', channel: 'phone', userId: null, name: 'Caller (+977 98510 xxxxx)', subject: 'How to get a business visa extension for our CFO?', status: 'open', at: wdAgo(1) + 'T11:20', assignedTo: 'u-griev', history: [{ from: 'agent', text: 'Logged from phone call: caller wants to extend a business visa; asked to share passport and tax clearance.', at: wdAgo(1) + 'T11:24' }] },
        { id: 'TKT-2026-1393', channel: 'email', userId: 'u-cons', name: 'Sabina Shrestha', subject: 'Receipt for payment PAY-77120394 not received by email', status: 'open', at: wdAgo(1) + 'T15:02', assignedTo: 'u-griev', history: [{ from: 'user', text: 'We paid for the industry registration of Nilgiri Cement but did not get the receipt by email.', at: wdAgo(1) + 'T15:02' }] },
        { id: 'TKT-2026-1395', channel: 'whatsapp', userId: null, name: 'WhatsApp +91 98xxx', subject: 'Is 100% foreign ownership allowed for a resort?', status: 'open', at: TODAY + 'T08:41', assignedTo: 'u-griev', history: [{ from: 'user', text: 'Is 100% foreign ownership allowed for a resort?', at: TODAY + 'T08:41' }] },
        { id: 'TKT-2026-1388', channel: 'walkin', userId: 'u-dom', name: 'Ramesh Adhikari', subject: 'Help to fill the amendment form', status: 'closed', at: wdAgo(4) + 'T10:05', assignedTo: 'u-griev', history: [{ from: 'agent', text: 'Helped at the OSSC desk in assisted mode; application submitted.', at: wdAgo(4) + 'T10:40' }] }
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
