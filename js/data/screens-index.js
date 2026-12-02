/* =====================================================================
   Appendix A screen inventory (115 screens: 89 MVP, 26 Later).
   Format: id | title | priority | area | device | round
   device: web | mobile (iPhone page) | tablet (iPad page) | web+mobile
   ===================================================================== */
(function (O) {
  'use strict';
  O.data = O.data || {};

  O.data.MODULES = {
    M1: 'Public portal and information hub', M2: 'AI-based Know Your Approvals (KYA)', M3: 'NLP-based AI chatbot',
    M4: 'Registration, e-KYC and secure login', M5: 'Unified business profile', M6: 'Entity Locker',
    M7: 'Common Application Form (CAF)', M8: 'Payments', M9: 'Investor dashboard and application tracker',
    M10: 'Queries, notifications and messages', M11: 'Agency workspace with AI auto-scrutiny', M12: 'Joint inspections',
    M13: 'Grievance and helpdesk', M14: 'Aftercare, renewals and compliance calendar', M15: 'Project monitoring (large projects)',
    M16: 'Public dashboards', M17: 'MIS, reports and analytics', M18: 'Administration console'
  };

  var RAW = [
    'M1-01|Home page|MVP|public|web|1', 'M1-02|Sector pages|MVP|public|web|1', 'M1-03|Service catalogue|MVP|public|web|1',
    'M1-04|Service detail page|MVP|public|web|1', 'M1-05|Acts, rules and policies library|MVP|public|web|3', 'M1-06|Incentives and facilities|MVP|public|web|3',
    'M1-07|Investment opportunities and GIS land bank|Later|public|web|4', 'M1-08|Citizen charter, FAQs and contact|MVP|public|web|3',
    'M2-01|KYA start|MVP|public|web+mobile|1', 'M2-02|Questionnaire|MVP|public|web+mobile|1', "M2-03|'We understood your project as…'|Later|public|web|1",
    'M2-04|Results|MVP|public|web|1', 'M2-05|Save, share, apply|MVP|public|web|1', 'M2-06|Compare scenarios|Later|public|web|4',
    'M3-01|Chat launcher|MVP|public|web|2', 'M3-02|Chat window|MVP|public|web+mobile|2', 'M3-03|Answer card|MVP|public|web|2',
    'M3-04|Logged-in actions|MVP|public|web|2', 'M3-05|Hand-over|MVP|public|web|2', 'M3-06|Feedback|MVP|public|web|2', 'M3-07|Voice input|Later|public|web|4',
    'M4-01|Sign up|MVP|auth|web|1', 'M4-02|e-KYC|MVP|auth|web|1', 'M4-03|Link to a business|MVP|auth|web|1',
    'M4-04|Authorised representative|MVP|investor|web|3', 'M4-05|Log in|MVP|auth|web|1', 'M4-06|Security settings|MVP|investor|web|3', 'M4-07|Official log-in|MVP|auth|web|1',
    'M5-01|Profile overview|MVP|investor|web|1', 'M5-02|Profile sections (tabs)|MVP|investor|web|1', 'M5-03|Edit and change request|MVP|investor|web|3',
    'M5-04|Consent and sharing log|MVP|investor|web|3', 'M5-05|Business switcher|MVP|investor|web|3',
    'M6-01|Locker home|MVP|investor|web+mobile|1', 'M6-02|Document detail|MVP|investor|web|1', 'M6-03|Upload|MVP|investor|web+mobile|1',
    'M6-04|Share|MVP|investor|web|1', 'M6-05|Expiry alerts|MVP|investor|web|2', 'M6-06|Public verification page|Later|public|web|4',
    'M7-01|Choose services|MVP|investor|web|1', 'M7-02|Form wizard|MVP|investor|web|1', 'M7-03|Prefilled fields|MVP|investor|web|1',
    'M7-04|Service annexes|MVP|investor|web|1', 'M7-05|Documents step|MVP|investor|web|1', 'M7-06|Review and check|MVP|investor|web|1',
    'M7-07|Declaration and sign|MVP|investor|web|1', 'M7-08|Submission confirmation|MVP|investor|web|1',
    'M8-01|Fee summary|MVP|investor|web|1', 'M8-02|Payment method|MVP|investor|web|1', 'M8-03|Payment status|MVP|investor|web|1',
    'M8-04|E-receipt|MVP|investor|web|1', 'M8-05|Payment history|MVP|investor|web|3', 'M8-06|Reconciliation (officer)|Later|agency|web|4',
    'M9-01|Dashboard home|MVP|investor|web+mobile|1', 'M9-02|Application list|MVP|investor|web+mobile|1',
    'M9-03|Application detail and timeline|MVP|investor|web+mobile|1', 'M9-04|Project plan view|MVP|investor|web|1',
    'M10-01|Notification centre|MVP|investor|web+mobile|1', 'M10-02|Query thread|MVP|investor|web+mobile|1',
    'M10-03|Notification preferences|MVP|investor|web|3', 'M10-04|WhatsApp alerts|Later|investor|mobile|4',
    'M11-01|Officer home|MVP|agency|web|1', 'M11-02|Work queue|MVP|agency|web|1', 'M11-03|Case view (core screen)|MVP|agency|web|1',
    'M11-04|AI-Assisted Form Scrutiny panel|MVP|agency|web|1', 'M11-05|Suggested queries|Later|agency|web|1', 'M11-06|Actions|MVP|agency|web+tablet|1',
    'M11-07|Inter-agency consultation|MVP|agency|web|3', 'M11-08|Assisted mode (NSWIIF desk)|MVP|agency|web|3',
    'M12-01|Inspection calendar (web)|Later|agency|web|2', "M12-02|Today's inspections (app)|Later|agency|mobile|2",
    'M12-03|Inspection detail (app)|Later|agency|mobile|2', 'M12-04|Checklist (app)|Later|agency|mobile|2',
    'M12-05|Sign-off (app)|Later|agency|mobile|2', 'M12-06|Inspection report|Later|agency|web|2',
    'M13-01|Raise a grievance|MVP|investor|web|2', 'M13-02|Grievance tracker|MVP|investor|web|2', 'M13-03|Escalation timeline|MVP|investor|web|2',
    'M13-04|Helpdesk console|MVP|agency|web|2', 'M13-05|Closure and feedback|MVP|investor|web|2',
    'M14-01|Compliance calendar|MVP|investor|web|2', 'M14-02|One-click renewal|MVP|investor|web|2', 'M14-03|Incentive claims|Later|investor|web|4',
    'M14-04|Expansion and changes|Later|investor|web|4', 'M14-05|Repatriation tracker|Later|investor|web|4',
    'M14-06|Exit and closure checklist|Later|investor|web|4', 'M14-07|Aftercare request|Later|investor|web|4',
    'M15-01|Portfolio view|Later|oversight|web+tablet|4', 'M15-02|Project page|Later|oversight|web+tablet|4',
    'M15-03|Investor progress update|Later|investor|web|4', 'M15-04|Issue escalation|Later|oversight|web|4', 'M15-05|Review meeting pack|Later|oversight|web|4',
    'M16-01|Headline tiles|MVP|public|web|3', 'M16-02|Agency table|MVP|public|web|3', 'M16-03|Service view|MVP|public|web|3',
    'M16-04|Trends|MVP|public|web|3', 'M16-05|Investment map|Later|public|web|3', 'M16-06|Open data|MVP|public|web|3',
    'M17-01|Management dashboard|MVP|oversight|web+tablet|3', 'M17-02|Time analysis|MVP|oversight|web|3', 'M17-03|Workload|MVP|oversight|web|3',
    'M17-04|Quality|MVP|oversight|web|3', 'M17-05|Drill-down|MVP|oversight|web|3', 'M17-06|Report builder|Later|oversight|web|4',
    'M18-01|Users and roles|MVP|admin|web|3', 'M18-02|Organisation set-up|MVP|admin|web|3', 'M18-03|Service catalogue manager|MVP|admin|web|3',
    'M18-04|Workflow designer|MVP|admin|web|3', 'M18-05|Rule management|MVP|admin|web|3', 'M18-06|Form builder|MVP|admin|web|3',
    'M18-07|Templates|MVP|admin|web|3', 'M18-08|Content management|MVP|admin|web|3', 'M18-09|Master data|MVP|admin|web|3',
    'M18-10|Integration monitor|MVP|admin|web|3', 'M18-11|Audit logs|MVP|admin|web|3'
  ];

  O.data.screens = RAW.map(function (r) {
    var p = r.split('|');
    return { id: p[0], module: p[0].split('-')[0], title: p[1], priority: p[2], area: p[3], device: p[4], round: +p[5] };
  });
  /* Built but not shown in this demonstration (brief 2 §26: administrator audit log view) */
  O.data.HIDDEN_SCREENS = ['M18-11'];
})(window.OSSC);