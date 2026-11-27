// Complete report metadata, sample hospitals, price catalog, subsidies, and literature survey

export const PROJECT_INFO = {
  title: 'MediQueue',
  subtitle: 'Digital Queue Management System for Health Camps',
  institution: 'RNS Institute of Technology',
  affiliation: 'Autonomous Institution Affiliated to VTU, Belagavi • Approved by AICTE • Accredited by NAAC with \'A+\' Grade',
  location: 'R R Nagar, Dr. Vishnuvardhan Road, Bengaluru - 560 098',
  department: 'Department of CSE (AI&ML)',
  semester: '3rd Semester • ODD SEM 2026-27',
  course: 'Community Project / Societal Project (1BCP308)',
  date: '21/11/2026',
  batch: '74',
  guide: 'Mrs. Jayshree Nagraj, Assistant Professor, Dept of CSE(AI&ML)',
  team: [
    { usn: '1RN25CI041', section: 'A', name: 'Bharath J' },
    { usn: '1RN25CI001', section: 'A', name: 'Aarav Mishra' },
    { usn: '1RN25CI023', section: 'A', name: 'Anirudh G' },
    { usn: '1RN25CI015', section: 'A', name: 'Akruth K V' }
  ]
};

export const PROBLEM_GAPS = [
  {
    title: 'Queue studies stop at prediction',
    detail: 'Recent ML work forecasts waiting times or crowding [1]–[3], but none connects the queue to prices, subsidies, or billing. Guo et al. [1] even left out pharmacy because it lacked a check-in step.'
  },
  {
    title: 'No "Hold" state for tokens',
    detail: 'Older queue systems only have Not Arrived, In Progress, and Completed. A patient who steps away briefly either loses their place or blocks the queue.'
  },
  {
    title: 'Offline verification is missing',
    detail: 'Existing OTP and QR systems [4], [5], [7] break when hospital servers or networks go down. An ECDSA-signed appointment QR verifiable offline has not been described.'
  },
  {
    title: 'Prices are hard to see and compare',
    detail: 'Large price variability persists [11], alongside medicine stock-outs and low trust in generics [9], [10]. Patients lack a simple hospital-wise price comparison tool.'
  },
  {
    title: 'Subsidy & eligibility info is scattered',
    detail: 'Ayushman Bharat PM-JAY awareness and utilisation gaps [8] show patients cannot easily check covered treatments and eligibility per hospital before travelling.'
  },
  {
    title: 'Payment is detached from the visit',
    detail: 'Billing-counter delays hurt patient experience [12]. Payment is rarely tied directly to the appointment or token for during/after-visit checkout.'
  },
  {
    title: 'Little support for staff reporting',
    detail: 'Existing systems overlook one-click CSV/spreadsheet export of queue and patient details with masking and audit logs for hospital reporting.'
  }
];

export const OBJECTIVES = [
  'Build one integrated platform joining appointment booking, live queue management, price transparency, and payment.',
  'Let patients pay during or after the appointment via an online payment sandbox with linked receipts.',
  'Issue a cryptographically signed (ECDSA P-256) QR code at booking verifiable offline when servers/networks fail.',
  'Show hospital-entered medicine and treatment prices under every hospital.',
  'Display government subsidy schemes and eligibility rules supplied by each hospital.',
  'Add a Paused (Hold) option to the queue: paused tokens stay at the very front while the next waiting token is called.',
  'Provide a side-by-side price comparison tool across 2–4 patient-selected hospitals.',
  'Enable role-restricted CSV/spreadsheet export with audit logging and Gmail-based 6-digit OTP login.'
];

export const LITERATURE_SURVEY = [
  {
    id: 1,
    author: 'Guo L. L. et al., 2025',
    title: 'Predicting Waiting Times for Medical Tasks in a Pediatric Hospital Using Machine Learning',
    methodology: 'Queue-theory features on 230,864 time-stamped records; linear regression + 8 ML models; 10-fold CV; SHAP',
    findings: 'Tree-based models (RF, CART) predicted lab-test waits best (R² 0.88–0.93); queuing patients was top predictor',
    limitations: 'Single hospital, winter data; radiology predicted poorly; pharmacy excluded (no check-in step)'
  },
  {
    id: 2,
    author: 'Vural O. et al., 2025',
    title: 'An AI-Based Framework for Predicting Emergency Department Overcrowding',
    methodology: '11 ML & deep-learning models forecast ED waiting count hourly (6h ahead) and daily',
    findings: 'Best hourly model TSiTPlus (MAE 4.19); best daily model XCMPlus (MAE 2.00)',
    limitations: 'One US ED; manager-only crowding forecasts — no patient-facing queue, price or billing'
  },
  {
    id: 3,
    author: 'Quan X. et al., 2026',
    title: 'Artificial Intelligence in Outpatient Management: A Simulation-Based Study in a Chinese Tertiary Hospital',
    methodology: 'LSTM vs ARIMA outpatient-flow forecasting; discrete-event simulation of AI scheduling; physician survey',
    findings: 'LSTM improved accuracy ~15%; simulated AI scheduling cut average wait from 42 to 28 min',
    limitations: 'Largely simulated data; no pricing or payment support'
  },
  {
    id: 4,
    author: 'Hemalatha S. et al., 2025',
    title: 'A Framework for Enhancing Transparency and Security in Telehealth Record Access Using Dual One-Time Passwords',
    methodology: 'Dual-consent OTP web app with random OTP, role-based access, time-bound validation',
    findings: 'Avg OTP delivery 25 ms, API 35 ms, record load 18 ms; lower deployment complexity than MFA',
    limitations: 'Tested under controlled network; built for telehealth records, not appointments or queues'
  },
  {
    id: 5,
    author: 'Nagalingam D. & Mohamad Sukri K. A., 2025',
    title: 'Hannani Clinic Appointment System with D-OTP (HCAS)',
    methodology: 'HTML/CSS/JS + MySQL web appointment system with e-mail OTP, lockout, timeout, reCAPTCHA',
    findings: 'Shows e-mail OTP login combines well with appointment booking in small clinics',
    limitations: 'Single clinic; always requires internet; no live queue status, pricing or payments'
  },
  {
    id: 6,
    author: 'Chang C.-Y. et al., 2026',
    title: 'Initial Implementation of E-Prescribing: Evidence from Eastern Taiwan',
    methodology: 'Survey of 107 health professionals; SEM of trust, satisfaction, intention to use',
    findings: 'Institutional trust strongly drove digital trust; satisfaction mediated intention to use',
    limitations: 'Small regional volunteer sample; perception study with no technical system evaluated'
  },
  {
    id: 7,
    author: 'Andhale S. T. et al., 2025',
    title: 'Advanced Medical Data Security with Smart Cards, QR Codes & Aadhar',
    methodology: 'Java/JSP/MySQL; AES-encrypted QR linked to smart cards with Aadhaar identity checks',
    findings: 'Authorised staff can open encrypted patient records by scanning a QR code',
    limitations: 'Needs smart-card hardware; aimed at record access, not queue verification or offline use'
  },
  {
    id: 8,
    author: 'Fernandez S. & Konjengbam S., 2026',
    title: 'Knowledge, Attitude and Utilization of Ayushman Bharat PM-JAY among General Population of Bishnupur District',
    methodology: 'Community cross-sectional survey on socio-demographics, knowledge, and attitude',
    findings: 'Scheme knowledge varied across groups and strongly linked to favourable attitude',
    limitations: 'One district in Manipur; awareness only — no hospital-wise eligibility or price details'
  },
  {
    id: 9,
    author: 'Mahima Prakash M. D. et al., 2025',
    title: 'Public Perception of Jan Aushadhi Medicines in Mysore City',
    methodology: 'Prospective observational questionnaire study on generic & Jan Aushadhi medicines',
    findings: '86% felt Jan Aushadhi medicines were cost-effective and wanted outlets in every hospital',
    limitations: 'Single city; perception data only — no price-comparison or availability tool'
  },
  {
    id: 10,
    author: 'Public Health Action, 2026 (doi:10.5588/pha.26.0033)',
    title: 'Gaps in Access and Trust: Essential Medicine Availability, Affordability and Barriers to Generic Medicine Use',
    methodology: 'Mixed methods in 4 Tamil Nadu districts: 50 essential medicines in 70 pharmacies, 1,750 interviews',
    findings: 'Barriers: stock-outs, doubts about effectiveness, weak marketing of generics',
    limitations: 'One state; reports barriers but provides no digital price or availability viewer'
  },
  {
    id: 11,
    author: 'Wiencek J. et al., 2025',
    title: 'Price Variability of Eight Common Laboratory Tests across All Licensed Tennessee Hospitals',
    methodology: 'Analysis of published hospital prices for 8 lab tests vs county income, region, ownership',
    findings: 'Large price variability persisted despite disclosure rules; region & ownership affected prices',
    limitations: 'US lab tests only; researcher analysis rather than patient-facing comparison tool'
  },
  {
    id: 12,
    author: 'Babu E. M. N. et al., 2025',
    title: 'Optimizing Hospital Operations – A Case Study of Patients\' Experience with Different Modes of Payments',
    methodology: 'Questionnaire study of 5,309 private hospital patients across payment modes',
    findings: 'Billing-counter delays and payment-mode friction directly shaped patient experience',
    limitations: 'Single private hospital; payment treated separately from appointments and queues'
  }
];

export const SDGS = [
  {
    code: 'SDG 3',
    name: 'Good Health and Well-being',
    relevance: 'Supports access to affordable essential medicines and financial protection (Target 3.8) by showing prices and subsidies; reduces waiting for care.'
  },
  {
    code: 'SDG 10',
    name: 'Reduced Inequalities',
    relevance: 'Gives every patient identical price and subsidy information, helping low-income families choose affordable care.'
  },
  {
    code: 'SDG 9',
    name: 'Industry, Innovation and Infrastructure',
    relevance: 'Uses ECDSA digital signatures, QR codes, and PWA web technology to build resilient hospital infrastructure that works through network failures.'
  },
  {
    code: 'SDG 16',
    name: 'Peace, Justice and Strong Institutions',
    relevance: 'Promotes transparent, accountable healthcare institutions through open pricing and tamper-evident appointment verification.'
  }
];

export const PROGRAM_OUTCOMES = [
  { code: 'PO1', name: 'Engineering knowledge', mapping: 'Applies data structures, databases, networking, and ECDSA cryptography.' },
  { code: 'PO2', name: 'Problem analysis', mapping: 'Analyses fragmented queue, pricing, and billing problems via 12 recent studies.' },
  { code: 'PO3', name: 'Design/development of solutions', mapping: 'Designs 3-client architecture, Hold-enabled queue state machine, and offline QR verification.' },
  { code: 'PO5', name: 'Modern tool usage', mapping: 'Uses Web PWA, Node/Express concepts, PostgreSQL/Redis architecture, ECDSA, and payment sandbox.' },
  { code: 'PO6', name: 'The engineer and society', mapping: 'Addresses patient cost transparency and access to government subsidies.' },
  { code: 'PO8', name: 'Ethics', mapping: 'Protects patient data via OTP hashing, RBAC, masked exports, and DPDP Act 2023 alignment.' },
  { code: 'PO9', name: 'Individual and team work', mapping: 'Work divided among Batch 74 team members by module.' },
  { code: 'PO10', name: 'Communication', mapping: 'Project report, interactive demonstration, and documentation.' },
  { code: 'PO11', name: 'Project management', mapping: '5-phase iterative plan with testing and evaluation milestones.' },
  { code: 'PO12', name: 'Life-long learning', mapping: 'Adopting modern cryptographic verification, PWA offline patterns, and healthcare-IT standards.' }
];

export const HOSPITALS = [
  {
    id: 'H1',
    name: 'RNS Community Health Camp & OPD',
    type: 'Charitable / Camp OPD',
    area: 'R R Nagar, Bengaluru',
    empanelled: ['Ayushman Bharat PM-JAY', 'Jan Aushadhi Kendra', 'Karnataka Arogya'],
    doctors: [
      { id: 'D1', name: 'Dr. Kavitha Rao', dept: 'General Medicine', slots: ['09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM'] },
      { id: 'D2', name: 'Dr. Suresh Hegde', dept: 'Pediatrics & Immunization', slots: ['10:00 AM', '10:45 AM', '11:30 AM'] }
    ]
  },
  {
    id: 'H2',
    name: 'Janata District Government Hospital',
    type: 'Government Hospital',
    area: 'Kengeri Satellite Town, Bengaluru',
    empanelled: ['Ayushman Bharat PM-JAY', 'Jan Aushadhi Kendra', 'Free Essential Drug List'],
    doctors: [
      { id: 'D3', name: 'Dr. Meenakshi Nair', dept: 'General Medicine', slots: ['09:00 AM', '09:45 AM', '10:30 AM', '11:15 AM'] },
      { id: 'D4', name: 'Dr. Raghavendra Bhat', dept: 'Orthopedics', slots: ['10:15 AM', '11:00 AM', '11:45 AM'] }
    ]
  },
  {
    id: 'H3',
    name: 'Sahyadri Multispecialty Clinic',
    type: 'Private Clinic',
    area: 'Uttarahalli Main Rd, Bengaluru',
    empanelled: ['Ayushman Bharat PM-JAY (Select Procedures)'],
    doctors: [
      { id: 'D5', name: 'Dr. Arvind Kulkarni', dept: 'Cardiology & General OPD', slots: ['09:30 AM', '10:15 AM', '11:00 AM'] }
    ]
  },
  {
    id: 'H4',
    name: 'Kaveri Rural Primary Health Centre',
    type: 'Rural / Low-Connectivity PHC',
    area: 'Bidadi Taluk, Ramanagara',
    empanelled: ['Ayushman Bharat PM-JAY', 'Jan Aushadhi Kendra', 'State Maternal & Child Care'],
    doctors: [
      { id: 'D6', name: 'Dr. Pradeep Gowda', dept: 'Primary Health & Camp OPD', slots: ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM'] }
    ]
  }
];

export const INITIAL_PRICES = [
  // Consultation & Diagnostics
  { id: 'P1', hospitalId: 'H1', item: 'OPD General Consultation', category: 'Consultation', price: 50, genericNote: 'Health Camp Subsidized Fee', subsidyTag: 'Free for BPL / PM-JAY', version: 'v2.1' },
  { id: 'P2', hospitalId: 'H2', item: 'OPD General Consultation', category: 'Consultation', price: 20, genericNote: 'Govt OPD Registration', subsidyTag: 'Free under Govt OPD', version: 'v3.0' },
  { id: 'P3', hospitalId: 'H3', item: 'OPD General Consultation', category: 'Consultation', price: 450, genericNote: 'Standard Private OPD', subsidyTag: 'Not covered', version: 'v1.4' },
  { id: 'P4', hospitalId: 'H4', item: 'OPD General Consultation', category: 'Consultation', price: 10, genericNote: 'PHC Nominal Slip', subsidyTag: 'Free for All Camp Patients', version: 'v1.2' },

  { id: 'P5', hospitalId: 'H1', item: 'Complete Blood Count (CBC)', category: 'Lab Test', price: 180, genericNote: 'Camp Diagnostic Rate', subsidyTag: 'PM-JAY Inpatient / Camp Free', version: 'v2.1' },
  { id: 'P6', hospitalId: 'H2', item: 'Complete Blood Count (CBC)', category: 'Lab Test', price: 120, genericNote: 'Govt Lab Rate', subsidyTag: 'Free for BPL Cardholders', version: 'v3.0' },
  { id: 'P7', hospitalId: 'H3', item: 'Complete Blood Count (CBC)', category: 'Lab Test', price: 380, genericNote: 'Automated Analyzer', subsidyTag: 'Self-pay', version: 'v1.4' },
  { id: 'P8', hospitalId: 'H4', item: 'Complete Blood Count (CBC)', category: 'Lab Test', price: 100, genericNote: 'PHC Lab', subsidyTag: 'Free under State Scheme', version: 'v1.2' },

  { id: 'P9', hospitalId: 'H1', item: 'Blood Glucose (Fasting / PP)', category: 'Lab Test', price: 60, genericNote: 'Glucometer / Lab', subsidyTag: 'Free at Screening Camp', version: 'v2.1' },
  { id: 'P10', hospitalId: 'H2', item: 'Blood Glucose (Fasting / PP)', category: 'Lab Test', price: 40, genericNote: 'Govt Lab', subsidyTag: 'Free under NCD Program', version: 'v3.0' },
  { id: 'P11', hospitalId: 'H3', item: 'Blood Glucose (Fasting / PP)', category: 'Lab Test', price: 140, genericNote: 'Private Lab', subsidyTag: 'Self-pay', version: 'v1.4' },
  { id: 'P12', hospitalId: 'H4', item: 'Blood Glucose (Fasting / PP)', category: 'Lab Test', price: 30, genericNote: 'PHC Screening', subsidyTag: 'Free for Senior Citizens', version: 'v1.2' },

  // Medicines (highlighting Jan Aushadhi generic pricing!)
  { id: 'P13', hospitalId: 'H1', item: 'Metformin 500mg (10 Tabs)', category: 'Medicine', price: 14, genericNote: 'Jan Aushadhi Generic', subsidyTag: 'Jan Aushadhi 75% Lower', version: 'v2.1' },
  { id: 'P14', hospitalId: 'H2', item: 'Metformin 500mg (10 Tabs)', category: 'Medicine', price: 12, genericNote: 'Jan Aushadhi / Essential Drug', subsidyTag: 'Free for Registered Diabetics', version: 'v3.0' },
  { id: 'P15', hospitalId: 'H3', item: 'Metformin 500mg (10 Tabs)', category: 'Medicine', price: 58, genericNote: 'Branded Formulation', subsidyTag: 'No subsidy', version: 'v1.4' },
  { id: 'P16', hospitalId: 'H4', item: 'Metformin 500mg (10 Tabs)', category: 'Medicine', price: 10, genericNote: 'Jan Aushadhi Generic', subsidyTag: 'Free at PHC Counter', version: 'v1.2' },

  { id: 'P17', hospitalId: 'H1', item: 'Paracetamol 650mg (15 Tabs)', category: 'Medicine', price: 18, genericNote: 'Jan Aushadhi Generic', subsidyTag: 'Camp Pharmacy Stock', version: 'v2.1' },
  { id: 'P18', hospitalId: 'H2', item: 'Paracetamol 650mg (15 Tabs)', category: 'Medicine', price: 15, genericNote: 'Govt Essential Medicine', subsidyTag: 'Free with OPD Slip', version: 'v3.0' },
  { id: 'P19', hospitalId: 'H3', item: 'Paracetamol 650mg (15 Tabs)', category: 'Medicine', price: 42, genericNote: 'Branded Strip', subsidyTag: 'No subsidy', version: 'v1.4' },
  { id: 'P20', hospitalId: 'H4', item: 'Paracetamol 650mg (15 Tabs)', category: 'Medicine', price: 12, genericNote: 'Jan Aushadhi Generic', subsidyTag: 'Free with OPD Slip', version: 'v1.2' },

  { id: 'P21', hospitalId: 'H1', item: 'Amoxicillin 500mg (10 Caps)', category: 'Medicine', price: 28, genericNote: 'Jan Aushadhi Generic', subsidyTag: 'Jan Aushadhi Outlet', version: 'v2.1' },
  { id: 'P22', hospitalId: 'H2', item: 'Amoxicillin 500mg (10 Caps)', category: 'Medicine', price: 25, genericNote: 'Generic Supply', subsidyTag: 'Free under Essential List', version: 'v3.0' },
  { id: 'P23', hospitalId: 'H3', item: 'Amoxicillin 500mg (10 Caps)', category: 'Medicine', price: 96, genericNote: 'Branded Antibiotic', subsidyTag: 'No subsidy', version: 'v1.4' },
  { id: 'P24', hospitalId: 'H4', item: 'Amoxicillin 500mg (10 Caps)', category: 'Medicine', price: 22, genericNote: 'Jan Aushadhi Generic', subsidyTag: 'Free for BPL / Camp', version: 'v1.2' }
];

export const INITIAL_SUBSIDIES = [
  {
    id: 'S1',
    hospitalId: 'H1',
    scheme: 'Ayushman Bharat PM-JAY',
    coveredItems: 'Secondary & tertiary surgical procedures, camp follow-up diagnostics',
    eligibility: 'SECC-listed / BPL families & eligible senior citizens (70+)',
    documents: 'Ayushman Card / Aadhaar Card / Ration Card'
  },
  {
    id: 'S2',
    hospitalId: 'H1',
    scheme: 'Pradhan Mantri Bhartiya Janaushadhi Pariyojana',
    coveredItems: 'Metformin, Paracetamol, Amoxicillin, Iron & Folic Acid, ORS (50–80% cheaper)',
    eligibility: 'Open to all patients with a valid prescription',
    documents: 'Doctor Prescription / Camp Token Slip'
  },
  {
    id: 'S3',
    hospitalId: 'H2',
    scheme: 'Karnataka Arogya & Free Essential Drug List',
    coveredItems: 'OPD consultation, CBC, Blood Glucose, essential generic medicines',
    eligibility: 'All state residents; BPL cardholders receive zero-fee lab tests',
    documents: 'BPL Ration Card / Aadhaar Card'
  },
  {
    id: 'S4',
    hospitalId: 'H3',
    scheme: 'Ayushman Bharat PM-JAY (Empanelled Packages)',
    coveredItems: 'Select cardiology & inpatient surgical packages only (OPD excluded)',
    eligibility: 'Verified PM-JAY beneficiaries with pre-authorization',
    documents: 'PM-JAY e-Card + Photo ID'
  },
  {
    id: 'S5',
    hospitalId: 'H4',
    scheme: 'Rural PHC & State Maternal/NCD Screening Scheme',
    coveredItems: 'Free primary consultation, diabetes/hypertension screening, essential antibiotics',
    eligibility: 'All rural & camp walk-in patients',
    documents: 'Aadhaar or Camp Registration Token'
  }
];
