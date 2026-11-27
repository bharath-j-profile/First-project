# MediQueue — Digital Queue Management System for Health Camps

An integrated platform combining live queue management, price transparency, government subsidy information, offline-verifiable signed QR appointments, and sandbox billing into a unified patient-centered healthcare workflow.

---

## 📌 Project Overview & Problem Statement

Traditional hospital queue systems predominantly focus on basic appointment booking and waiting time estimation. However, patients visiting health camps and outpatient departments (OPDs) frequently encounter disconnected operational issues:
1. **Lack of a "Hold" State:** Patients stepping away briefly for tests, billing, or vitals lose their turn or cause counter stalls.
2. **Offline Verification Failure:** When hospital servers or network connections drop, counters cannot verify appointments.
3. **Price Opacity:** Patients cannot compare treatment, consultation, or generic medicine prices across healthcare centers beforehand.
4. **Scattered Subsidies:** Information regarding government healthcare schemes (e.g., Ayushman Bharat PM-JAY, Jan Aushadhi generic availability) is not readily accessible at the time of booking.
5. **Detached Payments:** Billing is handled separately from appointments, creating bottleneck queues at cash counters.
6. **Reporting Gaps:** Healthcare staff lack one-click audit-compliant CSV/spreadsheet exports with sensitive data masking.

**MediQueue** addresses these gaps by unifying live queue management, price transparency, subsidy guidance, offline verification, and sandbox payments into a single cohesive solution.

---

## 🚀 Key Features

1. **Live Priority Queue with 'Hold' (Paused) State:**
   - Supports 6 token lifecycle states: `Not Arrived`, `Waiting`, `Paused`, `Called`, `In Progress`, and `Completed`.
   - Pausing a token immediately moves it to the front of the queue and automatically calls the next waiting patient so doctors are never idle. Configurable pause expiration limits prevent queue misuse.
2. **Offline-Verifiable Signed QR Appointments:**
   - Digitally signs appointment payloads using **ECDSA P-256** (with SHA-256).
   - Dedicated counter verifier checks signatures locally against cached public keys, validates expiry, detects replay attacks, and syncs scanned records when connectivity returns.
3. **Medicine & Treatment Price Directory & Comparison:**
   - Versioned hospital price lists covering consultations, lab tests (CBC, Blood Glucose), and generic medicines.
   - Interactive side-by-side comparison across 2–4 hospitals with automated lowest-price highlighting (`★ Lowest`).
4. **Government Subsidies & Eligibility Guide:**
   - Displays Ayushman Bharat PM-JAY, generic medicine availability, and healthcare scheme eligibility rules directly alongside prices.
5. **Payment Gateway Sandbox:**
   - Facilitates UPI and Card test payments during or post-consultation with simulated webhook confirmation, linking digital receipts directly to appointment tokens.
6. **Role-Based Access Control (RBAC) & Secure OTP:**
   - Defined user roles: `Patient`, `Reception/Staff`, `Doctor`, and `Hospital Admin`.
   - 6-digit OTP verification with SHA-256 hashing, expiration windows, and attempt throttling.
7. **Role-Restricted CSV Export & Audit Logging:**
   - One-click export of hospital queue logs with masking of sensitive contact details, logged to an immutable audit trail.
8. **Progressive Web App (PWA):**
   - Installable application with offline caching via service worker (`sw.js`) and web app manifest (`manifest.json`).

---

## 🏗️ System Architecture

MediQueue is structured in three modular layers:

```
+-----------------------------------------------------------------------------------+
|                                  CLIENTS LAYER                                    |
|   +-----------------------+   +-------------------------+   +-----------------+   |
|   | Patient Web App (PWA) |   | Staff/Doctor Dashboard  |   | Offline Verifier|   |
|   | Book · Pay · Compare  |   | Queue Control · Hold    |   | Works No-Network|   |
|   +-----------------------+   +-------------------------+   +-----------------+   |
+-----------------------------------------------------------------------------------+
                                         │
+-----------------------------------------------------------------------------------+
|                                APPLICATION LAYER                                  |
|   +-------------------+  +--------------------+  +----------------------------+   |
|   |     OTP Auth      |  | Queue Engine (Hold)|  | Price & Subsidy Comparison |   |
|   +-------------------+  +--------------------+  +----------------------------+   |
|   +-------------------+  +--------------------+  +----------------------------+   |
|   |  Payment Sandbox  |  |  QR ECDSA Signing  |  |      CSV/Audit Export      |   |
|   +-------------------+  +--------------------+  +----------------------------+   |
+-----------------------------------------------------------------------------------+
                                         │
+-----------------------------------------------------------------------------------+
|                             DATA & EXTERNAL SERVICES                              |
|   PostgreSQL (Records) · Redis (Live Queue / OTP) · SMTP Delivery · Webhooks      |
+-----------------------------------------------------------------------------------+
```

---

## 📂 Project Structure

```
.
├── index.html            # Main single-page application shell & navigation
├── manifest.json         # PWA Web App Manifest
├── sw.js                 # Network-first Service Worker with offline fallback
├── start-server.ps1      # Pure PowerShell native HTTP web server (no external runtime required)
├── README.md             # Project documentation
├── styles/
│   └── main.css          # Responsive design, theme variables, badge states, and modals
└── js/
    ├── data.js           # Price catalog, subsidy guidelines, literature survey, and configuration
    ├── qr.js             # Pure-JS ISO/IEC 18004 QR code matrix generator & SVG renderer
    ├── crypto.js         # Web Crypto ECDSA P-256 + fallback hashing
    ├── store.js          # Reactive state store, queue state machine, OTP & audit logs
    └── app.js            # View controllers, event bindings, and UI renderers
```

---

## ⚡ Quick Start & How to Run

No external dependencies, Node.js, Python, or external package managers are required. The project runs directly on Windows using PowerShell.

### 1. Run on Localhost (Local Machine Only)
Open PowerShell in the project directory:
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ".\start-server.ps1" -Port 8080
```
Open your browser and navigate to:  
👉 **`http://127.0.0.1:8080/`** (or `http://localhost:8080/`)

### 2. Run on Local Network (LAN / Wi-Fi Access)
To access the platform from mobile devices or other PCs connected to the same Wi-Fi/LAN:
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ".\start-server.ps1" -Port 8080 -Lan
```
The console will display the active network URL, for example:  
👉 **`http://192.168.x.x:8080/`**

> **Note:** If prompted by Windows Firewall on the first LAN run, allow access for *Private networks*.

### 3. Stop the Server
Press `Ctrl + C` in the PowerShell window.

---

## 🎯 Sustainable Development Goals (SDGs) & Program Outcomes (POs)

### Sustainable Development Goals (SDGs)
- **SDG 3 (Good Health and Well-being):** Target 3.8 — supports universal access to affordable essential medicines and financial risk protection.
- **SDG 10 (Reduced Inequalities):** Provides uniform, transparent price and subsidy visibility for low-income and underserved populations.
- **SDG 9 (Industry, Innovation and Infrastructure):** Resilient offline-first digital infrastructure for low-connectivity primary healthcare centers.
- **SDG 16 (Peace, Justice and Strong Institutions):** Fosters institutional transparency and accountability through tamper-evident digital verification.

### Program Outcomes (POs)
- **PO1 (Engineering Knowledge):** Integration of cryptography (ECDSA P-256), queuing theory, and web architecture.
- **PO2 (Problem Analysis):** Systematic analysis of healthcare operational bottlenecks and peer-reviewed literature.
- **PO3 (Design/Development of Solutions):** Engineering the 6-state token flow, offline QR verification scheme, and price aggregator.
- **PO5 (Modern Tool Usage):** Progressive Web Apps (PWA), Web Crypto API, and responsive UI engineering.
- **PO6 & PO8 (Society & Ethics):** Data privacy compliance and sensitive record protection principles.
- **PO9, PO10, PO11, PO12:** Technical documentation, phase-wise implementation, and continuous learning.

---

## 📜 References & Research Foundations

The system architecture and feature set are grounded in research across several key healthcare informatics domains:
- **Waiting-Time & Crowding Prediction:** Machine learning and queue-theoretic models for outpatient and diagnostic service flows.
- **Secure Authentication & Record Access:** Lightweight multi-factor and time-bound validation for health records.
- **Healthcare Trust & Digital Adoption:** Usability factors and patient satisfaction in digital triage systems.
- **Generic Medicines & Healthcare Subsidy Utilization:** Addressing awareness gaps and price dispersion across public and private healthcare facilities.
- **Hospital Pricing Transparency & Billing Friction:** Reducing point-of-care billing delays through integrated digital workflows.
