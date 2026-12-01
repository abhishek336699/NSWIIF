/* =====================================================================
   AI assistant (M3) — conversation engine shared by the web chat window
   and the iPhone chat screen. Answers come ONLY from approved content
   (the knowledge base below, service catalogue and applications) and
   always show a source. It never asks for passwords or OTPs.
   Conversations live in state.chats[key] so they survive navigation and
   can be handed to a helpdesk agent (M13-04) with their history.
   ===================================================================== */
(function (O) {
  'use strict';
  var C = {};
  var DEV = /[ऀ-ॿ]/;
  var ROMAN_NE = /\b(mero|kina|dhilo|bhayo|cha|chha|garnu|kasari|kati|nibedan|kahile|manche|sanga|ho|hunchha|parchha|lagchha)\b/i;

  C.key = function () { var s = O.store.get(); return s.session.loggedIn && s.session.personaId ? s.session.personaId : 'guest'; };
  C.get = function (s) { s.chats = s.chats || {}; var k = C.key(); if (!s.chats[k]) s.chats[k] = { messages: [], lang: 'en', ticketId: null, rated: null, open: false }; return s.chats[k]; };
  C.detect = function (t) { return DEV.test(t) || ROMAN_NE.test(t) ? 'ne' : 'en'; };

  function L(ch, en, ne) { return ch.lang === 'ne' ? ne : en; }

  /* ---------- Knowledge base (approved answers) ---------- */
  var KB = [
    { id: 'hotel', re: /hotel|resort|होटल|रिसोर्ट/i,
      en: 'A hotel usually needs about 12 approvals in 4 stages: company registration, FDI approval (if foreign), PAN/VAT, industry registration, land lease, an environmental study (IEE for 51–100 beds, EIA above 100 beds), customs duty exemption, power connection, work permits and visas, and a tourism licence before opening. Know Your Approvals gives your exact list in about five minutes.',
      ne: 'होटलका लागि सामान्यतया ४ चरणमा करिब १२ स्वीकृति चाहिन्छ: कम्पनी दर्ता, विदेशी लगानी स्वीकृति (विदेशी भए), प्यान/भ्याट, उद्योग दर्ता, जग्गा भाडा, वातावरणीय अध्ययन (५१–१०० शय्यामा IEE, १०० भन्दा बढीमा EIA), भन्सार छुट, बिजुली जडान, श्रम स्वीकृति र भिसा, र सञ्चालनअघि पर्यटन इजाजत। "आवश्यक स्वीकृतिहरू जान्नुहोस्" ले तपाईंको ठ्याक्कै सूची दिन्छ।',
      source: ['Tourism sector page', '#/M1-02/tourism'], actions: [['Start Know Your Approvals', '#/M2-01'], ['Open sector page', '#/M1-02/tourism']] },
    { id: 'fee-company', re: /(fee|cost|charge|शुल्क|kati).*(company|registration|दर्ता)|(company|कम्पनी).*(fee|शुल्क)/i,
      en: 'Company registration through the NSWIIF takes 3–5 working days and gives a digital Certificate of Incorporation. The fee depends on the authorised capital; the service page shows the current amount.',
      ne: 'उद्योग तथा लगानी सहजीकरणका लागि राष्ट्रिय एकल विन्डोमार्फत कम्पनी दर्ता ३–५ कार्यदिनमा हुन्छ र डिजिटल दर्ता प्रमाणपत्र पाइन्छ। शुल्क अधिकृत पुँजीअनुसार फरक पर्छ; हालको रकम सेवा पृष्ठमा छ।',
      source: ['Service: Company registration', '#/M1-04/OCR-REG'], actions: [['Open service', '#/M1-04/OCR-REG'], ['Apply', '#/M7-01?add=OCR-REG']] },
    { id: 'work-permit', re: /work permit|labou?r permit|श्रम स्वीकृति|kaam garne anumati/i,
      en: 'Foreign staff need a work permit from the Department of Labour and Occupational Safety — about 10 working days through the NSWIIF — and a visa from the Department of Immigration (about 7 working days).',
      ne: 'विदेशी कर्मचारीलाई श्रम तथा व्यवसायजन्य सुरक्षा विभागबाट श्रम स्वीकृति (करिब १० कार्यदिन) र अध्यागमन विभागबाट भिसा (करिब ७ कार्यदिन) चाहिन्छ।',
      source: ['Service: Work permit', '#/M1-04/DOLOS-WP'], actions: [['Open service', '#/M1-04/DOLOS-WP']] },
    { id: 'fdi', re: /fdi|foreign investment|fitta|विदेशी लगानी/i,
      en: 'Foreign investment approval under FITTA 2019 is given by the Department of Industry in about 15 working days. After the money arrives, Nepal Rastra Bank records the investment, which is needed for later repatriation.',
      ne: 'विदेशी लगानी तथा प्रविधि हस्तान्तरण ऐन २०७५ अनुसार उद्योग विभागले करिब १५ कार्यदिनमा विदेशी लगानी स्वीकृति दिन्छ। रकम आएपछि नेपाल राष्ट्र बैंकले लगानी अभिलेख गर्छ, जुन पछि रकम फिर्ता लैजान आवश्यक हुन्छ।',
      source: ['Service: FDI approval', '#/M1-04/DOI-FDI'], actions: [['Open service', '#/M1-04/DOI-FDI'], ['Start Know Your Approvals', '#/M2-01']] },
    { id: 'min-fdi', re: /minimum|how much.*invest|न्यूनतम/i,
      en: 'A foreign investor must invest at least NPR 20 million per project; there is no upper limit. Cash must come in convertible currency through the banking channel; machinery or equipment needs prior approval from the Department of Industry.',
      ne: 'विदेशी लगानीकर्ताले प्रति परियोजना कम्तीमा रु. २ करोड लगानी गर्नुपर्छ; माथिल्लो सीमा छैन। नगद बैंकिङ माध्यमबाट परिवर्त्य विदेशी मुद्रामा आउनुपर्छ।',
      source: ['Department of Industry FAQ', '#/M1-08'], actions: [['See FAQs', '#/M1-08']] },
    { id: 'closed-sectors', re: /closed|not allowed|negative list|prohibit|बन्द|निषेध/i,
      en: '21 areas are closed to foreign investment, mainly cottage industries, personal services, arms and explosives, radioactive materials, real estate (except construction), security printing, retail (except international chains), poultry, fisheries, bee keeping and rural tourism. Consultancy is capped at 51%.',
      ne: 'विदेशी लगानीका लागि २१ क्षेत्र बन्द छन् — मुख्यतः घरेलु उद्योग, व्यक्तिगत सेवा, हतियार, घर जग्गा कारोबार (निर्माण बाहेक), खुद्रा व्यापार, कुखुरा पालन, माछा पालन, मौरी पालन र ग्रामीण पर्यटन।',
      source: ['Department of Industry FAQ', '#/M1-08'], actions: [['See FAQs', '#/M1-08']] },
    { id: 'salary', re: /salary|expatriate|तलब/i,
      en: 'Foreign employees working with approval may send home up to 75% of their salary, allowances and emoluments in convertible currency.',
      ne: 'स्वीकृति लिएर काम गर्ने विदेशी कर्मचारीले आफ्नो तलब, भत्ता र सुविधाको ७५ प्रतिशतसम्म परिवर्त्य मुद्रामा स्वदेश पठाउन सक्छन्।',
      source: ['Department of Industry', '#/M1-08'], actions: [['Repatriation', '#/M14-05']] },
    { id: 'threshold', re: /6 billion|threshold|which office|oibn or doi|कुन कार्यालय/i,
      en: 'The NSWIIF at Invest Nepal handles projects above NPR 6 billion and energy projects above 200 MW. Smaller projects are facilitated by the Department of Industry\'s OSS — through the same single window.',
      ne: 'इन्भेस्ट नेपालको उद्योग तथा लगानी सहजीकरणका लागि राष्ट्रिय एकल विन्डोले रु. ६ अर्बभन्दा माथिका परियोजना हेर्छ। सानो परियोजना उद्योग विभागको एकल बिन्दु सेवामार्फत यही पोर्टलबाट अघि बढ्छ।',
      source: ['PPP and Investment Act 2019, s. 46', '#/M1-05'], actions: [['About the NSWIIF', '#/about']] },
    { id: 'grievance', re: /complain|grievance|गुनासो|ujuri/i,
      en: 'You can raise a grievance online. It is acknowledged within 24 hours and moves up automatically if it is not solved in time: Grievance Redressal Cell (5 days) → NSWIIF Management Committee (15 days) → ICC chaired by the IBN CEO.',
      ne: 'गुनासो अनलाइन दर्ता गर्न सकिन्छ। २४ घण्टाभित्र प्राप्ति जानकारी दिइन्छ र समयमै समाधान नभए स्वतः माथिल्लो तहमा जान्छ: गुनासो सुनुवाइ एकाइ (५ दिन) → व्यवस्थापन समिति (१५ दिन) → समन्वय समिति।',
      source: ['NSWIIF SoP, Chapter 8', '#/M1-08'], actions: [['Raise a grievance', '#/M13-01']] }
  ];

  function bot(ch, text, extra) { ch.messages.push(Object.assign({ id: O.uid('m'), from: 'bot', text: text, at: O.store.now(), ai: true }, extra || {})); }
  function sys(ch, text) { ch.messages.push({ id: O.uid('m'), from: 'system', text: text, at: O.store.now() }); }

  function loggedInvestor() { var st = O.store.get(), p = O.persona(); return st.session.loggedIn && p && p.role === 'investor' ? p : null; }
  function profileLine(s, p) {
    var apps = O.engine.appsFor(s, p), open = apps.filter(function (a) { return O.workflow.isOpen(a.status); }), act = apps.filter(function (a) { return a.status === 'query'; });
    return L(C.get(s), 'I have loaded your profile: ' + (p.businesses || []).length + ' business' + ((p.businesses || []).length === 1 ? '' : 'es') + ', ' + open.length + ' open application' + (open.length === 1 ? '' : 's') + (act.length ? ' and ' + act.length + ' waiting for your reply' : '') + '. Ask me about any of them, or about approvals in general.',
      'तपाईंको प्रोफाइल खुल्यो: ' + open.length + ' खुला निवेदन' + (act.length ? ', ' + act.length + ' मा तपाईंको जवाफ बाँकी' : '') + '।');
  }
  /* First question (spec §5.1): registered investor or guest */
  C.greet = function (ch) {
    if (ch.messages.length) return;
    var p = loggedInvestor();
    if (p) { ch.mode = 'registered'; bot(ch, L(ch, 'Namaste ' + p.name.split(' ')[0] + '! I am NSWIIF AI, the digital assistant of the National Single Window for Industry and Investment Facilitation. ', 'नमस्ते ' + p.name.split(' ')[0] + '! म NSWIIF AI हुँ। ') + profileLine(O.store.get(), p)); return; }
    bot(ch, L(ch, 'Namaste! I am NSWIIF AI, the digital assistant of the National Single Window for Industry and Investment Facilitation. I can explain approvals, fees and time standards, check your applications, help with a grievance and connect you to a person. You can write in English or Nepali.\n\nAre you a registered investor, or would you like to continue as a guest?',
      'नमस्ते! म NSWIIF AI, उद्योग तथा लगानी सहजीकरणका लागि राष्ट्रिय एकल विन्डोको डिजिटल सहायक हुँ। तपाईं दर्ता भएको लगानीकर्ता हो कि अतिथिका रूपमा जारी राख्न चाहनुहुन्छ?'),
      { actions: [[L(ch, 'I am a registered investor', 'म दर्ता भएको लगानीकर्ता हुँ'), 'mode:reg'], [L(ch, 'Continue as a guest', 'अतिथिका रूपमा जारी राख्नुहोस्'), 'mode:guest']] });
  };
  /* Buttons inside messages that are not links */
  C.action = function (s, v) {
    var ch = C.get(s);
    if (v === 'mode:guest') { ch.mode = 'guest'; ch.messages.push({ id: O.uid('m'), from: 'user', text: L(ch, 'Continue as a guest', 'अतिथिका रूपमा'), at: O.store.now() }); bot(ch, L(ch, 'Fine — ask me anything about investing and approvals. I will not show personal information in guest mode. If you need your applications or want to register a grievance, choose "I am a registered investor" at any time.', 'ठीक छ — लगानी र स्वीकृतिबारे जे पनि सोध्नुहोस्।'), { ai: false }); }
    if (v === 'handover') C.handover(s, ch);
    if (v.indexOf('griev:') === 0) { var a = O.engine.app(s, v.slice(6)), c = a && O.clock.evaluate(a.clock); if (a) s.session.grievanceDraft = { category: 'Delay in a decision', appId: a.id, description: 'Application ' + a.id + ' (' + O.service(a.serviceId).name + ') at ' + O.agency(a.agency).short + ' has gone past its time standard: ' + c.used + ' of ' + c.standard + ' working days used.', source: 'NSWIIF AI chat', chatKey: C.key(), at: O.store.now() }; }
  };
  /* After mobile + OTP verification (done outside the chat, so the chat never sees the OTP) */
  C.loggedIn = function (s) {
    var p = O.persona(); if (!p) return;
    s.chats = s.chats || {};
    var g = s.chats.guest;
    if (g && g.messages.length) { var mine = s.chats[p.id]; s.chats[p.id] = mine && mine.messages.length ? Object.assign(mine, { messages: mine.messages.concat(g.messages), open: true }) : g; delete s.chats.guest; }
    var ch = C.get(s); ch.mode = 'registered'; ch.open = true;
    sys(ch, L(ch, 'Verified with mobile number and OTP — signed in as ' + p.name + '.', p.name + ' को रूपमा प्रमाणित।'));
    bot(ch, L(ch, 'Welcome back, ' + p.name.split(' ')[0] + '. ', 'स्वागत छ, ' + p.name.split(' ')[0] + '। ') + profileLine(s, p), { ai: false });
    if (ch.pending) { var t = ch.pending; ch.pending = null; answer(s, ch, t); }
  };

  /* ---------- Grievance intent (spec §5.3) ---------- */
  var GRIEV = [
    { re: /paid.{0,40}(not|no|isn'?t|hasn'?t|never).{0,25}(updat|reflect|show|receiv|confirm)|payment.{0,30}(not|no).{0,20}(updat|reflect|show)/i, cat: 'System or portal problem', what: 'a payment that is not reflected' },
    { re: /same (documents?|papers?).{0,20}again|(asked|asking|ask).{0,25}(again|repeatedly|every time)|(submit|upload).{0,20}again/i, cat: 'Conduct of an official', what: 'being asked for the same documents again' },
    { re: /exceed|crossed|beyond|past|over.{0,15}(the )?(time|deadline|standard|sla)|(time|deadline|standard).{0,15}(exceeded|crossed|over|passed)/i, cat: 'Delay in a decision', what: 'an application that has gone past its time standard' },
    { re: /(pending|waiting|stuck|nobody|no one|no response|no reply|not (been )?(picked|processed|touched)).{0,40}(weeks?|months?|ages|long time|so long)|for (weeks|months)/i, cat: 'Delay in a decision', what: 'an application that has been pending for a long time' },
    { re: /complain|grievance|unfair|harass|bribe|rude|गुनासो|ujuri|उजुरी/i, cat: 'Conduct of an official', what: 'a complaint' }
  ];
  C.grievanceIntent = function (text) { return GRIEV.find(function (g) { return g.re.test(text); }) || null; };
  function relatedApp(s, p, text) {
    var id = (text.match(/NSWIIF-\d{4}-\d{6}/i) || [])[0];
    var apps = O.engine.appsFor(s, p);
    if (id) { var x = apps.find(function (a) { return a.id.toUpperCase() === id.toUpperCase(); }); if (x) return x; }
    var open = apps.filter(function (a) { return O.workflow.isOpen(a.status) && a.status !== 'query'; });
    return open.sort(function (a, b) { return O.clock.evaluate(b.clock).pct - O.clock.evaluate(a.clock).pct; })[0] || null;
  }
  function grievanceAnswer(s, ch, text, g) {
    var p = loggedInvestor();
    if (!p) {
      ch.pending = text;
      bot(ch, L(ch, 'I am sorry to hear about ' + g.what + '. This sounds like a grievance. To register it against your application I first need to verify you as a registered investor (mobile number and OTP). The grievance is acknowledged within 24 hours and moves up automatically if it is not solved in time.', 'माफ गर्नुहोस्। यो गुनासो जस्तो देखिन्छ। दर्ता गर्न पहिले मोबाइल र ओटीपीबाट प्रमाणित गर्नुहोस्।'),
        { ai: false, intent: 'grievance', actions: [[L(ch, 'Verify me (mobile + OTP)', 'प्रमाणित गर्नुहोस्'), 'mode:reg'], [L(ch, 'How grievances work', 'गुनासो प्रक्रिया'), '#/M13-02']] });
      return;
    }
    var a = relatedApp(s, p, text), c = a && O.clock.evaluate(a.clock);
    s.session.grievanceDraft = { category: g.cat, appId: a ? a.id : '', description: text + (a ? '\n\n(Application ' + a.id + ' — ' + O.service(a.serviceId).name + ', ' + O.workflow.status(a.status).label.toLowerCase() + ' at ' + O.agency(a.agency).short + (c ? ', ' + c.used + ' of ' + c.standard + ' working days used' : '') + '.)' : ''), source: 'NSWIIF AI chat', chatKey: C.key(), at: O.store.now() };
    bot(ch, L(ch, 'I am sorry about ' + g.what + '. ' + (a ? 'It looks related to **' + a.id + '** (' + O.service(a.serviceId).name + ', ' + O.agency(a.agency).short + ')' + (c ? ' — ' + c.used + ' of ' + c.standard + ' working days used' + (c.state === 'red' ? ', past the time standard' : '') : '') + '. ' : '') +
      'I can register this as a grievance with the Grievance Redressal Cell. I have prepared the form with the application and your words — nothing is registered until you check it and press Submit.',
      'माफ गर्नुहोस्। गुनासो फारम तयार छ — तपाईंले जाँचेर पेश नगरेसम्म दर्ता हुँदैन।'),
      { ai: false, intent: 'grievance', appCard: a ? a.id : null, actions: [[L(ch, 'Register grievance', 'गुनासो दर्ता गर्नुहोस्'), '#/M13-01?from=chat'], [L(ch, 'Talk to an officer', 'कर्मचारीसँग कुरा गर्नुहोस्'), 'handover']] });
  }

  /* Status of the user's applications (logged-in action, M3-04) */
  function statusAnswer(s, ch) {
    var p = O.persona();
    if (!s.session.loggedIn || !p) {
      bot(ch, L(ch, 'To show anything about your applications I need you to log in first. I will never ask for your password or OTP here.', 'तपाईंको निवेदनबारे देखाउन पहिले लग इन गर्नुहोस्। म यहाँ कहिल्यै पासवर्ड वा ओटीपी माग्दिनँ।'),
        { ai: false, actions: [[L(ch, 'Log in', 'लग इन'), '#/M4-05?next=' + encodeURIComponent(location.hash.slice(1) || '/home')]] });
      return;
    }
    var apps = O.engine.appsFor(s, p).filter(function (a) { return O.workflow.isOpen(a.status); });
    if (!apps.length) { bot(ch, L(ch, 'You have no open applications at the moment.', 'तपाईंको कुनै खुला निवेदन छैन।'), { ai: false }); return; }
    var a = apps.find(function (x) { return x.status === 'query'; }) || apps.sort(function (x, y) { return O.clock.evaluate(y.clock).pct - O.clock.evaluate(x.clock).pct; })[0];
    var svc = O.service(a.serviceId), ag = O.agency(a.agency), c = O.clock.evaluate(a.clock);
    var text;
    if (a.status === 'query') {
      var q = a.queries[a.queries.length - 1];
      text = L(ch, 'Your application ' + a.id + ' (' + svc.name + ') is not delayed by the agency — ' + ag.name + ' asked for more information on ' + O.fmt.date(q.at.slice(0, 10)) + ': "' + q.text + '" The time clock has been paused since then and restarts as soon as you reply. Please reply by ' + O.fmt.date(q.due) + '.',
        'तपाईंको निवेदन ' + a.id + ' (' + svc.name + ') निकायका कारण ढिलो भएको होइन — ' + (ag.ne || ag.name) + 'ले ' + O.fmt.date(q.at.slice(0, 10)) + ' मा थप जानकारी मागेको छ: "' + q.text + '" त्यसयता समय घडी रोकिएको छ, तपाईंले जवाफ दिनेबित्तिकै फेरि सुरु हुन्छ। कृपया ' + O.fmt.date(q.due) + ' सम्म जवाफ दिनुहोस्।');
    } else {
      text = L(ch, a.id + ' (' + svc.name + ') is ' + O.workflow.status(a.status).label.toLowerCase() + ' at ' + ag.short + '. ' + c.used + ' of ' + c.standard + ' working days used' + (c.due ? '; expected by ' + O.fmt.date(c.due) : '') + '.',
        a.id + ' (' + svc.name + ') ' + ag.short + ' मा प्रक्रियामा छ। ' + c.standard + ' मध्ये ' + c.used + ' कार्यदिन प्रयोग भएको छ' + (c.due ? '; ' + O.fmt.date(c.due) + ' सम्म अपेक्षित' : '') + '।');
    }
    bot(ch, text, { ai: false, appCard: a.id, source: [L(ch, 'Your application record', 'तपाईंको निवेदन अभिलेख'), '#/M9-03/' + a.id],
      actions: (a.status === 'query' ? [[L(ch, 'Reply to the query', 'जवाफ दिनुहोस्'), '#/M10-02/' + a.id]] : []).concat(c.state === 'red' ? [[L(ch, 'Register grievance', 'गुनासो दर्ता'), 'griev:' + a.id]] : []).concat([[L(ch, 'Talk to an officer', 'कर्मचारीसँग कुरा गर्नुहोस्'), 'handover']]) });
  }

  /* Hand-over to a person (M3-05) → helpdesk ticket with the chat history */
  C.handover = function (s, ch) {
    if (ch.ticketId) { sys(ch, L(ch, 'You are already connected to the helpdesk (' + ch.ticketId + ').', 'तपाईं पहिले नै सहायता कक्षसँग जोडिनुभएको छ (' + ch.ticketId + ')।')); return; }
    var p = O.persona(), hour = new Date().getHours(), winter = [10, 11, 0].indexOf(O.parseDate(s.meta.today).getMonth()) > -1, /* Kartik 16 – Magh 15, approx. Nov–Jan */
      open = O.clock.isWorkingDay(s.meta.today) && hour >= 9 && hour < (winter ? 16 : 17);
    var t = { id: 'TKT-2026-' + String(1400 + (s.tickets || []).length), channel: 'chat', userId: p ? p.id : null, name: p ? p.name : 'Website visitor', subject: (ch.messages.filter(function (m) { return m.from === 'user'; })[0] || {}).text || 'Chat with assistant',
      status: 'open', at: O.store.now(), assignedTo: 'u-case', chatKey: C.key(), lang: ch.lang, history: ch.messages.map(function (m) { return { from: m.from, text: m.text, at: m.at }; }) };
    s.tickets.unshift(t);
    ch.ticketId = t.id;
    O.notify.add(s, { to: 'role:manager', type: 'info', title: 'Chat handed over', body: t.id + ' — ' + t.name + ': "' + t.subject.slice(0, 60) + '"', link: '#/M13-04?open=' + t.id, channels: ['app'] });
    if (open) sys(ch, L(ch, 'Connecting you to a helpdesk agent. Your conversation so far has been shared, so you do not need to repeat anything. Ticket ' + t.id + '.', 'तपाईंलाई सहायता कक्षका कर्मचारीसँग जोडिँदैछ। अहिलेसम्मको कुराकानी पठाइएको छ, दोहोर्याउनु पर्दैन। टिकट ' + t.id + '।'));
    else sys(ch, L(ch, 'Our agents work Monday–Friday, 09:00–16:00 in winter and 09:00–17:00 in summer. I have created ticket ' + t.id + ' with this conversation; an agent will reply by the next working day.', 'हाम्रा कर्मचारी सोमबार–शुक्रबार ०९:००–१७:०० उपलब्ध हुन्छन्। यो कुराकानीसहित टिकट ' + t.id + ' बनाइएको छ; अर्को कार्यदिनभित्र जवाफ आउनेछ।'));
  };

  /* Agent message from the helpdesk console */
  C.agentReply = function (s, ticket, text, agentName) {
    s.chats = s.chats || {};
    var ch = s.chats[ticket.chatKey];
    ticket.history.push({ from: 'agent', text: text, at: O.store.now() });
    if (ch) { ch.messages.push({ id: O.uid('m'), from: 'agent', name: agentName, text: text, at: O.store.now() }); ch.open = true; }
  };

  /* Main entry: user sends a message */
  C.send = function (s, text) {
    var ch = C.get(s);
    ch.messages.push({ id: O.uid('m'), from: 'user', text: text, at: O.store.now() });
    var lang = C.detect(text); if (lang === 'ne') ch.lang = 'ne';
    if (ch.ticketId) { var t = s.tickets.find(function (x) { return x.id === ch.ticketId; }); if (t && t.status !== 'closed') { t.history.push({ from: 'user', text: text, at: O.store.now() }); return; } }
    answer(s, ch, text);
  };
  function answer(s, ch, text) {
    var l = text.toLowerCase();
    if (/password|otp|पासवर्ड|ओटीपी|pin\b/.test(l)) { bot(ch, L(ch, 'For your safety I never ask for or accept passwords, PINs or OTPs. Please do not share them in this chat.', 'तपाईंको सुरक्षाका लागि म पासवर्ड, पिन वा ओटीपी कहिल्यै माग्दिनँ र लिँदिनँ। यहाँ नलेख्नुहोस्।'), { ai: false }); return; }
    if (/person|human|agent|officer|talk to|someone|manche|मान्छे|कर्मचारी|व्यक्ति/.test(l)) { C.handover(s, ch); return; }
    var gi = C.grievanceIntent(text);
    if (gi && !/^(how|what|which|when)\b|levels?|process/.test(l)) { grievanceAnswer(s, ch, text, gi); return; }
    if (/status|late|delay|stuck|where is my|my application|dhilo|ढिलो|kina|किन|स्थिति|निवेदन/.test(l)) { statusAnswer(s, ch); return; }
    var hit = KB.find(function (k) { return k.re.test(text); });
    var ed = hit && O.cms && O.cms.answer(hit.id);
    if (hit && ed && ed.status !== 'Published') hit = null; /* withdrawn by the administrator */
    if (hit) { bot(ch, ch.lang === 'ne' ? ((ed && ed.ne) || hit.ne) : ((ed && ed.en) || hit.en), { source: hit.source, actions: hit.actions }); return; }
    var extra = O.cms && O.cms.published('chatbot').find(function (x) { return x.keywords && !KB.some(function (k) { return k.id === x.id; }) && x.keywords.split(/\s*,\s*/).filter(Boolean).some(function (w) { return l.indexOf(w.toLowerCase()) > -1; }); });
    if (extra) { bot(ch, ch.lang === 'ne' && extra.ne ? extra.ne : extra.en, { source: ['NSWIIF knowledge base: ' + extra.title, '#/M1-08'] }); return; }
    var svc = O.data.services.find(function (x) { return l.indexOf(x.name.toLowerCase().split(' ')[0]) > -1 && x.name.length > 4 && l.length > 6 && new RegExp('\\b' + x.name.toLowerCase().split(' ')[0] + '\\b').test(l); });
    if (svc) { bot(ch, L(ch, svc.name + ' is handled by ' + O.agency(svc.agency).name + '. Time standard: ' + svc.slaText + '. Output: ' + svc.output + '.', svc.name + ' ' + (O.agency(svc.agency).ne || O.agency(svc.agency).name) + 'ले हेर्छ। समय: ' + svc.slaText + '।'), { source: ['Service: ' + svc.name, '#/M1-04/' + svc.id], actions: [['Open service', '#/M1-04/' + svc.id]] }); return; }
    bot(ch, L(ch, 'I am not confident I can answer that correctly, so I would rather not guess. I can connect you to an officer, or you can try Know Your Approvals.', 'यसको सही जवाफ दिन म निश्चित छैन, त्यसैले अनुमान गर्दिनँ। म तपाईंलाई कर्मचारीसँग जोड्न सक्छु, वा "आवश्यक स्वीकृतिहरू जान्नुहोस्" प्रयोग गर्न सक्नुहुन्छ।'),
      { ai: false, actions: [[L(ch, 'Talk to an officer', 'कर्मचारीसँग कुरा गर्नुहोस्'), 'handover'], [L(ch, 'Know Your Approvals', 'आवश्यक स्वीकृति'), '#/M2-01']] });
  };

  C.SUGGEST = {
    en: ['Which approvals do I need for a hotel?', 'Status of my application', 'Fee for company registration', 'Talk to a person'],
    ne: ['होटलका लागि कुन स्वीकृति चाहिन्छ?', 'मेरो निवेदन किन ढिलो भयो?', 'कम्पनी दर्ता शुल्क कति हो?', 'कर्मचारीसँग कुरा गर्न चाहन्छु']
  };

  /* Shared HTML for one message (web + iPhone) */
  C.messageHtml = function (s, m) {
    var esc = O.esc, icon = O.icon;
    if (m.from === 'system') return '<div class="cm sys">' + icon('info', 'ic-sm') + ' ' + esc(m.text) + '</div>';
    if (m.from === 'user') return '<div class="cm me"><div class="cb">' + esc(m.text) + '</div></div>';
    var card = '';
    if (m.appCard) { var a = O.engine.app(s, m.appCard); if (a) card = '<div class="c-card"><b>' + a.id + '</b><div class="text-xs">' + esc(O.service(a.serviceId).name) + '</div><div class="mt-2">' + O.ui.statusChip(a.status) + '</div><div class="mt-2">' + O.ui.timeClock(a.clock) + '</div></div>'; }
    var who = m.from === 'agent' ? '<div class="c-who">' + icon('headset', 'ic-sm') + ' ' + esc(m.name || 'Helpdesk agent') + '</div>' : '';
    return '<div class="cm bot' + (m.from === 'agent' ? ' agent' : '') + '">' + who + '<div class="cb">' + esc(m.text) + card +
      (m.source ? '<div class="c-src">' + icon('book-open', 'ic-sm') + ' Source: <a href="' + m.source[1] + '">' + esc(m.source[0]) + '</a></div>' : '') +
      ((m.actions || []).length ? '<div class="c-acts">' + m.actions.map(function (x) { return x[1] === 'handover' ? '<button class="chip chip-outline" data-chat-handover>' + esc(x[0]) + '</button>' : /^(mode|griev):/.test(x[1]) ? '<button class="chip chip-outline" data-chat-act="' + esc(x[1]) + '">' + esc(x[0]) + '</button>' : '<a class="chip chip-info" href="' + x[1] + '">' + esc(x[0]) + '</a>'; }).join('') + '</div>' : '') + '</div>' +
      (m.from === 'bot' ? '<div class="c-meta">' + (m.ai ? '<span>' + icon('sparkles', 'ic-sm') + ' AI-generated answer. Check the source.</span>' : '<span></span>') +
        '<span class="c-fb"><button data-fb="up" data-mid="' + m.id + '" class="' + (m.fb === 'up' ? 'on' : '') + '" title="Helpful">' + icon('thumbs-up', 'ic-sm') + '</button><button data-fb="down" data-mid="' + m.id + '" class="' + (m.fb === 'down' ? 'on' : '') + '" title="Not helpful">' + icon('thumbs-down', 'ic-sm') + '</button></span></div>' : '') + '</div>';
  };

  C.KB = KB;
  O.chat = C;
})(window.OSSC);
