import {
  HOSPITALS,
  LITERATURE_SURVEY,
  OBJECTIVES,
  PROBLEM_GAPS,
  PROGRAM_OUTCOMES,
  PROJECT_INFO,
  SDGS
} from './data.js';
import { renderQrSvg } from './qr.js';
import { signAppointmentPayload } from './crypto.js';
import {
  addPriceRecord,
  bookAppointment,
  generateQueueCsv,
  getOrderedQueue,
  getState,
  initCryptoAndSeedQrs,
  maskEmail,
  processSandboxPayment,
  quickSwitchRole,
  requestGmailOtp,
  resetDemoData,
  setPauseLimitMinutes,
  subscribe,
  syncOfflineScansToServer,
  syncPublicKeysOnline,
  toggleOfflineMode,
  transitionToken,
  verifyGmailOtp,
  verifyQrWithOfflineApp
} from './store.js';

let activeTab = 'overview';
let overviewSubtab = 'summary';
let selectedHospitalQueue = 'H1';
let selectedPriceHospital = 'ALL';
let priceSearchQuery = '';
let priceCategoryFilter = 'ALL';
let compareHospitals = ['H1', 'H2', 'H3'];
let litFilter = '';
let selectedAppointmentId = null;
let lastVerifierResult = null;
let verifierInputText = '';
let activePayAptId = null;

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 3400);
}

function statusBadge(status) {
  const clsMap = {
    'Not Arrived': 'badge-not-arrived',
    Waiting: 'badge-waiting',
    Paused: 'badge-paused',
    Called: 'badge-called',
    'In Progress': 'badge-in-progress',
    Completed: 'badge-completed'
  };
  const label = status === 'Paused' ? 'PAUSED (Hold)' : status;
  return `<span class="badge ${clsMap[status] || 'badge-waiting'}">${escHtml(label)}</span>`;
}

function hospitalById(id) {
  return HOSPITALS.find((h) => h.id === id) || HOSPITALS[0];
}

function doctorById(hospitalId, doctorId) {
  const h = hospitalById(hospitalId);
  return h.doctors.find((d) => d.id === doctorId) || h.doctors[0];
}

function updateTopbar() {
  const s = getState();
  const netBtn = document.getElementById('network-toggle');
  const netLbl = document.getElementById('network-label');
  netBtn.className = `net-pill ${s.isOffline ? 'offline' : 'online'}`;
  netLbl.textContent = s.isOffline ? 'Offline (Server Down)' : 'Online';

  document.getElementById('session-badge').textContent = `${s.session.role}: ${s.session.name}`;

  document.querySelectorAll('#main-nav .nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
  });
}

// ---------------- VIEW 1: OVERVIEW & REPORT ----------------
function renderOverview() {
  const s = getState();
  const activeQueue = getOrderedQueue('H1');
  const pausedCount = activeQueue.filter((a) => a.status === 'Paused').length;
  const waitingCount = activeQueue.filter((a) => a.status === 'Waiting').length;

  const subNav = `
    <div class="subtabs">
      <button class="subtab ${overviewSubtab === 'summary' ? 'active' : ''}" data-ov="summary">Problem, Objectives &amp; Scope</button>
      <button class="subtab ${overviewSubtab === 'architecture' ? 'active' : ''}" data-ov="architecture">Architecture &amp; Hold Flow</button>
      <button class="subtab ${overviewSubtab === 'literature' ? 'active' : ''}" data-ov="literature">Literature Survey (12 Studies)</button>
      <button class="subtab ${overviewSubtab === 'sdgs' ? 'active' : ''}" data-ov="sdgs">SDGs, POs &amp; Team</button>
    </div>
  `;

  let subBody = '';
  if (overviewSubtab === 'summary') {
    subBody = `
      <div class="grid-2" style="margin-bottom:18px;">
        <div class="card">
          <h3 class="card-title">1. Problem Statement</h3>
          <p style="font-size:0.9rem; color:var(--text-muted); margin-top:0;">
            Traditional hospital queue systems only address appointment scheduling and waiting time, leaving medicine price transparency, pharmacy billing, government subsidies, and offline verification fragmented across disconnected tools.
          </p>
          <p style="font-size:0.9rem; margin-bottom:0;">
            <strong>MediQueue</strong> unifies the entire patient journey — from booking and ECDSA-signed offline QR check-in to Hold-enabled live queues, hospital-wise price &amp; subsidy comparison, during/after-visit payment, and staff CSV reporting.
          </p>
        </div>

        <div class="card">
          <h3 class="card-title">4. Objectives (All 8 Implemented Live)</h3>
          <ol style="margin:0; padding-left:18px; font-size:0.86rem; color:var(--text-muted);">
            ${OBJECTIVES.map((o) => `<li style="margin-bottom:5px;">${escHtml(o)}</li>`).join('')}
          </ol>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <h3 class="card-title">3. Seven Research &amp; Operational Gaps Identified</h3>
        <div class="grid-3">
          ${PROBLEM_GAPS.map((g, idx) => `
            <div style="border:1px solid var(--border); border-radius:8px; padding:12px; background:var(--surface-alt);">
              <div style="font-weight:700; font-size:0.88rem; color:var(--primary); margin-bottom:4px;">Gap ${idx + 1}: ${escHtml(g.title)}</div>
              <div style="font-size:0.82rem; color:var(--text-muted);">${escHtml(g.detail)}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3 class="card-title">Scope — Included in MediQueue</h3>
          <ul style="margin:0; padding-left:18px; font-size:0.86rem; color:var(--text-muted);">
            <li>Patient web app (responsive PWA) &amp; hospital staff/doctor dashboard.</li>
            <li>Dedicated offline verifier mode for counter QR verification when network fails.</li>
            <li>All 8 core features built and testable with sample hospital datasets (H1–H4).</li>
            <li>Hospital-entered medicine/treatment price lists and government subsidy rules.</li>
            <li>Payment-gateway test (sandbox) checkout with webhook receipts.</li>
          </ul>
        </div>
        <div class="card">
          <h3 class="card-title">Scope — Future Work (Not Included)</h3>
          <ul style="margin:0; padding-left:18px; font-size:0.86rem; color:var(--text-muted);">
            <li>Clinical electronic health records, diagnosis, or prescribing advice.</li>
            <li>Insurance claim settlement and live government database integration.</li>
            <li>Real-money payment processing and pharmacy inventory management.</li>
            <li>Machine-learning waiting-time prediction (guided by studies [1]–[3]).</li>
          </ul>
        </div>
      </div>
    `;
  } else if (overviewSubtab === 'architecture') {
    subBody = `
      <div class="card" style="margin-bottom:18px;">
        <h3 class="card-title">5.2 System Architecture (3 Clients • App Layer • Data Layer)</h3>
        <div class="arch-layer">
          <div class="arch-layer-title">Clients Layer</div>
          <div class="arch-boxes">
            <div class="arch-node"><strong>Patient Web App (PWA)</strong><span>Book • Pay • Compare Prices • View Subsidies</span></div>
            <div class="arch-node"><strong>Hospital Staff / Doctor Dashboard</strong><span>Queue Control • Hold (Pause) • Export CSV</span></div>
            <div class="arch-node"><strong>Offline Verifier App</strong><span>Works with no network • Cached ECDSA Public Key</span></div>
          </div>
        </div>
        <div class="arch-layer">
          <div class="arch-layer-title">Application Layer (Node.js / Express + REST + WebSocket)</div>
          <div class="arch-boxes">
            <div class="arch-node"><strong>Gmail OTP Auth</strong><span>6-digit hashed OTP • 5m TTL • JWT</span></div>
            <div class="arch-node"><strong>Queue Engine (Hold)</strong><span>Paused priority ordering</span></div>
            <div class="arch-node"><strong>Price &amp; Subsidy Service</strong><span>Versioned lists &amp; 2–4 hospital compare</span></div>
            <div class="arch-node"><strong>QR Signing &amp; Payment</strong><span>ECDSA P-256 • Sandbox webhooks</span></div>
            <div class="arch-node"><strong>CSV / XLSX Export</strong><span>Masked columns + audit log</span></div>
          </div>
        </div>
        <div class="arch-layer" style="margin-bottom:0;">
          <div class="arch-layer-title">Data &amp; External Layer (DPDP Act 2023 Compliant)</div>
          <div class="arch-boxes">
            <div class="arch-node"><strong>PostgreSQL</strong><span>Users, Hospitals, Appointments, Prices, Subsidies, Payments, Audit Logs</span></div>
            <div class="arch-node"><strong>Redis</strong><span>Live Queue State, Hashed OTPs &amp; Rate Limits</span></div>
            <div class="arch-node"><strong>Gmail SMTP &amp; Payment Sandbox</strong><span>OTP Email Delivery • UPI/Card Test Mode</span></div>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3 class="card-title">5.5 Queue State Machine with Proposed 'Hold' State</h3>
          <div class="state-flow" style="margin-bottom:12px;">
            ${statusBadge('Not Arrived')} <span class="state-arrow">→</span>
            ${statusBadge('Waiting')} <span class="state-arrow">→</span>
            ${statusBadge('Called')} <span class="state-arrow">→</span>
            ${statusBadge('In Progress')} <span class="state-arrow">→</span>
            ${statusBadge('Completed')}
          </div>
          <div class="alert alert-warn" style="margin-bottom:0;">
            <strong>Hold Rule:</strong> Marking a token <strong>Paused</strong> moves it to the very beginning of the queue and immediately calls the next Waiting token so the doctor is never idle. Priority order: <strong>Paused tokens first</strong>, then <strong>Waiting tokens by arrival time</strong>, with a configurable pause time limit (${s.pauseLimitMinutes} min).
          </div>
        </div>
        <div class="card">
          <h3 class="card-title">5.4 Offline Appointment Verification (ECDSA P-256)</h3>
          <p style="font-size:0.86rem; color:var(--text-muted); margin-top:0;">
            <strong>Online Booking:</strong> Server builds compact payload (ID, hospital, doctor, slot, token, issue &amp; expiry) and signs with hospital's ECDSA P-256 private key.
          </p>
          <p style="font-size:0.86rem; color:var(--text-muted); margin-bottom:0;">
            <strong>Network Outage:</strong> Counter verifier app scans the QR locally using the cached public key, checks expiry &amp; local scanned IDs (replay prevention), displays <em>Valid / Invalid / Expired</em>, and syncs when network returns.
          </p>
        </div>
      </div>
    `;
  } else if (overviewSubtab === 'literature') {
    const filtered = LITERATURE_SURVEY.filter((row) => {
      const q = litFilter.trim().toLowerCase();
      if (!q) return true;
      return (
        row.author.toLowerCase().includes(q) ||
        row.title.toLowerCase().includes(q) ||
        row.methodology.toLowerCase().includes(q) ||
        row.findings.toLowerCase().includes(q) ||
        row.limitations.toLowerCase().includes(q)
      );
    });
    subBody = `
      <div class="card">
        <div class="card-title">
          <span>2. Literature Survey (12 Recent Studies, 2025–2026)</span>
          <input id="lit-search" class="input" style="max-width:280px;" placeholder="Filter by author, ML, OTP, QR, pricing..." value="${escHtml(litFilter)}" />
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Author &amp; Year</th>
                <th>Title of the Paper</th>
                <th>Methodology / Techniques</th>
                <th>Key Findings</th>
                <th>Limitations</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map((r) => `
                <tr>
                  <td><strong>[${r.id}]</strong></td>
                  <td>${escHtml(r.author)}</td>
                  <td><strong>${escHtml(r.title)}</strong></td>
                  <td>${escHtml(r.methodology)}</td>
                  <td>${escHtml(r.findings)}</td>
                  <td style="color:var(--text-muted);">${escHtml(r.limitations)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else {
    subBody = `
      <div class="grid-2" style="margin-bottom:18px;">
        <div class="card">
          <h3 class="card-title">8. Sustainable Development Goals (SDGs)</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>SDG</th><th>Relevance to MediQueue</th></tr></thead>
              <tbody>
                ${SDGS.map((g) => `
                  <tr>
                    <td><strong>${escHtml(g.code)}</strong><br/><span style="font-size:0.78rem; color:var(--text-muted);">${escHtml(g.name)}</span></td>
                    <td>${escHtml(g.relevance)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
        <div class="card">
          <h3 class="card-title">Program Outcomes (POs)</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>PO</th><th>Mapping</th></tr></thead>
              <tbody>
                ${PROGRAM_OUTCOMES.map((po) => `
                  <tr>
                    <td><strong>${escHtml(po.code)}</strong><br/><span style="font-size:0.78rem; color:var(--text-muted);">${escHtml(po.name)}</span></td>
                    <td>${escHtml(po.mapping)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Project Team — Batch ${PROJECT_INFO.batch} (${PROJECT_INFO.institution})</h3>
        <p style="font-size:0.86rem; color:var(--text-muted); margin-top:0;">
          ${escHtml(PROJECT_INFO.department)} • ${escHtml(PROJECT_INFO.semester)} • ${escHtml(PROJECT_INFO.course)} • Date: ${escHtml(PROJECT_INFO.date)}<br/>
          <strong>Guide:</strong> ${escHtml(PROJECT_INFO.guide)}
        </p>
        <div class="table-wrap">
          <table>
            <thead><tr><th>USN</th><th>Section</th><th>Student's Name</th></tr></thead>
            <tbody>
              ${PROJECT_INFO.team.map((m) => `
                <tr><td><code>${escHtml(m.usn)}</code></td><td>${escHtml(m.section)}</td><td><strong>${escHtml(m.name)}</strong></td></tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  return `
    <section class="hero">
      <div>
        <span class="hero-kicker">${escHtml(PROJECT_INFO.course)} • Batch ${PROJECT_INFO.batch}</span>
        <h2>${escHtml(PROJECT_INFO.subtitle)}</h2>
        <p>
          One integrated patient-centred platform combining <strong>Hold-enabled live queue management</strong>, <strong>ECDSA P-256 offline-verifiable QR codes</strong>, <strong>hospital-wise medicine &amp; treatment price comparison</strong>, <strong>Ayushman Bharat &amp; Jan Aushadhi subsidies</strong>, and <strong>sandbox billing</strong>.
        </p>
        <div class="hero-actions">
          <button class="btn btn-white" data-jump="patient">Book Appointment &amp; Get Signed QR</button>
          <button class="btn btn-ghost-white" data-jump="prices">Compare Hospital Prices</button>
          <button class="btn btn-ghost-white" data-jump="staff">Launch Staff Queue (Hold Demo)</button>
          <button class="btn btn-ghost-white" data-jump="verifier">Test Offline QR Verifier</button>
        </div>
      </div>
      <div class="hero-meta-box">
        <h3>${escHtml(PROJECT_INFO.institution)}</h3>
        <div style="opacity:0.9; margin-bottom:8px;">${escHtml(PROJECT_INFO.department)} • ${escHtml(PROJECT_INFO.semester)}</div>
        <ul>
          ${PROJECT_INFO.team.map((m) => `<li><strong>${escHtml(m.name)}</strong> (${escHtml(m.usn)})</li>`).join('')}
        </ul>
        <div style="margin-top:8px; opacity:0.95;"><strong>Guide:</strong> ${escHtml(PROJECT_INFO.guide)}</div>
      </div>
    </section>

    <div class="grid-4" style="margin-bottom:20px;">
      <div class="stat-tile">
        <div class="stat-label">Camp Hospitals</div>
        <div class="stat-value">${HOSPITALS.length}</div>
        <div class="stat-sub">Urban, Govt, Private &amp; Rural PHC</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">Live Queue (H1)</div>
        <div class="stat-value">${waitingCount + pausedCount}</div>
        <div class="stat-sub">${pausedCount} Paused (Hold) • ${waitingCount} Waiting</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">QR Crypto Security</div>
        <div class="stat-value">ECDSA P-256</div>
        <div class="stat-sub">Offline public-key verification</div>
      </div>
      <div class="stat-tile">
        <div class="stat-label">Literature Survey</div>
        <div class="stat-value">12 Studies</div>
        <div class="stat-sub">2025–2026 papers synthesized</div>
      </div>
    </div>

    ${subNav}
    ${subBody}
  `;
}

// ---------------- VIEW 2: PATIENT PORTAL ----------------
function renderPatientPortal() {
  const s = getState();
  const selHosp = hospitalById(document.getElementById('book-hospital')?.value || 'H1');
  const myAppointments = s.appointments.slice().reverse();
  const activeApt =
    s.appointments.find((a) => a.id === selectedAppointmentId) ||
    myAppointments[0];

  const qrSvg = activeApt && activeApt.qrText ? renderQrSvg(activeApt.qrText, 190) : '';

  return `
    <div class="section-header">
      <div>
        <h2>Patient Web Portal (Responsive PWA)</h2>
        <p>Book an appointment, receive an ECDSA P-256 signed QR code, track live Hold-aware queue position, and pay during or after consultation.</p>
      </div>
      <button id="reset-demo-btn" class="btn btn-sm">Reset Demo Data</button>
    </div>

    <div class="grid-2" style="margin-bottom:20px;">
      <div class="card">
        <h3 class="card-title">Book Health Camp / OPD Appointment</h3>
        <form id="booking-form">
          <div class="field">
            <label for="book-hospital">Select Hospital / Health Camp</label>
            <select id="book-hospital" class="input">
              ${HOSPITALS.map((h) => `<option value="${h.id}" ${h.id === selHosp.id ? 'selected' : ''}>${escHtml(h.name)} (${escHtml(h.type)})</option>`).join('')}
            </select>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="book-doctor">Doctor &amp; Department</label>
              <select id="book-doctor" class="input">
                ${selHosp.doctors.map((d) => `<option value="${d.id}">${escHtml(d.name)} — ${escHtml(d.dept)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="book-slot">Time Slot</label>
              <select id="book-slot" class="input">
                ${selHosp.doctors[0].slots.map((sl) => `<option value="${escHtml(sl)}">${escHtml(sl)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="book-name">Patient Name</label>
              <input id="book-name" class="input" required value="${escHtml(s.session.name)}" />
            </div>
            <div class="field">
              <label for="book-phone">Mobile Number</label>
              <input id="book-phone" class="input" required value="9980123456" />
            </div>
          </div>
          <div class="field">
            <label for="book-email">Gmail Address</label>
            <input id="book-email" class="input" type="email" required value="${escHtml(s.session.email)}" />
          </div>
          <button type="submit" class="btn btn-primary" ${s.isOffline ? 'disabled' : ''}>
            ${s.isOffline ? 'Booking Unavailable Offline (Go Online)' : 'Book & Generate Signed QR'}
          </button>
        </form>
      </div>

      <div class="card">
        <h3 class="card-title">
          <span>Signed Appointment QR &amp; Visit Billing</span>
          ${activeApt ? statusBadge(activeApt.status) : ''}
        </h3>
        ${activeApt ? `
          <div class="qr-box">
            <div style="text-align:center;">
              <strong style="font-size:1.1rem;">Token ${escHtml(activeApt.token)}</strong> • ${escHtml(activeApt.id)}<br/>
              <span style="font-size:0.84rem; color:var(--text-muted);">
                ${escHtml(hospitalById(activeApt.hospitalId).name)} • ${escHtml(doctorById(activeApt.hospitalId, activeApt.doctorId).name)} (${escHtml(activeApt.slot)})
              </span>
            </div>
            <div class="qr-svg-wrap">${qrSvg}</div>
            <div style="display:flex; flex-wrap:wrap; gap:8px; justify-content:center;">
              <button class="btn btn-sm" id="copy-qr-btn" data-apt="${activeApt.id}">Copy Signed QR Payload</button>
              <button class="btn btn-sm" id="send-to-verifier-btn" data-apt="${activeApt.id}">Verify in Offline App →</button>
              <button class="btn btn-sm no-print" onclick="window.print()">Print Slip</button>
            </div>
            <div style="width:100%; border-top:1px solid var(--border); padding-top:10px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <div style="font-size:0.82rem; color:var(--text-muted);">Visit / Consultation Fee</div>
                <strong>₹${activeApt.feeAmount}</strong> —
                ${activeApt.paymentStatus === 'Paid'
                  ? `<span style="color:var(--emerald); font-weight:700;">Paid (${escHtml(activeApt.receiptId)})</span>`
                  : `<span style="color:var(--amber); font-weight:700;">Pending (Pay during or after visit)</span>`}
              </div>
              ${activeApt.paymentStatus !== 'Paid'
                ? `<button class="btn btn-primary btn-sm open-pay-btn" data-apt="${activeApt.id}">Pay Now (Sandbox)</button>`
                : `<span class="badge badge-completed">${escHtml(activeApt.paymentMode)}</span>`}
            </div>
          </div>
        ` : '<p>No appointments yet.</p>'}
      </div>
    </div>

    <div class="card">
      <h3 class="card-title">All Appointments &amp; Live Token Tracker</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Token / ID</th>
              <th>Patient</th>
              <th>Hospital &amp; Doctor</th>
              <th>Slot</th>
              <th>Queue Status</th>
              <th>Payment</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${myAppointments.map((a) => `
              <tr>
                <td><strong>${escHtml(a.token)}</strong><br/><span style="font-size:0.75rem; color:var(--text-soft);">${escHtml(a.id)}</span></td>
                <td>${escHtml(a.patientName)}<br/><span style="font-size:0.76rem; color:var(--text-muted);">${escHtml(a.patientEmail)}</span></td>
                <td>${escHtml(hospitalById(a.hospitalId).name)}<br/><span style="font-size:0.76rem; color:var(--text-muted);">${escHtml(doctorById(a.hospitalId, a.doctorId).name)}</span></td>
                <td>${escHtml(a.slot)}</td>
                <td>${statusBadge(a.status)}</td>
                <td>
                  ₹${a.feeAmount} •
                  ${a.paymentStatus === 'Paid'
                    ? `<span style="color:var(--emerald); font-weight:700;">Paid</span><br/><span style="font-size:0.74rem; color:var(--text-muted);">${escHtml(a.receiptId)}</span>`
                    : `<button class="btn btn-sm btn-primary open-pay-btn" data-apt="${a.id}">Pay ₹${a.feeAmount}</button>`}
                </td>
                <td>
                  <button class="btn btn-sm select-apt-btn" data-apt="${a.id}">View QR</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// ---------------- VIEW 3: PRICES & SUBSIDIES ----------------
function renderPricesAndSubsidies() {
  const s = getState();
  const filteredPrices = s.prices.filter((p) => {
    if (selectedPriceHospital !== 'ALL' && p.hospitalId !== selectedPriceHospital) return false;
    if (priceCategoryFilter !== 'ALL' && p.category !== priceCategoryFilter) return false;
    if (priceSearchQuery.trim()) {
      const q = priceSearchQuery.trim().toLowerCase();
      return (
        p.item.toLowerCase().includes(q) ||
        p.genericNote.toLowerCase().includes(q) ||
        p.subsidyTag.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Unique item names for comparison matrix
  const itemNames = Array.from(new Set(s.prices.map((p) => p.item)));
  const selectedHospObjs = HOSPITALS.filter((h) => compareHospitals.includes(h.id));

  return `
    <div class="section-header">
      <div>
        <h2>Medicine &amp; Treatment Prices, Subsidies &amp; Comparison</h2>
        <p>Hospital-entered versioned price lists, Jan Aushadhi generic options, Ayushman Bharat PM-JAY eligibility, and 2–4 hospital side-by-side comparison.</p>
      </div>
    </div>

    <!-- Side-by-Side Comparison Tool (2-4 Hospitals) -->
    <div class="card" style="margin-bottom:20px;">
      <div class="card-title">
        <span>Side-by-Side Hospital Price Comparison (Select 2–4 Hospitals)</span>
        <span style="font-size:0.78rem; color:var(--emerald); font-weight:700;">Lowest price highlighted in green</span>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
        ${HOSPITALS.map((h) => `
          <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.84rem; font-weight:600; cursor:pointer;">
            <input type="checkbox" class="cmp-hosp-chk" value="${h.id}" ${compareHospitals.includes(h.id) ? 'checked' : ''} />
            ${escHtml(h.name)}
          </label>
        `).join('')}
      </div>

      ${selectedHospObjs.length < 2 ? `<div class="alert alert-warn">Select at least 2 hospitals above to compare prices side by side.</div>` : `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Medicine / Treatment</th>
                <th>Category</th>
                ${selectedHospObjs.map((h) => `<th>${escHtml(h.name)}<br/><span style="font-weight:500; text-transform:none;">${escHtml(h.type)}</span></th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${itemNames.map((itemName) => {
                const rowEntries = selectedHospObjs.map((h) =>
                  s.prices.find((p) => p.hospitalId === h.id && p.item === itemName)
                );
                const validPrices = rowEntries.filter(Boolean).map((e) => e.price);
                const minPrice = validPrices.length ? Math.min(...validPrices) : null;
                const cat = rowEntries.find(Boolean)?.category || '';
                return `
                  <tr>
                    <td><strong>${escHtml(itemName)}</strong></td>
                    <td>${escHtml(cat)}</td>
                    ${rowEntries.map((entry) => {
                      if (!entry) return '<td style="color:var(--text-soft);">N/A</td>';
                      const isMin = entry.price === minPrice;
                      return `
                        <td class="${isMin ? 'lowest-price' : ''}">
                          ₹${entry.price} ${isMin ? '★ Lowest' : ''}<br/>
                          <span style="font-size:0.75rem; font-weight:500; color:var(--text-muted);">${escHtml(entry.genericNote)}</span><br/>
                          <span style="font-size:0.73rem; color:var(--primary);">${escHtml(entry.subsidyTag)}</span>
                        </td>
                      `;
                    }).join('')}
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `}
    </div>

    <div class="grid-2" style="margin-bottom:20px;">
      <div class="card">
        <div class="card-title">
          <span>Hospital Price Directory</span>
          <span style="font-size:0.76rem; color:var(--text-muted);">${filteredPrices.length} items</span>
        </div>
        <div class="form-row">
          <select id="price-hosp-filter" class="input">
            <option value="ALL">All Hospitals</option>
            ${HOSPITALS.map((h) => `<option value="${h.id}" ${selectedPriceHospital === h.id ? 'selected' : ''}>${escHtml(h.name)}</option>`).join('')}
          </select>
          <select id="price-cat-filter" class="input">
            <option value="ALL">All Categories</option>
            <option value="Consultation" ${priceCategoryFilter === 'Consultation' ? 'selected' : ''}>Consultation</option>
            <option value="Lab Test" ${priceCategoryFilter === 'Lab Test' ? 'selected' : ''}>Lab Test</option>
            <option value="Medicine" ${priceCategoryFilter === 'Medicine' ? 'selected' : ''}>Medicine</option>
          </select>
        </div>
        <div class="field">
          <input id="price-search" class="input" placeholder="Search medicine, test, Jan Aushadhi, PM-JAY..." value="${escHtml(priceSearchQuery)}" />
        </div>
        <div class="table-wrap" style="max-height:380px; overflow-y:auto;">
          <table>
            <thead>
              <tr><th>Item &amp; Hospital</th><th>Price</th><th>Generic / Subsidy</th></tr>
            </thead>
            <tbody>
              ${filteredPrices.map((p) => `
                <tr>
                  <td>
                    <strong>${escHtml(p.item)}</strong> <span style="font-size:0.74rem; color:var(--text-soft);">(${escHtml(p.version)})</span><br/>
                    <span style="font-size:0.78rem; color:var(--text-muted);">${escHtml(hospitalById(p.hospitalId).name)} • ${escHtml(p.category)}</span>
                  </td>
                  <td><strong>₹${p.price}</strong></td>
                  <td>
                    <span style="font-size:0.8rem;">${escHtml(p.genericNote)}</span><br/>
                    <span style="font-size:0.75rem; color:var(--primary); font-weight:600;">${escHtml(p.subsidyTag)}</span>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Government Subsidies &amp; Eligibility Rules</h3>
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${s.subsidies.map((sub) => `
            <div style="border:1px solid var(--border); border-radius:8px; padding:12px; background:var(--surface-alt);">
              <div style="display:flex; justify-content:space-between; gap:8px; align-items:flex-start;">
                <strong style="color:var(--primary); font-size:0.9rem;">${escHtml(sub.scheme)}</strong>
                <span class="badge badge-waiting">${escHtml(hospitalById(sub.hospitalId).id)}</span>
              </div>
              <div style="font-size:0.78rem; color:var(--text-soft); margin-bottom:4px;">${escHtml(hospitalById(sub.hospitalId).name)}</div>
              <div style="font-size:0.82rem;"><strong>Covered:</strong> ${escHtml(sub.coveredItems)}</div>
              <div style="font-size:0.82rem;"><strong>Eligibility:</strong> ${escHtml(sub.eligibility)}</div>
              <div style="font-size:0.8rem; color:var(--text-muted);"><strong>Documents:</strong> ${escHtml(sub.documents)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

// ---------------- VIEW 4: STAFF / DOCTOR QUEUE & EXPORT ----------------
function renderStaffDashboard() {
  const s = getState();
  const isStaffRole = s.session.role !== 'Patient';
  const ordered = getOrderedQueue(selectedHospitalQueue);

  return `
    <div class="section-header">
      <div>
        <h2>Hospital Staff / Doctor Dashboard</h2>
        <p>Live queue engine with the <strong>Paused (Hold)</strong> state, admin price updates, and role-restricted CSV export with audit logging.</p>
      </div>
      <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
        <select id="staff-hosp-select" class="input" style="width:auto;">
          ${HOSPITALS.map((h) => `<option value="${h.id}" ${h.id === selectedHospitalQueue ? 'selected' : ''}>${escHtml(h.name)}</option>`).join('')}
        </select>
      </div>
    </div>

    ${!isStaffRole ? `
      <div class="alert alert-warn" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <span>You are currently signed in as <strong>Patient</strong>. Switch to Reception/Staff, Doctor, or Hospital Admin to operate queue controls and CSV export.</span>
        <div style="display:flex; gap:6px;">
          <button class="btn btn-sm btn-primary quick-role" data-role="Reception/Staff">Switch to Reception/Staff</button>
          <button class="btn btn-sm quick-role" data-role="Doctor">Switch to Doctor</button>
          <button class="btn btn-sm quick-role" data-role="Hospital Admin">Switch to Admin</button>
        </div>
      </div>
    ` : ''}

    <div class="card" style="margin-bottom:20px;">
      <div class="card-title">
        <span>Live Priority Queue (Paused Tokens First → Waiting by Arrival)</span>
        <div style="display:flex; align-items:center; gap:8px; font-size:0.82rem; font-weight:500;">
          <label for="pause-limit-input">Max Pause Limit (min):</label>
          <input id="pause-limit-input" type="number" min="1" max="60" class="input" style="width:74px; padding:4px 8px;" value="${s.pauseLimitMinutes}" ${!isStaffRole ? 'disabled' : ''} />
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Priority Order</th>
              <th>Token / Patient</th>
              <th>Slot</th>
              <th>Status</th>
              <th>Pause Info</th>
              <th>Payment</th>
              <th>Queue Controls</th>
            </tr>
          </thead>
          <tbody>
            ${ordered.map((a, idx) => {
              const pausedMins = a.pausedAt ? Math.floor((Date.now() - a.pausedAt) / 60000) : 0;
              const overLimit = a.status === 'Paused' && pausedMins >= s.pauseLimitMinutes;
              return `
                <tr>
                  <td><strong>#${idx + 1}</strong></td>
                  <td>
                    <strong>${escHtml(a.token)}</strong> — ${escHtml(a.patientName)}<br/>
                    <span style="font-size:0.75rem; color:var(--text-muted);">${escHtml(a.id)} • ${escHtml(doctorById(a.hospitalId, a.doctorId).name)}</span>
                  </td>
                  <td>${escHtml(a.slot)}</td>
                  <td>${statusBadge(a.status)}</td>
                  <td>
                    ${a.status === 'Paused'
                      ? `<span style="color:${overLimit ? 'var(--red)' : 'var(--amber)'}; font-weight:700;">On Hold (${pausedMins}m / ${s.pauseLimitMinutes}m)</span>`
                      : `<span style="color:var(--text-soft);">Pauses: ${a.pauseCount || 0}</span>`}
                  </td>
                  <td>${a.paymentStatus === 'Paid' ? `<span style="color:var(--emerald); font-weight:700;">Paid</span>` : `₹${a.feeAmount} Pending`}</td>
                  <td>
                    <div style="display:flex; flex-wrap:wrap; gap:5px;">
                      ${a.status === 'Not Arrived' ? `<button class="btn btn-sm q-act" data-id="${a.id}" data-act="check_in" ${!isStaffRole ? 'disabled' : ''}>Check In</button>` : ''}
                      ${a.status === 'Waiting' ? `<button class="btn btn-sm btn-primary q-act" data-id="${a.id}" data-act="call" ${!isStaffRole ? 'disabled' : ''}>Call</button>` : ''}
                      ${a.status === 'Called' ? `<button class="btn btn-sm btn-primary q-act" data-id="${a.id}" data-act="start" ${!isStaffRole ? 'disabled' : ''}>Start</button>` : ''}
                      ${(a.status === 'Waiting' || a.status === 'Called' || a.status === 'In Progress')
                        ? `<button class="btn btn-sm btn-amber q-act" data-id="${a.id}" data-act="pause" ${!isStaffRole ? 'disabled' : ''}>Pause (Hold)</button>`
                        : ''}
                      ${a.status === 'Paused' ? `<button class="btn btn-sm btn-primary q-act" data-id="${a.id}" data-act="resume" ${!isStaffRole ? 'disabled' : ''}>Resume Next</button>` : ''}
                      ${(a.status === 'Called' || a.status === 'In Progress' || a.status === 'Paused')
                        ? `<button class="btn btn-sm q-act" data-id="${a.id}" data-act="complete" ${!isStaffRole ? 'disabled' : ''}>Complete</button>`
                        : ''}
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3 class="card-title">CSV / Spreadsheet Export &amp; Audit Log</h3>
        <p style="font-size:0.84rem; color:var(--text-muted); margin-top:0;">
          Role-restricted export of queue and patient details. Sensitive columns (Gmail &amp; phone) can be masked per DPDP Act 2023 data-minimisation principles.
        </p>
        <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin-bottom:14px;">
          <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.84rem; font-weight:600;">
            <input type="checkbox" id="mask-csv-chk" checked />
            Mask sensitive email &amp; phone columns
          </label>
          <button id="export-csv-btn" class="btn btn-primary" ${!isStaffRole ? 'disabled' : ''}>Export Queue CSV</button>
        </div>

        <div style="font-size:0.8rem; font-weight:700; color:var(--text-muted); margin-bottom:6px;">Audit Log (Latest Events)</div>
        <div class="table-wrap" style="max-height:220px; overflow-y:auto;">
          <table>
            <thead><tr><th>Time</th><th>Actor</th><th>Action</th></tr></thead>
            <tbody>
              ${s.auditLogs.slice(0, 12).map((log) => `
                <tr>
                  <td style="white-space:nowrap; font-size:0.76rem;">${new Date(log.ts).toLocaleTimeString()}</td>
                  <td style="font-size:0.78rem;"><strong>${escHtml(log.actor)}</strong><br/>${escHtml(log.role)}</td>
                  <td style="font-size:0.8rem;">${escHtml(log.action)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Hospital Admin: Add / Update Price Item</h3>
        <form id="admin-price-form">
          <div class="form-row">
            <div class="field">
              <label for="adm-hosp">Hospital</label>
              <select id="adm-hosp" class="input">
                ${HOSPITALS.map((h) => `<option value="${h.id}">${escHtml(h.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="adm-cat">Category</label>
              <select id="adm-cat" class="input">
                <option value="Medicine">Medicine</option>
                <option value="Lab Test">Lab Test</option>
                <option value="Consultation">Consultation</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="adm-item">Medicine / Test Name</label>
              <input id="adm-item" class="input" required placeholder="e.g., Azithromycin 500mg (5 Tabs)" />
            </div>
            <div class="field">
              <label for="adm-price">Price (₹ INR)</label>
              <input id="adm-price" class="input" type="number" min="0" required placeholder="35" />
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="adm-generic">Generic / Supply Note</label>
              <input id="adm-generic" class="input" placeholder="Jan Aushadhi Generic" />
            </div>
            <div class="field">
              <label for="adm-subsidy">Subsidy Tag</label>
              <input id="adm-subsidy" class="input" placeholder="Free under Essential List" />
            </div>
          </div>
          <button type="submit" class="btn btn-primary" ${s.session.role !== 'Hospital Admin' ? 'disabled' : ''}>
            ${s.session.role === 'Hospital Admin' ? 'Publish to Price List' : 'Switch to Hospital Admin to Publish'}
          </button>
        </form>
      </div>
    </div>
  `;
}

// ---------------- VIEW 5: OFFLINE QR VERIFIER ----------------
function renderOfflineVerifier() {
  const s = getState();
  const cachedIds = Object.keys(s.cachedPublicKeys);
  const sampleValid = s.appointments[s.appointments.length - 1]?.qrText || '';

  let verdictHtml = '';
  if (lastVerifierResult) {
    const cls =
      lastVerifierResult.status === 'Valid'
        ? 'alert-ok'
        : lastVerifierResult.status === 'Expired'
          ? 'alert-warn'
          : 'alert-err';
    const p = lastVerifierResult.payload;
    verdictHtml = `
      <div class="alert ${cls}">
        <div style="font-size:1.05rem; font-weight:800; margin-bottom:4px;">
          Verdict: ${escHtml(lastVerifierResult.status.toUpperCase())}
        </div>
        <div>${escHtml(lastVerifierResult.reason)}</div>
        ${p ? `
          <div style="margin-top:8px; font-size:0.82rem;">
            <strong>Appointment:</strong> ${escHtml(p.a)} • <strong>Token:</strong> ${escHtml(p.t)} •
            <strong>Hospital:</strong> ${escHtml(hospitalById(p.h).name)} • <strong>Slot:</strong> ${escHtml(p.s)}
          </div>
        ` : ''}
      </div>
    `;
  }

  return `
    <div class="section-header">
      <div>
        <h2>Offline Appointment QR Verifier (Counter App Simulator)</h2>
        <p>Demonstrates Section 5.4: verifies ECDSA P-256 signed QR codes locally using cached hospital public keys even when the server or network is down.</p>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button id="sync-keys-btn" class="btn btn-sm" ${s.isOffline ? 'disabled' : ''}>Sync Public Keys (${cachedIds.length}/${HOSPITALS.length})</button>
        <button id="sync-scans-btn" class="btn btn-sm btn-primary" ${s.isOffline || s.pendingSyncScans.length === 0 ? 'disabled' : ''}>
          Sync Offline Scans (${s.pendingSyncScans.length})
        </button>
      </div>
    </div>

    ${s.isOffline ? `
      <div class="alert alert-warn">
        <strong>NETWORK OFFLINE MODE ACTIVE:</strong> Server calls are blocked. The verifier app is verifying QR payloads 100% locally against cached ECDSA P-256 public keys and storing scanned IDs on-device to prevent replay.
      </div>
    ` : ''}

    <div class="grid-2" style="margin-bottom:20px;">
      <div class="card">
        <h3 class="card-title">Scan / Paste Signed QR Payload</h3>
        <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px;">
          <button id="load-valid-qr" class="btn btn-sm">Load Latest Appointment QR</button>
          <button id="load-tampered-qr" class="btn btn-sm btn-danger">Simulate Tampered QR</button>
          <button id="load-expired-qr" class="btn btn-sm btn-amber">Simulate Expired Signed QR</button>
        </div>
        <div class="field">
          <label for="verifier-qr-input">QR JSON Payload + ECDSA P-256 Signature</label>
          <textarea id="verifier-qr-input" class="input" rows="5" style="font-family:var(--mono); font-size:0.78rem;" placeholder="Paste signed QR JSON here...">${escHtml(verifierInputText || sampleValid)}</textarea>
        </div>
        <button id="verify-qr-btn" class="btn btn-primary">Verify Locally (ECDSA P-256)</button>
        <div style="margin-top:14px;">${verdictHtml}</div>
      </div>

      <div class="card">
        <h3 class="card-title">On-Device Replay Store &amp; Cached Public Keys</h3>
        <p style="font-size:0.82rem; color:var(--text-muted); margin-top:0;">
          <strong>Cached Hospital Public Keys:</strong> ${cachedIds.length ? cachedIds.join(', ') : 'None'} (P-256 JWK cached locally)
        </p>
        <div class="table-wrap" style="max-height:260px; overflow-y:auto;">
          <table>
            <thead><tr><th>Appointment</th><th>Token</th><th>Scanned At</th><th>Server Sync</th></tr></thead>
            <tbody>
              ${s.offlineScans.length === 0
                ? '<tr><td colspan="4" style="color:var(--text-soft);">No QR scans recorded on this verifier device yet.</td></tr>'
                : s.offlineScans.map((sc) => `
                  <tr>
                    <td><strong>${escHtml(sc.appointmentId)}</strong></td>
                    <td>${escHtml(sc.token)}</td>
                    <td style="font-size:0.78rem;">${new Date(sc.scannedAt).toLocaleTimeString()}</td>
                    <td>${sc.synced ? '<span class="badge badge-completed">Synced</span>' : '<span class="badge badge-paused">Pending Sync</span>'}</td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// ---------------- RENDER & EVENT WIRING ----------------
function render() {
  updateTopbar();
  const root = document.getElementById('app-root');
  if (activeTab === 'overview') root.innerHTML = renderOverview();
  else if (activeTab === 'patient') root.innerHTML = renderPatientPortal();
  else if (activeTab === 'prices') root.innerHTML = renderPricesAndSubsidies();
  else if (activeTab === 'staff') root.innerHTML = renderStaffDashboard();
  else if (activeTab === 'verifier') root.innerHTML = renderOfflineVerifier();

  bindDynamicHandlers();
}

function bindDynamicHandlers() {
  // Overview subtabs & jump buttons
  document.querySelectorAll('[data-ov]').forEach((btn) => {
    btn.onclick = () => {
      overviewSubtab = btn.dataset.ov;
      render();
    };
  });
  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.onclick = () => {
      activeTab = btn.dataset.jump;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });

  const litSearch = document.getElementById('lit-search');
  if (litSearch) {
    litSearch.oninput = (e) => {
      litFilter = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const inp = document.getElementById('lit-search');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(pos, pos);
      }
    };
  }

  // Patient portal handlers
  const bookHosp = document.getElementById('book-hospital');
  if (bookHosp) {
    bookHosp.onchange = () => {
      const h = hospitalById(bookHosp.value);
      const docSel = document.getElementById('book-doctor');
      const slotSel = document.getElementById('book-slot');
      docSel.innerHTML = h.doctors.map((d) => `<option value="${d.id}">${escHtml(d.name)} — ${escHtml(d.dept)}</option>`).join('');
      slotSel.innerHTML = h.doctors[0].slots.map((sl) => `<option value="${escHtml(sl)}">${escHtml(sl)}</option>`).join('');
    };
  }
  const bookDoc = document.getElementById('book-doctor');
  if (bookDoc) {
    bookDoc.onchange = () => {
      const h = hospitalById(document.getElementById('book-hospital').value);
      const d = doctorById(h.id, bookDoc.value);
      document.getElementById('book-slot').innerHTML = d.slots.map((sl) => `<option value="${escHtml(sl)}">${escHtml(sl)}</option>`).join('');
    };
  }

  const bookingForm = document.getElementById('booking-form');
  if (bookingForm) {
    bookingForm.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const apt = await bookAppointment({
          hospitalId: document.getElementById('book-hospital').value,
          doctorId: document.getElementById('book-doctor').value,
          slot: document.getElementById('book-slot').value,
          patientName: document.getElementById('book-name').value,
          phone: document.getElementById('book-phone').value,
          patientEmail: document.getElementById('book-email').value
        });
        selectedAppointmentId = apt.id;
        showToast(`Booked ${apt.id} (Token ${apt.token}) with ECDSA P-256 signed QR!`);
        render();
      } catch (err) {
        showToast(err.message);
      }
    };
  }

  document.querySelectorAll('.select-apt-btn').forEach((btn) => {
    btn.onclick = () => {
      selectedAppointmentId = btn.dataset.apt;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });

  const copyQrBtn = document.getElementById('copy-qr-btn');
  if (copyQrBtn) {
    copyQrBtn.onclick = async () => {
      const apt = getState().appointments.find((a) => a.id === copyQrBtn.dataset.apt);
      if (apt?.qrText) {
        await navigator.clipboard?.writeText(apt.qrText).catch(() => {});
        showToast('Signed QR payload copied to clipboard.');
      }
    };
  }

  const sendVerBtn = document.getElementById('send-to-verifier-btn');
  if (sendVerBtn) {
    sendVerBtn.onclick = () => {
      const apt = getState().appointments.find((a) => a.id === sendVerBtn.dataset.apt);
      if (apt?.qrText) {
        verifierInputText = apt.qrText;
        lastVerifierResult = null;
        activeTab = 'verifier';
        render();
      }
    };
  }

  document.querySelectorAll('.open-pay-btn').forEach((btn) => {
    btn.onclick = () => openPaymentModal(btn.dataset.apt);
  });

  const resetBtn = document.getElementById('reset-demo-btn');
  if (resetBtn) {
    resetBtn.onclick = async () => {
      await resetDemoData();
      selectedAppointmentId = null;
      lastVerifierResult = null;
      showToast('Demo state reset to initial seed.');
      render();
    };
  }

  // Prices & subsidies handlers
  document.querySelectorAll('.cmp-hosp-chk').forEach((chk) => {
    chk.onchange = () => {
      const val = chk.value;
      if (chk.checked) {
        if (compareHospitals.length >= 4) {
          chk.checked = false;
          showToast('You can compare up to 4 hospitals side by side.');
          return;
        }
        compareHospitals = [...compareHospitals, val];
      } else {
        compareHospitals = compareHospitals.filter((id) => id !== val);
      }
      render();
    };
  });

  const phf = document.getElementById('price-hosp-filter');
  if (phf) phf.onchange = () => { selectedPriceHospital = phf.value; render(); };
  const pcf = document.getElementById('price-cat-filter');
  if (pcf) pcf.onchange = () => { priceCategoryFilter = pcf.value; render(); };
  const ps = document.getElementById('price-search');
  if (ps) {
    ps.oninput = (e) => {
      priceSearchQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const inp = document.getElementById('price-search');
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    };
  }

  // Staff queue handlers
  const shs = document.getElementById('staff-hosp-select');
  if (shs) shs.onchange = () => { selectedHospitalQueue = shs.value; render(); };

  const plim = document.getElementById('pause-limit-input');
  if (plim) {
    plim.onchange = () => {
      setPauseLimitMinutes(plim.value);
      showToast(`Pause limit set to ${plim.value} minutes.`);
    };
  }

  document.querySelectorAll('.q-act').forEach((btn) => {
    btn.onclick = () => {
      const res = transitionToken(btn.dataset.id, btn.dataset.act);
      if (btn.dataset.act === 'pause') {
        showToast(
          res?.calledNext
            ? `Token placed on Hold at front of queue; ${res.calledNext.token} called next.`
            : res?.doctorBusy
              ? 'Token placed on Hold at front of queue (doctor currently busy).'
              : 'Token placed on Hold at front of queue (no waiting tokens left to call).'
        );
      } else if (btn.dataset.act === 'complete' && res?.calledNext) {
        showToast(`Completed! Next token ${res.calledNext.token} called.`);
      }
      render();
    };
  });

  document.querySelectorAll('.quick-role').forEach((btn) => {
    btn.onclick = () => {
      quickSwitchRole(btn.dataset.role);
      document.getElementById('auth-modal').classList.add('hidden');
      showToast(`Active role switched to ${btn.dataset.role}`);
      render();
    };
  });

  const expBtn = document.getElementById('export-csv-btn');
  if (expBtn) {
    expBtn.onclick = () => {
      const mask = document.getElementById('mask-csv-chk').checked;
      const csv = generateQueueCsv(selectedHospitalQueue, mask);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mediqueue-${selectedHospitalQueue.toLowerCase()}-queue.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Queue CSV exported and logged to Audit Log.');
      render();
    };
  }

  const admForm = document.getElementById('admin-price-form');
  if (admForm) {
    admForm.onsubmit = (e) => {
      e.preventDefault();
      addPriceRecord({
        hospitalId: document.getElementById('adm-hosp').value,
        category: document.getElementById('adm-cat').value,
        item: document.getElementById('adm-item').value,
        price: document.getElementById('adm-price').value,
        genericNote: document.getElementById('adm-generic').value,
        subsidyTag: document.getElementById('adm-subsidy').value
      });
      showToast('Price item published to hospital price list.');
      render();
    };
  }

  // Offline QR Verifier handlers
  const vInput = document.getElementById('verifier-qr-input');
  if (vInput) {
    vInput.oninput = () => { verifierInputText = vInput.value; };
  }
  const loadValid = document.getElementById('load-valid-qr');
  if (loadValid) {
    loadValid.onclick = () => {
      const s = getState();
      verifierInputText = s.appointments[s.appointments.length - 1]?.qrText || '';
      lastVerifierResult = null;
      render();
    };
  }
  const loadTampered = document.getElementById('load-tampered-qr');
  if (loadTampered) {
    loadTampered.onclick = () => {
      const s = getState();
      const base = s.appointments[s.appointments.length - 1]?.qrText;
      if (base) {
        const obj = JSON.parse(base);
        obj.p.t = 'A-99-FORGED';
        verifierInputText = JSON.stringify(obj);
        lastVerifierResult = null;
        render();
      }
    };
  }
  const loadExpired = document.getElementById('load-expired-qr');
  if (loadExpired) {
    loadExpired.onclick = async () => {
      const oldPayload = {
        a: 'APT-EXPIRED',
        h: 'H1',
        d: 'D1',
        s: '09:00 AM',
        t: 'A-00',
        i: Math.floor(Date.now() / 1000) - 90000,
        e: Math.floor(Date.now() / 1000) - 3600
      };
      verifierInputText = await signAppointmentPayload('H1', oldPayload);
      lastVerifierResult = null;
      render();
    };
  }
  const verifyBtn = document.getElementById('verify-qr-btn');
  if (verifyBtn) {
    verifyBtn.onclick = async () => {
      const txt = document.getElementById('verifier-qr-input').value;
      verifierInputText = txt;
      lastVerifierResult = await verifyQrWithOfflineApp(txt);
      render();
    };
  }
  const syncKeysBtn = document.getElementById('sync-keys-btn');
  if (syncKeysBtn) {
    syncKeysBtn.onclick = async () => {
      try {
        const n = await syncPublicKeysOnline();
        showToast(`Synced ${n} hospital ECDSA public key(s) to offline verifier.`);
        render();
      } catch (err) {
        showToast(err.message);
      }
    };
  }
  const syncScansBtn = document.getElementById('sync-scans-btn');
  if (syncScansBtn) {
    syncScansBtn.onclick = () => {
      try {
        const n = syncOfflineScansToServer();
        showToast(`Synced ${n} offline verification record(s) to server.`);
        render();
      } catch (err) {
        showToast(err.message);
      }
    };
  }
}

function openPaymentModal(aptId) {
  const apt = getState().appointments.find((a) => a.id === aptId);
  if (!apt) return;
  activePayAptId = aptId;
  const body = document.getElementById('pay-modal-body');
  body.innerHTML = `
    <p style="font-size:0.86rem; color:var(--text-muted); margin-top:0;">
      Paying for <strong>${escHtml(apt.id)}</strong> (Token <strong>${escHtml(apt.token)}</strong> • ${escHtml(apt.patientName)})<br/>
      Hospital: ${escHtml(hospitalById(apt.hospitalId).name)}
    </p>
    <div class="alert alert-info">
      <strong>Amount Due: ₹${apt.feeAmount}</strong><br/>
      Card and UPI details are handled exclusively by the payment-gateway sandbox (webhook confirmed).
    </div>
    <div class="field">
      <label for="pay-mode-select">Select Sandbox Payment Mode</label>
      <select id="pay-mode-select" class="input">
        <option value="UPI">UPI (Sandbox Test Mode)</option>
        <option value="Card">Debit / Credit Card (Sandbox)</option>
      </select>
    </div>
    <button id="confirm-pay-btn" class="btn btn-primary" style="width:100%;">Authorize Test Payment (₹${apt.feeAmount})</button>
  `;
  document.getElementById('pay-modal').classList.remove('hidden');

  document.getElementById('confirm-pay-btn').onclick = () => {
    const mode = document.getElementById('pay-mode-select').value;
    const updated = processSandboxPayment(activePayAptId, mode);
    document.getElementById('pay-modal').classList.add('hidden');
    showToast(`Webhook confirmed! Receipt ${updated.receiptId} attached to ${updated.id}.`);
    render();
  };
}

// ---------------- GLOBAL SHELL HANDLERS ----------------
document.querySelectorAll('#main-nav .nav-tab').forEach((btn) => {
  btn.onclick = () => {
    activeTab = btn.dataset.tab;
    render();
  };
});

document.getElementById('network-toggle').onclick = () => {
  const offline = toggleOfflineMode();
  showToast(offline ? 'Simulated hospital server/network failure (Offline mode).' : 'Network restored (Online mode).');
  render();
};

const authModal = document.getElementById('auth-modal');
document.getElementById('auth-open-btn').onclick = () => authModal.classList.remove('hidden');
document.getElementById('auth-close-btn').onclick = () => authModal.classList.add('hidden');
document.getElementById('pay-close-btn').onclick = () => document.getElementById('pay-modal').classList.add('hidden');

document.getElementById('send-otp-btn').onclick = async () => {
  const email = document.getElementById('otp-email').value;
  const role = document.getElementById('otp-role').value;
  try {
    const code = await requestGmailOtp(email, role);
    const inbox = document.getElementById('otp-inbox-box');
    inbox.innerHTML = `<strong>Simulated Gmail Inbox (${escHtml(email)}):</strong> Your MediQueue 6-digit OTP is <code>${code}</code> (expires in 5 min).`;
    inbox.classList.remove('hidden');
    document.getElementById('otp-verify-section').classList.remove('hidden');
  } catch (err) {
    showToast(err.message);
  }
};

document.getElementById('verify-otp-btn').onclick = async () => {
  const code = document.getElementById('otp-code-input').value;
  try {
    const sess = await verifyGmailOtp(code);
    authModal.classList.add('hidden');
    document.getElementById('otp-inbox-box').classList.add('hidden');
    document.getElementById('otp-verify-section').classList.add('hidden');
    document.getElementById('otp-code-input').value = '';
    showToast(`Signed in as ${sess.role} (${maskEmail(sess.email)}).`);
    render();
  } catch (err) {
    showToast(err.message);
  }
};

// Boot PWA service worker & initial render
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

subscribe(() => {
  // Keep topbar synced
  updateTopbar();
});

(async () => {
  await initCryptoAndSeedQrs();
  render();
})();
