import { HOSPITALS, INITIAL_PRICES, INITIAL_SUBSIDIES } from './data.js';
import {
  ensureHospitalKeyPair,
  getHospitalPublicKey,
  sha256Hex,
  signAppointmentPayload,
  verifySignedQrLocally
} from './crypto.js';

const STORE_KEY = 'mediqueue_state_v1';

export const TOKEN_STATES = ['Not Arrived', 'Waiting', 'Paused', 'Called', 'In Progress', 'Completed'];

const listeners = new Set();

function nowIso() {
  return new Date().toISOString();
}

function createSeedAppointments() {
  const now = Date.now();
  return [
    {
      id: 'APT-1001',
      hospitalId: 'H1',
      doctorId: 'D1',
      patientName: 'Ramesh Gowda',
      patientEmail: 'ramesh.gowda@gmail.com',
      phone: '9845011223',
      slot: '09:30 AM',
      token: 'A-01',
      status: 'Completed',
      arrivalTs: now - 55 * 60000,
      pausedAt: null,
      pauseCount: 0,
      feeAmount: 50,
      paymentStatus: 'Paid',
      paymentMode: 'UPI (Sandbox)',
      receiptId: 'RCPT-88412',
      qrText: ''
    },
    {
      id: 'APT-1002',
      hospitalId: 'H1',
      doctorId: 'D1',
      patientName: 'Lakshmi Devi',
      patientEmail: 'lakshmi.devi@gmail.com',
      phone: '9900144556',
      slot: '10:00 AM',
      token: 'A-02',
      status: 'In Progress',
      arrivalTs: now - 35 * 60000,
      pausedAt: null,
      pauseCount: 0,
      feeAmount: 230,
      paymentStatus: 'Pending',
      paymentMode: null,
      receiptId: null,
      qrText: ''
    },
    {
      id: 'APT-1003',
      hospitalId: 'H1',
      doctorId: 'D1',
      patientName: 'Siddharth Rao',
      patientEmail: 'siddharth.rao@gmail.com',
      phone: '9741233445',
      slot: '10:30 AM',
      token: 'A-03',
      status: 'Paused',
      arrivalTs: now - 30 * 60000,
      pausedAt: now - 4 * 60000,
      pauseCount: 1,
      feeAmount: 50,
      paymentStatus: 'Paid',
      paymentMode: 'Card (Sandbox)',
      receiptId: 'RCPT-88439',
      qrText: ''
    },
    {
      id: 'APT-1004',
      hospitalId: 'H1',
      doctorId: 'D1',
      patientName: 'Ananya Sharma',
      patientEmail: 'ananya.sharma@gmail.com',
      phone: '9611899002',
      slot: '10:30 AM',
      token: 'A-04',
      status: 'Called',
      arrivalTs: now - 22 * 60000,
      pausedAt: null,
      pauseCount: 0,
      feeAmount: 50,
      paymentStatus: 'Pending',
      paymentMode: null,
      receiptId: null,
      qrText: ''
    },
    {
      id: 'APT-1005',
      hospitalId: 'H1',
      doctorId: 'D1',
      patientName: 'Mohammed Irfan',
      patientEmail: 'm.irfan@gmail.com',
      phone: '9886722110',
      slot: '11:00 AM',
      token: 'A-05',
      status: 'Waiting',
      arrivalTs: now - 12 * 60000,
      pausedAt: null,
      pauseCount: 0,
      feeAmount: 180,
      paymentStatus: 'Pending',
      paymentMode: null,
      receiptId: null,
      qrText: ''
    },
    {
      id: 'APT-1006',
      hospitalId: 'H1',
      doctorId: 'D1',
      patientName: 'Bharath J',
      patientEmail: 'bharath.j@gmail.com',
      phone: '9980123456',
      slot: '11:00 AM',
      token: 'A-06',
      status: 'Not Arrived',
      arrivalTs: now - 5 * 60000,
      pausedAt: null,
      pauseCount: 0,
      feeAmount: 50,
      paymentStatus: 'Pending',
      paymentMode: null,
      receiptId: null,
      qrText: ''
    }
  ];
}

function defaultState() {
  return {
    isOffline: false,
    pauseLimitMinutes: 15,
    session: {
      email: 'bharath.j@gmail.com',
      name: 'Bharath J',
      role: 'Patient',
      signedInAt: nowIso()
    },
    otpChallenge: null,
    appointments: createSeedAppointments(),
    prices: INITIAL_PRICES,
    subsidies: INITIAL_SUBSIDIES,
    cachedPublicKeys: {},
    offlineScans: [],
    pendingSyncScans: [],
    auditLogs: [
      {
        id: 'AUD-1',
        ts: nowIso(),
        actor: 'System Seed',
        role: 'Hospital Admin',
        action: 'Published versioned price lists & Ayushman Bharat / Jan Aushadhi schemes for H1–H4'
      }
    ]
  };
}

let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return { ...defaultState(), ...parsed };
  } catch {
    return defaultState();
  }
}

function save() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() {
  return state;
}

export async function initCryptoAndSeedQrs() {
  for (const h of HOSPITALS) {
    await ensureHospitalKeyPair(h.id);
    if (!state.isOffline) {
      state.cachedPublicKeys[h.id] = await getHospitalPublicKey(h.id);
    }
  }
  let changed = false;
  for (const apt of state.appointments) {
    if (!apt.qrText) {
      const issued = Math.floor(apt.arrivalTs / 1000);
      const payload = {
        a: apt.id,
        h: apt.hospitalId,
        d: apt.doctorId,
        s: apt.slot,
        t: apt.token,
        i: issued,
        e: issued + 24 * 3600
      };
      apt.qrText = await signAppointmentPayload(apt.hospitalId, payload);
      changed = true;
    }
  }
  if (changed || Object.keys(state.cachedPublicKeys).length > 0) save();
}

export function toggleOfflineMode() {
  state.isOffline = !state.isOffline;
  save();
  return state.isOffline;
}

export async function syncPublicKeysOnline() {
  if (state.isOffline) {
    throw new Error('Cannot sync public keys while network is Offline.');
  }
  for (const h of HOSPITALS) {
    state.cachedPublicKeys[h.id] = await getHospitalPublicKey(h.id);
  }
  save();
  return Object.keys(state.cachedPublicKeys).length;
}

export async function requestGmailOtp(email, role) {
  const clean = email.trim().toLowerCase();
  if (!clean.endsWith('@gmail.com')) {
    throw new Error('Please enter a valid @gmail.com address (per Gmail OTP specification).');
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const hash = await sha256Hex(`${clean}:${code}`);
  state.otpChallenge = {
    email: clean,
    role,
    hash,
    expiresAt: Date.now() + 5 * 60 * 1000,
    attemptsLeft: 3,
    demoCode: code // Shown in simulated Gmail inbox notification for local testing
  };
  save();
  return code;
}

export async function verifyGmailOtp(codeInput) {
  const ch = state.otpChallenge;
  if (!ch) throw new Error('No active OTP request. Request a new OTP first.');
  if (Date.now() > ch.expiresAt) {
    state.otpChallenge = null;
    save();
    throw new Error('OTP expired (5-minute limit). Please request a new OTP.');
  }
  if (ch.attemptsLeft <= 0) {
    state.otpChallenge = null;
    save();
    throw new Error('Attempt limit exceeded. Please request a new OTP.');
  }
  const enteredHash = await sha256Hex(`${ch.email}:${codeInput.trim()}`);
  if (enteredHash !== ch.hash) {
    ch.attemptsLeft -= 1;
    save();
    throw new Error(`Incorrect OTP. ${ch.attemptsLeft} attempt(s) remaining.`);
  }
  const displayName = ch.email.split('@')[0].replace(/[._]/g, ' ');
  state.session = {
    email: ch.email,
    name: displayName.replace(/\b\w/g, (c) => c.toUpperCase()),
    role: ch.role,
    signedInAt: nowIso()
  };
  state.otpChallenge = null;
  save();
  return state.session;
}

export function quickSwitchRole(role) {
  const presets = {
    Patient: { email: 'bharath.j@gmail.com', name: 'Bharath J' },
    'Reception/Staff': { email: 'reception.rns@gmail.com', name: 'Kavya (Reception)' },
    Doctor: { email: 'dr.kavitha@gmail.com', name: 'Dr. Kavitha Rao' },
    'Hospital Admin': { email: 'admin.rns@gmail.com', name: 'Hospital Admin' }
  };
  const info = presets[role] || presets.Patient;
  state.session = { ...info, role, signedInAt: nowIso() };
  save();
}

export async function bookAppointment({ hospitalId, doctorId, patientName, patientEmail, phone, slot }) {
  const num = state.appointments.length + 1;
  const token = `A-${String(num).padStart(2, '0')}`;
  const id = `APT-${1000 + num}`;
  const issuedSec = Math.floor(Date.now() / 1000);
  const expirySec = issuedSec + 24 * 3600;
  const payload = {
    a: id,
    h: hospitalId,
    d: doctorId,
    s: slot,
    t: token,
    i: issuedSec,
    e: expirySec
  };
  const qrText = await signAppointmentPayload(hospitalId, payload);

  const consultItem = state.prices.find(
    (p) => p.hospitalId === hospitalId && p.category === 'Consultation'
  );
  const feeAmount = consultItem ? consultItem.price : 50;

  const apt = {
    id,
    hospitalId,
    doctorId,
    patientName: patientName.trim(),
    patientEmail: patientEmail.trim().toLowerCase(),
    phone: phone.trim(),
    slot,
    token,
    status: 'Waiting',
    arrivalTs: Date.now(),
    pausedAt: null,
    pauseCount: 0,
    feeAmount,
    paymentStatus: 'Pending',
    paymentMode: null,
    receiptId: null,
    qrText
  };
  state.appointments.push(apt);
  save();
  return apt;
}

// Section 5.5 Priority Queue Ordering:
// 1. In Progress / Called (active at doctor)
// 2. Paused (Hold) tokens FIRST at the very front of waiting queue
// 3. Waiting tokens ordered by arrival time
// 4. Not Arrived
// 5. Completed
export function getOrderedQueue(hospitalId = 'H1') {
  const list = state.appointments.filter((a) => a.hospitalId === hospitalId);
  const rank = {
    'In Progress': 1,
    Called: 2,
    Paused: 3,
    Waiting: 4,
    'Not Arrived': 5,
    Completed: 6
  };
  return [...list].sort((a, b) => {
    const rDiff = (rank[a.status] || 9) - (rank[b.status] || 9);
    if (rDiff !== 0) return rDiff;
    if (a.status === 'Paused' && b.status === 'Paused') {
      return (a.pausedAt || a.arrivalTs) - (b.pausedAt || b.arrivalTs);
    }
    return a.arrivalTs - b.arrivalTs;
  });
}

function callNextWaiting(hospitalId) {
  const ordered = getOrderedQueue(hospitalId);
  const active = ordered.find((a) => a.status === 'Called' || a.status === 'In Progress');
  if (active) return null;
  // Note: Paused tokens remain held until resumed, or next Waiting token is called immediately
  const nextWaiting = ordered.find((a) => a.status === 'Waiting');
  if (nextWaiting) {
    nextWaiting.status = 'Called';
    return nextWaiting;
  }
  return null;
}

export function transitionToken(aptId, action) {
  const apt = state.appointments.find((a) => a.id === aptId);
  if (!apt) return { calledNext: null, doctorBusy: false };
  let calledNext = null;
  let doctorBusy = false;

  if (action === 'check_in' && apt.status === 'Not Arrived') {
    apt.status = 'Waiting';
    apt.arrivalTs = Date.now();
  } else if (action === 'call' && (apt.status === 'Waiting' || apt.status === 'Paused')) {
    apt.status = 'Called';
    apt.pausedAt = null;
  } else if (action === 'start' && (apt.status === 'Called' || apt.status === 'Waiting' || apt.status === 'Paused')) {
    apt.status = 'In Progress';
    apt.pausedAt = null;
  } else if (action === 'pause' && (apt.status === 'Waiting' || apt.status === 'Called' || apt.status === 'In Progress')) {
    apt.status = 'Paused';
    apt.pausedAt = Date.now();
    apt.pauseCount = (apt.pauseCount || 0) + 1;
    doctorBusy = state.appointments.some(
      (a) => a.hospitalId === apt.hospitalId && (a.status === 'Called' || a.status === 'In Progress')
    );
    calledNext = callNextWaiting(apt.hospitalId);
  } else if (action === 'resume' && apt.status === 'Paused') {
    const active = state.appointments.find(
      (a) => a.hospitalId === apt.hospitalId && (a.status === 'Called' || a.status === 'In Progress')
    );
    apt.pausedAt = null;
    apt.status = active ? 'Waiting' : 'Called';
    if (active) {
      const minArrival = Math.min(
        ...state.appointments
          .filter((a) => a.hospitalId === apt.hospitalId && a.status === 'Waiting')
          .map((a) => a.arrivalTs),
        Date.now()
      );
      apt.arrivalTs = minArrival - 1000;
    }
  } else if (action === 'complete') {
    apt.status = 'Completed';
    apt.pausedAt = null;
    calledNext = callNextWaiting(apt.hospitalId);
  }
  save();
  return { calledNext, doctorBusy };
}

export function setPauseLimitMinutes(mins) {
  state.pauseLimitMinutes = Math.max(1, Math.min(60, Number(mins) || 15));
  save();
}

export function processSandboxPayment(aptId, mode) {
  const apt = state.appointments.find((a) => a.id === aptId);
  if (!apt) throw new Error('Appointment not found');
  apt.paymentStatus = 'Paid';
  apt.paymentMode = `${mode} (Test Webhook Confirmed)`;
  apt.receiptId = `RCPT-${Math.floor(10000 + Math.random() * 89999)}`;
  apt.paidAt = nowIso();
  state.auditLogs.unshift({
    id: `AUD-${Date.now()}`,
    ts: nowIso(),
    actor: state.session.name,
    role: state.session.role,
    action: `Payment webhook confirmed (${apt.receiptId}) for ${apt.id} — ₹${apt.feeAmount} via ${mode}`
  });
  save();
  return apt;
}

export async function verifyQrWithOfflineApp(qrString) {
  const result = await verifySignedQrLocally(qrString, state.cachedPublicKeys);
  if (result.status === 'Valid') {
    const alreadyScanned = state.offlineScans.some((s) => s.appointmentId === result.payload.a);
    if (alreadyScanned) {
      return {
        status: 'Invalid',
        reason: `Replay detected! Appointment ${result.payload.a} was already scanned on this verifier device.`,
        payload: result.payload
      };
    }
    const scanRecord = {
      appointmentId: result.payload.a,
      hospitalId: result.payload.h,
      token: result.payload.t,
      slot: result.payload.s,
      scannedAt: nowIso(),
      synced: !state.isOffline
    };
    state.offlineScans.unshift(scanRecord);
    if (state.isOffline) {
      state.pendingSyncScans.push(scanRecord);
    } else {
      const apt = state.appointments.find((a) => a.id === result.payload.a);
      if (apt && apt.status === 'Not Arrived') apt.status = 'Waiting';
    }
    save();
  }
  return result;
}

export function syncOfflineScansToServer() {
  if (state.isOffline) throw new Error('Switch network back Online to sync scanned IDs.');
  let count = 0;
  for (const scan of state.pendingSyncScans) {
    const apt = state.appointments.find((a) => a.id === scan.appointmentId);
    if (apt && apt.status === 'Not Arrived') {
      apt.status = 'Waiting';
    }
    const logItem = state.offlineScans.find((s) => s.appointmentId === scan.appointmentId);
    if (logItem) logItem.synced = true;
    count++;
  }
  state.pendingSyncScans = [];
  if (count > 0) {
    state.auditLogs.unshift({
      id: `AUD-${Date.now()}`,
      ts: nowIso(),
      actor: state.session.name,
      role: state.session.role,
      action: `Synced ${count} offline QR verification scan(s) to server`
    });
  }
  save();
  return count;
}

export function addPriceRecord({ hospitalId, item, category, price, genericNote, subsidyTag }) {
  state.prices.unshift({
    id: `P-${Date.now()}`,
    hospitalId,
    item: item.trim(),
    category,
    price: Number(price),
    genericNote: genericNote.trim() || 'Hospital Price List',
    subsidyTag: subsidyTag.trim() || 'Standard',
    version: 'v3.1'
  });
  state.auditLogs.unshift({
    id: `AUD-${Date.now()}`,
    ts: nowIso(),
    actor: state.session.name,
    role: state.session.role,
    action: `Updated price item "${item}" (₹${price}) for ${hospitalId}`
  });
  save();
}

export function maskEmail(email) {
  const [user, dom] = email.split('@');
  if (!dom) return '***';
  return `${user.slice(0, 2)}***@${dom}`;
}

export function maskPhone(phone) {
  if (!phone || phone.length < 4) return '****';
  return `******${phone.slice(-4)}`;
}

export function generateQueueCsv(hospitalId, maskSensitive = true) {
  const rows = getOrderedQueue(hospitalId);
  const headers = [
    'AppointmentID',
    'Token',
    'HospitalID',
    'PatientName',
    'Email',
    'Phone',
    'Slot',
    'QueueStatus',
    'PauseCount',
    'FeeINR',
    'PaymentStatus',
    'ReceiptID'
  ];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.id,
        r.token,
        r.hospitalId,
        r.patientName,
        maskSensitive ? maskEmail(r.patientEmail) : r.patientEmail,
        maskSensitive ? maskPhone(r.phone) : r.phone,
        r.slot,
        r.status,
        r.pauseCount || 0,
        r.feeAmount,
        r.paymentStatus,
        r.receiptId || '-'
      ]
        .map(esc)
        .join(',')
    );
  }
  state.auditLogs.unshift({
    id: `AUD-${Date.now()}`,
    ts: nowIso(),
    actor: state.session.name,
    role: state.session.role,
    action: `Exported ${rows.length} queue/patient rows for ${hospitalId} as CSV (masked=${maskSensitive})`
  });
  save();
  return lines.join('\n');
}

export function resetDemoData() {
  localStorage.removeItem(STORE_KEY);
  state = defaultState();
  save();
  return initCryptoAndSeedQrs();
}
