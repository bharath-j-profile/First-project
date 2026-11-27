# MediQueue — Digital Queue Management System for Health Camps

> **Community Project / Societal Project (1BCP308)**  
> **Department of CSE (AI&ML)**  
> **RNS Institute of Technology**, Bengaluru - 560 098  
> *Autonomous Institution Affiliated to VTU, Belagavi • Approved by AICTE • NAAC 'A+' Grade*  
> **Project Batch Number:** 74 | **Semester:** 3rd (ODD SEM 2026-27) | **Date:** 21/11/2026  

---

## 👥 Project Team & Guide

| USN | Section | Student's Name |
| :--- | :---: | :--- |
| **1RN25CI041** | A | Bharath J |
| **1RN25CI001** | A | Aarav Mishra |
| **1RN25CI023** | A | Anirudh G |
| **1RN25CI015** | A | Akruth K V |

- **Project Guide:** Mrs. Jayshree Nagraj, Assistant Professor, Dept of CSE (AI&ML), RNSIT

---

## 📌 Project Overview & Problem Statement

Traditional hospital queue systems predominantly focus on basic appointment booking and waiting time estimation. However, patients visiting health camps and outpatient departments (OPDs) frequently encounter disconnected issues:
1. **Lack of a "Hold" State:** Patients stepping away briefly for tests, billing, or vitals lose their turn or cause counter stalls.
2. **Offline Verification Failure:** When hospital servers or network connections drop, counters cannot verify appointments.
3. **Price Opacity:** Patients cannot compare treatment, consultation, or generic medicine prices across healthcare centers beforehand.
4. **Scattered Subsidies:** Information regarding Ayushman Bharat (PM-JAY), Jan Aushadhi generic availability, and state healthcare schemes is not easily accessible at the time of booking.
5. **Detached Payments:** Billing is handled separately from appointments, creating bottleneck queues at cash counters.
6. **Reporting Gaps:** Staff lack one-click audit-compliant CSV/spreadsheet exports with sensitive data masking.

**MediQueue** is an integrated platform combining live queue management, price transparency, government subsidy information, and sandbox billing into a unified patient-centered journey.

---

## 🚀 Key Features

1. **Live Priority Queue with 'Hold' (Paused) State:**
   - Supports 6 token lifecycle states: `Not Arrived`, `Waiting`, `Paused`, `Called`, `In Progress`, and `Completed`.
   - Pausing a token immediately moves it to the front of the queue and automatically calls the next waiting patient so doctors are never idle. Configurable pause expiration limits (1–60 mins) prevent queue misuse.
2. **Offline-Verifiable Signed QR Appointments:**
   - Digitally signs appointment payloads using **ECDSA P-256** (with SHA-256).
   - Dedicated counter verifier app checks the signature locally against cached hospital public keys, validates expiry, detects replays, and syncs scanned records when connectivity returns.
3. **Medicine & Treatment Price Directory & Comparison:**
   - Versioned hospital price lists covering consultations, lab tests (CBC, Blood Glucose), and Jan Aushadhi generic medicines.
   - Interactive side-by-side comparison across 2–4 hospitals with automated lowest-price highlighting (`★ Lowest`).
4. **Government Subsidies & Eligibility Guide:**
   - Displays Ayushman Bharat PM-JAY, Pradhan Mantri Bhartiya Janaushadhi Pariyojana, and state healthcare scheme eligibility rules and required documentation directly beside prices.
5. **Payment Gateway Sandbox:**
   - Facilitates UPI and Card test payments during or post-consultation with simulated webhook confirmation, linking digital receipts directly to appointment tokens.
6. **Gmail OTP Authentication & RBAC:**
   - Role-Based Access Control (`Patient`, `Reception/Staff`, `Doctor`, `Hospital Admin`).
   - Secure Gmail-based 6-digit OTP login with SHA-256 hashing, 5-minute validity, and attempt throttling (DPDP Act 2023 data minimization compliant).
7. **Role-Restricted CSV Export & Audit Logging:**
   - One-click export of hospital queue logs with optional masking of sensitive contact details (email and phone), logged to an immutable audit trail.
8. **Progressive Web App (PWA):**
   - Installable with offline caching via service worker (`sw.js`) and application manifest (`manifest.json`).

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
|   |  Gmail OTP Auth   |  | Queue Engine (Hold)|  | Price & Subsidy Comparison |   |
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
├── start-server.ps1      # Pure PowerShell native HTTP web server (no npm/node required)
├── README.md             # Project documentation
├── styles/
│   └── main.css          # Responsive design, theme variables, badge states, and modals
└── js/
    ├── data.js           # Literature survey (12 papers), SDGs, POs, hospitals & prices
    ├── qr.js             # Pure-JS ISO/IEC 18004 QR code matrix generator & SVG renderer
    ├── crypto.js         # Web Crypto ECDSA P-256 + Pure-JS SHA-256 fallback for LAN
    ├── store.js          # Reactive state store, queue state machine, OTP & audit logs
    └── app.js            # View controllers, event bindings, and UI renderers
```

---

## ⚡ Quick Start & How to Run

No external dependencies, Node.js, Python, or packages need to be installed. MediQueue runs directly on Windows using PowerShell.

### 1. Run on Localhost (This Device Only)
Open PowerShell in the project directory:
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ".\start-server.ps1" -Port 8080
```
Open your browser and navigate to:  
👉 **`http://127.0.0.1:8080/`** (or `http://localhost:8080/`)

### 2. Run on Local Network (LAN / Wi-Fi Access)
To access the website from smartphones, tablets, or other PCs connected to the same Wi-Fi/LAN:
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ".\start-server.ps1" -Port 8080 -Lan
```
The console will display your active network address, e.g.:  
👉 **`http://192.168.x.x:8080/`**

> **Note:** When prompted by Windows Firewall on the first LAN run, allow access for *Private networks*.

### 3. Stop the Server
Press `Ctrl + C` in the PowerShell window.

---

## 🎯 Sustainable Development Goals (SDGs) & Program Outcomes (POs)

### Sustainable Development Goals (SDGs)
- **SDG 3 (Good Health and Well-being):** Target 3.8 — supports universal access to affordable essential medicines and financial risk protection.
- **SDG 10 (Reduced Inequalities):** Provides uniform, transparent price and subsidy visibility for low-income and rural families.
- **SDG 9 (Industry, Innovation and Infrastructure):** Resilient offline-first digital infrastructure for low-connectivity primary healthcare centers.
- **SDG 16 (Peace, Justice and Strong Institutions):** Fosters institutional transparency and accountability through tamper-evident verification.

### Program Outcomes (POs)
- **PO1 (Engineering Knowledge):** Integration of cryptography (ECDSA P-256), queuing theory, and web architecture.
- **PO2 (Problem Analysis):** Systematic analysis of 12 recent peer-reviewed studies (2025–2026).
- **PO3 (Design/Development of Solutions):** Engineering the 6-state token flow, offline QR scheme, and price aggregator.
- **PO5 (Modern Tool Usage):** Progressive Web Apps (PWA), Web Crypto API, and responsive UI engineering.
- **PO6 & PO8 (Society & Ethics):** Data privacy compliance under the Digital Personal Data Protection (DPDP) Act, 2023.
- **PO9, PO10, PO11, PO12:** Team coordination, project documentation, phase-wise delivery, and continuous technological learning.

---

## 📜 References & Literature Survey

The system design synthesizes findings from 12 peer-reviewed studies (2025–2026):
- **Waiting-Time & Crowding Prediction:** Guo et al. (2025), Vural et al. (2025), Quan et al. (2026)
- **Secure Authentication & Record Access:** Hemalatha et al. (2025), Nagalingam & Sukri (2025), Andhale et al. (2025)
- **Healthcare Trust & Digital Adoption:** Chang et al. (2026)
- **Generic Medicines & Ayushman Bharat (PM-JAY):** Fernandez & Konjengbam (2026), Mahima Prakash et al. (2025), Public Health Action (2026)
- **Hospital Pricing & Billing Friction:** Wiencek et al. (2025), Babu et al. (2025)
