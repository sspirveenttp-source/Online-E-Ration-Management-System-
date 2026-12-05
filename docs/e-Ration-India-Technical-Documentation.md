# e-Ration India — Technical Documentation & Project Proposal Package

**Document Classification:** Independent Proposed Civic-Technology Architecture & Feasibility Dossier (Prototype Evaluation)  
**Intended Review Audience:**
- Government of Tamil Nadu — Cooperation, Food and Consumer Protection Department / Civil Supplies and Consumer Protection Department
- Government of India — Ministry of Consumer Affairs, Food & Public Distribution (Department of Food and Public Distribution — DFPD)

**Prototype Reference Version:** 1.0 (Pre-Pilot Demonstration Build)  
**Date:** December 2026  

> **Formal Notice & Non-Affiliation Disclaimer:**  
> **e-Ration India** is an independent proposed digital technology project and working prototype created for technical evaluation and pilot feasibility review. **It is not an official government portal, has not received statutory government approval or departmental authorization, and holds no formal partnership with UIDAI, NPCI, NIC, TNPDS, or any state/central ministry.** All beneficiary accounts, ration card references, Aadhaar simulation steps, commodity prices, OTP codes, payment gateway flows, cost figures, and PDF receipts demonstrated in the prototype are **fictional demonstration artifacts** and represent **unproven planning projections** pending formal government audit and controlled pilot measurement.

---

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [Existing Ration Distribution Challenges](#2-existing-ration-distribution-challenges)
3. [Project Objectives](#3-project-objectives)
4. [Proposed Solution (Existing vs. Proposed Capabilities)](#4-proposed-solution)
5. [Beneficiary Workflow](#5-beneficiary-workflow)
6. [System Architecture](#6-system-architecture)
7. [Technology Stack](#7-technology-stack)
8. [Database Architecture](#8-database-architecture)
9. [Security and Privacy](#9-security-and-privacy)
10. [Aadhaar Integration Requirements](#10-aadhaar-integration-requirements)
11. [Payment Integration Requirements](#11-payment-integration-requirements)
12. [State-Wise Implementation Strategy](#12-state-wise-implementation-strategy)
13. [Accessibility](#13-accessibility)
14. [Expected Benefits](#14-expected-benefits)
15. [Estimated Development and Operating Costs](#15-estimated-development-and-operating-costs)
16. [Pilot Implementation Proposal](#16-pilot-implementation-proposal)
17. [Risks and Limitations](#17-risks-and-limitations)
18. [Future Development](#18-future-development)
19. [Conclusion](#19-conclusion)

---

## 1. Executive Summary

India’s Targeted Public Distribution System (TPDS), governed under the National Food Security Act (NFSA), 2013, and modernized through Electronic Point of Sale (e-PoS) terminals and the One Nation One Ration Card (ONORC) portability framework, serves hundreds of millions of households across States and Union Territories. While front-line Fair Price Shop (FPS) authentication and Aadhaar-seeded card databases have significantly strengthened supply-chain visibility, citizens still encounter practical friction before and during commodity collection: uncertainty regarding real-time FPS stock availability prior to travel, limited transparency into per-member entitlement formulas and state subsidy breakdowns, long physical queues, fragmented digital vs. paper receipts, and rigid software deployments that hardcode a single state's card tiers.

**e-Ration India** is a proposed **beneficiary-facing self-service transparency, pre-booking, and multi-state entitlement portal** built alongside a **role-separated demonstration administration console**. Rather than attempting to replace statutory state ERP backends (such as TNPDS in Tamil Nadu or NIC’s state PDS stacks), the proposed architecture operates as a **modular, configurable civic-service extension layer** featuring:

1. **Data-Driven Multi-State Rule Engine:** Initialized with **Tamil Nadu (`TN`)** demonstration data (PHH, AAY, NPHH, NPHH-S categories; 5 sample districts; zero-price Parboiled Rice and subsidized staples) while storing states, districts, ration card categories, product catalogs, monthly entitlement formulas, subsidies, notifications, and languages purely as database configurations.
2. **Server-Authoritative Eligibility & Quota Enforcement:** Computes monthly entitlements dynamically from card category and household size (`baseQuota + perMemberBonus × familySize`), tracks prior confirmed claims within the active billing cycle, blocks partial claims on indivisible items, and prevents client-side price or quantity tampering.
3. **Dual Settlement Paths:** Supports a **dedicated Zero-Payment Confirmation flow** (`₹0.00` NFSA/state-free entitlements) separate from an authenticated **Payment Gateway Sandbox** (UPI, Card token, Net Banking) where district inventory and monthly quotas deduct strictly upon verified payment confirmation.
4. **Verifiable A4 QR Transaction Receipts:** Generates downloadable A4 PDF receipts containing itemized base prices, subsidies, masked identifiers, and QR verification links backed by a public verification endpoint that exposes zero sensitive internal database keys.
5. **Accessibility-First & Audited Design:** Provides English, Tamil (`தமிழ்`), and Hindi (`हिन्दी`) interfaces, dynamic root font scaling (`A+`), high-contrast mode, keyboard-navigable modals, and immutable administrative audit trails.

---

## 2. Existing Ration Distribution Challenges

State civil supplies departments—including Tamil Nadu’s exemplary TNPDS network—have already digitized card master records and FPS point-of-sale billing. However, citizen-facing service delivery still presents operational gaps documented across public-sector evaluations:

1. **Pre-Visit Stock & Allocation Uncertainty:** Beneficiaries often travel to Fair Price Shops—spending time and local transport fare—without knowing in advance whether all allocated commodities (such as pulses, palmolein oil, or special grains) are currently stocked at their designated outlet.
2. **FPS Queue Congestion & Peak-Cycle Bottlenecks:** Heavy footfall during the first week of the monthly distribution cycle creates long wait times, disproportionately affecting daily-wage workers, elderly citizens, pregnant women, and persons with disabilities.
3. **Opaque Entitlement & Subsidy Breakdown:** Many citizens know their lump-sum monthly grain quantity or final bill amount, but lack an accessible, itemized digital record showing *base market reference value*, *state/central subsidy applied*, *per-member calculation*, and *remaining balance* across partial visits.
4. **State Rule Heterogeneity vs. Rigid Portals:** Across India, card categories (`PHH`, `AAY`, `NPHH`, state sugar/no-commodity cards), commodity units, local commodity names, subsidy levels, and inter-district portability norms vary widely. Hardcoding one state's formulas creates brittle software that cannot scale nationally or adapt quickly when Government Orders (G.O.s) revise monthly quotas.
5. **Paper Receipt Loss & Grievance Traceability:** Thermal FPS slips fade quickly or get misplaced, making post-transaction verification, family record-keeping, and grievance resolution difficult without returning to the FPS counter.
6. **Digital Accessibility Barriers:** Standard administrative portals rarely offer one-click root font enlargement, high-contrast palettes, screen-reader landmarks, or seamless regional language toggling for low-vision and elderly users.

---

## 3. Project Objectives

1. **Complement, Never Supplant, Statutory Systems:** Provide a clean API-ready digital companion layer that can integrate with existing state PDS masters, e-PoS stock ledgers, and ONORC frameworks without disrupting statutory controls.
2. **Empower Beneficiaries with Pre-Visit Clarity:** Allow verified households to inspect live district demonstration stock, exact monthly category quotas, remaining units, and itemized subsidy breakdowns before visiting an FPS or confirming an order.
3. **Zero-Code Multi-State Configurability:** Enable authorized administrators to onboard new states, districts, ration card categories, product catalogs, monthly entitlement formulas, regional notifications, and supported languages through database configuration rather than software rewrites.
4. **Enforce Integrity Across Quotas, Payments, and Inventory:** Guarantee server-side calculation of every rupee and kilogram, explicit separation of ₹0.00 free entitlements from paid orders, duplicate-submission prevention, and atomic stock deduction only after verified settlement.
5. **Deliver Portable, Tamper-Checkable Receipts:** Issue standardized A4 PDF receipts with embedded QR verification codes and masked beneficiary references, safeguarding citizen privacy during offline or third-party checks.
6. **Maintain Strict Security & Auditability:** Protect personal data via cryptographic password hashing, active token revocation, PII masking, role-based access control (RBAC), cross-user data isolation, and an immutable audit log of administrative actions.

---

## 4. Proposed Solution

### 4.1 Distinction Matrix: Existing Government Facilities vs. Proposed Features

A core requirement of responsible civic-technology proposals is separating **established public infrastructure already operated by State/Central Governments** from **new software capabilities proposed in e-Ration India**.

| Domain | Existing Government Facilities (Already Operational) | Proposed e-Ration India Extension (Prototype / Proposed) |
| --- | --- | --- |
| **Statutory Card Database & Eligibility Policy** | NFSA 2013 & State Civil Supplies family smart-card registries (e.g., TNPDS database); statutory card classification (`PHH`, `AAY`, `NPHH`, etc.). | **Data-Driven Multi-State Rule & State Catalog Engine** exposing per-member entitlement math, ineligible product explanations, and state-level overrides via admin UI. |
| **Beneficiary Authentication** | UIDAI Aadhaar biometric / OTP authentication via licensed AUA/KUA gateways on FPS e-PoS devices. | **Self-Service Web Onboarding & Simulated Verification Demo** (currently Demo OTP + sample card scan); designed for future licensed UIDAI VID/KUA integration. |
| **Distribution & Point of Sale** | Physical Fair Price Shops equipped with connected e-PoS weighing/billing terminals & ONORC portability clearing. | **Pre-Booking, Cart & Dual-Settlement Companion Portal** letting households review stock, select partial/full quantities, and obtain QR confirmation prior to collection. |
| **Subsidized Payments** | Cash collection at FPS counters and state-enabled UPI/AePS pilots at select outlets. | **Segregated Zero-Payment Flow + Sandbox Digital Checkout** (UPI/Card token/Net Banking simulation) preventing ₹0.00 orders from entering paid gateways and locking inventory only on verified success. |
| **Receipting & Verification** | Thermal paper e-PoS receipts and SMS delivery alerts from state portals. | **Downloadable A4 PDF Receipt (`jsPDF`) + Public Privacy-Safe QR Verification** exposing transaction summary without leaking raw Aadhaar, mobile numbers, or internal DB IDs. |
| **Grievance & Oversight** | State PDS helplines (e.g., `1967`), FPS inspection registers, and departmental MIS dashboards. | **Unified Beneficiary Grievance Tracker + Role-Isolated Admin Console** with CSV state/commodity/payment reports and granular admin action audit logs. |

---

## 5. Beneficiary Workflow

The diagram below illustrates the complete end-to-end beneficiary journey implemented in the **e-Ration India** prototype, including verification gating, quota validation, and the bifurcation between ₹0.00 free commodities and subsidized paid items.

```
+-----------------------------------------------------------------------------+
|                    BENEFICIARY END-TO-END WORKFLOW                          |
+-----------------------------------------------------------------------------+

  [1. Registration & Auth]
     |-- Enter Mobile, Password, State (TN), District, Masked Card Ref, Size
     |-- Server Issues 6-Digit Demo OTP -> User Submits OTP -> Session JWT (jti)
     v
  [2. Identity & Card Verification Gate]
     |-- Upload/Scan Demo Ration Card (PNG/JPG/WebP <= 2MB) OR Sample Card
     |-- Verify 6-Digit Demo OTP + Review Card Data + Simulated Biometric Check
     |-- Failure? -> Retryable Error (400/401); Status remains non-verified
     |-- Success? -> Status = 'verified' + Audit Log Entry
     v
  [3. Multi-State Eligibility & Catalogue Engine]
     |-- Server Resolves: State Rules + Card Category + Family Size - Claimed Qty
     |-- Displays: Eligible Products, Ineligible Reasons, Remaining Quota, Stock
     |-- Beneficiary Selects Commodities (0.5-unit steps if allowPartial = true)
     v
  [4. Server Cart Validation (/api/beneficiary/entitlements/validate)]
     |-- Rejects client totals/tampering (.strict())
     |-- Rejects > remainingQuota (400), partial on full-unit item (400),
     |   or > districtStock (409)
     v
  [5. Settlement Branching (Calculated Strictly Server-Side)]
     |
     +---> BRANCH A: Total Payable == INR 0.00 (100% Subsidized / Free Rice)
     |        |-> POST /api/orders/confirm-zero-payment
     |        |-> 4s Duplicate Lock -> Deducts Stock -> Order='confirmed'
     |        |-> PaymentStatus='success', Method='zero_payment' -> Issue Receipt
     |
     +---> BRANCH B: Total Payable > INR 0.00 (Subsidized Paid Items)
              |-> Step B1: POST /api/payments/initiate (UPI / Card Token / NetBank)
              |     * Supersedes any prior 'pending' attempt for user
              |     * Generates TXN Ref, Gateway Ref, HMAC Gateway Token (15m TTL)
              |     * Does NOT deduct stock or monthly quota yet!
              |-> Step B2: POST /api/payments/verify
                    |-- Cancelled / Failed (402) -> Stock & Quota UNTOUCHED
                    |-- Success -> Re-validates pricing & stock -> Atomic Stock
                                   Deduction -> Order='confirmed' -> Issue Receipt
     v
  [6. Confirmation, A4 PDF Download & Public QR Verification]
     |-- Download A4 PDF Receipt (Header, Watermark, Item Table, QR Code)
     |-- Public Scan: GET /api/receipts/verify/:code (PII & DB IDs stripped)
```

---

## 6. System Architecture

The application follows a **four-tier, server-authoritative architecture** designed for clear separation between public presentation, security enforcement, multi-state business rules, and persistent storage, plus a defined integration boundary for future government services.

```
+=============================================================================+
|                 TIER 1: CLIENT PRESENTATION & ACCESSIBILITY (SPA)           |
|  React 19 + TypeScript + Tailwind v4 | Hash Router | i18n (EN / TA / HI)    |
|  - Public Portal & Home        - Beneficiary Dashboard, Cart & Sandbox Pay  |
|  - Interactive A+ / Contrast   - Client A4 PDF + QR Renderer (jsPDF/QRCode) |
|  - Dedicated Admin Sidebar Console (RBAC Protected)                         |
+=============================================================================+
                                      |
                       HTTPS / JSON (Bearer JWT + Strict CORS)
                                      v
+=============================================================================+
|                TIER 2: EDGE SECURITY & API GATEWAY (EXPRESS)                |
|  Helmet Security Headers | Rate Limiters (Auth: 80/15m, General: 180/1m)    |
|  - HMAC-SHA256 Token Verification + In-Memory JTI Revocation List           |
|  - Role Middleware: requireRole('beneficiary' | 'admin')                    |
|  - Zod .strict() Input Schemas + Response Sanitization (PII Masking)        |
+=============================================================================+
                                      |
                                      v
+=============================================================================+
|             TIER 3: DOMAIN SERVICES & MULTI-STATE RULE ENGINE               |
|  1. Multi-State Resolver    : Central Config -> State -> District -> Cat    |
|  2. Eligibility Calculator  : Base + (Bonus x Size) - Monthly Confirmed Qty |
|  3. Payment State Machine   : Zero-Payment Path | 2-Step Sandbox Gateway    |
|  4. Stock & Receipt Engine  : Atomic Inventory Deduction + QR Verify Token  |
|  5. Audit & Reporting       : Immutable Admin Action Logs + CSV Export      |
+=============================================================================+
          |                                                   |
          v                                                   v
+====================================+   +====================================+
|   TIER 4: PERSISTENCE LAYER        |   |  FUTURE STATUTORY INTEGRATIONS     |
|  MongoDB 7 Collections & Indexes   |   |  (NOT ACTIVE IN PROTOTYPE)         |
|  (Automatic JSON Fallback Store    |   |  - UIDAI ASA/KUA (VID / RD Bio)    |
|   when MONGODB_URI is unset)       |   |  - TNPDS / NIC State ERP & e-PoS   |
|  - 18 Domain Entities              |   |  - NPCI UPI / Treasury Nodal PG    |
|  - Ownership Keys (userId, benId)  |   |  - SMS / WhatsApp NIC Gateway      |
+====================================+   +====================================+
```

---

## 7. Technology Stack

All technologies below correspond directly to the current verified implementation (`package.json` & runtime configuration):

| Layer | Technology / Package | Role in Prototype | Production Readiness Notes |
| --- | --- | --- | --- |
| **Frontend UI** | `react` (`^19.0.1`), `react-dom`, `lucide-react` | Component-based civic SPA with accessible landmarks & responsive layouts. | Production-grade; supports SSR/CDN edge caching if migrated later. |
| **Styling & Design** | `tailwindcss` (`^4.3.3`), `@tailwindcss/vite` | Civic color tokens (Navy `#0F2747`, Civic Green `#14532D`, Saffron `#D97706`), tabular data numerals, print styles. | Zero custom CSS hacks; WCAG AA focus rings & 44px mobile touch targets. |
| **Language & Tooling** | `typescript` (`^7.0.2`), `vite` (`^8.3.0`), `tsx` | End-to-end strict typing shared across server and browser (`shared/types.ts`). | Verified zero errors under `tsc --noEmit` and `vite build`. |
| **Backend API Server** | `express` (`^4.21.2`), `helmet`, `express-rate-limit` | REST API server on port `3000`, security headers, brute-force throttling. | In production, place behind NIC/cloud WAF & API gateway with TLS 1.3. |
| **Validation** | `zod` (`^4.6.7`) | Strict schema validation (`z.object(...).strict()`) blocking unapproved fields & price tampering. | Eliminates malformed input and numeric overflow attacks. |
| **Cryptography** | Node `node:crypto` (`scryptSync`, `timingSafeEqual`, `createHmac`) | Salted password hashing, constant-time passcode checks, HMAC token signing (`jti`). | Production deployment must inject high-entropy `SESSION_SECRET` from KMS/Vault. |
| **Database Driver** | `mongodb` (`^7.9.1`) + Local JSON Document Store | Primary MongoDB driver with indexed collections; automatic local JSON fallback for offline demos. | Production mandates managed MongoDB replica set (or equivalent NIC DB) with disk encryption. |
| **PDF & QR Generation** | `jspdf` (`^4.2.1`), `qrcode` (`^1.5.4`) | Client-side A4 PDF transaction receipt synthesis with embedded verification QR code. | Can be supplemented with server-signed PDF/A archival + Unicode Tamil font bundle. |
| **Reporting Charts** | Custom SVG / lightweight tabular & CSV exports | State, commodity, and payment breakdowns with CSV download in Admin Console. | Directly exportable for departmental MIS ingestion. |

---

## 8. Database Architecture

The data tier organizes **18 logical collections** (`server/db/store.ts` & `shared/types.ts`) partitioned into **Global/State Configuration**, **Beneficiary Identity & Ration Masters**, and **Transactional Ledgers**.

```
+--------------------+       +---------------------+       +----------------------+
|   centralConfigs   |       |       states        | 1---N |      districts       |
|  (platform rules)  |       |  (code, categories, |       |  (code, stateCode,   |
+--------------------+       |   langs, banners)   |       |   fpsOutletsCount)   |
                             +---------------------+       +----------------------+
                                    |         |                       |
                                    | 1..N    | 1..N                  | 1..N
                                    v         v                       v
+--------------------+       +---------------------+       +----------------------+
|      products      | 1---N |    stateCatalogs    |       |      inventory       |
|  (id, sku, unit)   |       |  (local names,      |       |  (stateCode,         |
+--------------------+       |   default prices)   |       |   districtCode, qty) |
        |                    +---------------------+       +----------------------+
        | 1..N
        v
+--------------------+       +---------------------+
|  entitlementRules  |       | stateNotifications  |
|  (stateCode, cat,  |       | (state/dist/cat)    |
|   base, bonus, ₹)  |       +---------------------+
+--------------------+

+--------------------+ 1---1 +---------------------+ 1---N +----------------------+
|       users        |------>|    beneficiaries    |------>|        orders        |
| (mobile, scrypt,   |       | (userId, maskedRef, |       | (userId, benId,      |
|  role, active)     |       |  familySize, verif) |       |  billingMonth, ₹)    |
+--------------------+       +---------------------+       +----------------------+
                                    |                             | 1---1
                                    | 1..N                        v
                             +---------------------+       +----------------------+
                             |     complaints      |       |     transactions     |
                             | (userId, benId,     |       | (txId, paymentStatus,|
                             |  ticketNumber)      |       |  verificationCode)   |
                             +---------------------+       +----------------------+
                                                             | 1---1        | 1---1
                                                             v              v
                                                   +--------------+  +-------------+
                                                   |paymentRecords|  |  receipts   |
                                                   | (gatewayRef) |  | (qrCodeSum) |
                                                   +--------------+  +-------------+
```

### Key Collection Indexes & Isolation Guarantees (`server/db/store.ts`)
- `users`: Unique index on `{ mobile: 1 }`. Passwords stored strictly as salted `scrypt` hashes (`salt:derivedKey`).
- `beneficiaries`: Unique index on `{ rationCardRef: 1 }` and index on `{ userId: 1 }`. Queries use `getOwnedBeneficiary(userId)` to guarantee single-user ownership.
- `states` & `districts`: Unique indexes on `{ code: 1 }`.
- `stateCatalogs`: Compound unique index on `{ stateCode: 1, productId: 1 }`.
- `orders`, `transactions`, `paymentRecords`, `receipts`: Compound indexes on `{ userId: 1, beneficiaryId: 1, billingMonth / createdAt }` ensuring bounded per-user lookup and preventing cross-beneficiary ID enumeration.
- `auditLogs`: Append-only event stream recording actor ID, actor role (`admin`, `beneficiary`, `system`), action code (`ADMIN_UPDATE_STATE`, `PAYMENT_VERIFIED_SUCCESS`, etc.), target collection/ID, summary, IP address, and timestamp.

---

## 9. Security and Privacy

1. **Authentication & Immediate Revocation (`server/security/auth.ts`):**
   - Passwords hashed with Node `crypto.scryptSync` and unique 16-byte cryptographic salts; verified with `crypto.timingSafeEqual`.
   - Every session token embeds a random `jti` (`12` random bytes) and expiration timestamp signed with HMAC-SHA256.
   - `POST /api/auth/logout` registers `jti` in the server revocation registry; `requireAuth` additionally validates user `active` status (and `ADMIN_PASSCODE` freshness for `env_admin`) on every request.
2. **Role-Based Access Control (RBAC) & Strict Data Isolation:**
   - Middleware enforces `requireRole('beneficiary')` vs. `requireRole('admin')`. Beneficiaries receive `403 Forbidden` on all `/api/admin/*` endpoints; administrators cannot invoke beneficiary checkout endpoints (`403`).
   - All beneficiary operations resolve identity through `await db.getOwnedBeneficiary(req.auth.userId)` and scope records by both `userId` and `beneficiaryId`.
3. **Server-Authoritative Commerce & Input Hardening:**
   - Zod `.strict()` rejects extraneous keys (`totalAmount`, `subsidyAmount`, `beneficiaryPrice`) in cart validation, payment initiation, and zero-payment confirmation routes (`400 Bad Request`).
   - Raw 12+ digit card numbers or credentials entered in sandbox handles are explicitly rejected at both client and server boundaries (`400 Bad Request`).
   - Legacy `POST /api/orders/checkout` is retired (`410 Gone`) to prevent payment verification bypass.
4. **Data Minimization & PII Masking:**
   - Responses pass through `sanitizeUser`, `sanitizeBeneficiary`, and `sanitizeRationCard` so raw ration card numbers (`TN-PDS-2026-8801`), raw mobile numbers (`9884012345`), and password hashes never leave the backend (`XXXX-XXXX-8801` / `XXXXXX2345`).
   - Public QR verification (`GET /api/receipts/verify/:code`) strips internal record IDs (`id`, `orderId`, `beneficiaryId`, `userId`, `updatedAt`).
5. **Perimeter Protections:**
   - `helmet()` configures HTTP security headers; `express-rate-limit` limits `/api/auth/*` (`80` attempts per `15` min per IP) and `/api/*` (`180` requests/min).

---

## 10. Aadhaar Integration Requirements

> **Important Distinction:** The current prototype **does not connect to UIDAI** and **does not collect real Aadhaar numbers or real biometrics**. Any production deployment using Aadhaar must satisfy all statutory requirements below **prior to pilot launch**:

1. **Legal Basis & Statutory Licensing (Aadhaar Act, 2016 & Regulations):**
   - Must operate strictly under an approved government notification (Section 7 / PDS subsidy delivery mandate) by the Department of Food & Civil Supplies (State) or DFPD (Central).
   - Integration must occur through a **UIDAI-licensed Authentication User Agency (AUA) / e-KYC User Agency (KUA)**—typically NIC or the State e-Governance Agency (e.g., TNeGA)—connected to an approved **Authentication Service Agency (ASA)**.
2. **Virtual ID (VID) & Zero Raw Aadhaar Storage:**
   - Operational MongoDB collections (`users`, `beneficiaries`, `transactions`) **must never store plain 12-digit Aadhaar numbers**.
   - Use UIDAI **16-digit Virtual ID (VID)** or an isolated **UIDAI-compliant Aadhaar Data Vault (ADV)** reference token (`refKey`) in a hardware-security-module (HSM) backed enclave.
3. **Biometric & Device Compliance:**
   - FPS/kiosk biometric authentication must exclusively use **STQC-certified Level-1 (L1) Registered Devices (RD Service)** so biometric PID blocks are encrypted inside the scanner hardware before leaving the USB/Bluetooth interface.
   - Zero storage of fingerprint minutiae, iris templates, or raw images anywhere in application servers or logs.
4. **Fallback & Inclusion Mandate:**
   - In alignment with Supreme Court and DFPD directives, **no eligible beneficiary may be denied foodgrains solely due to biometric authentication failure**. Production workflows must preserve fallback authentication via Aadhaar OTP, registered mobile OTP, FPS dealer/officer exception override with audit trail, or offline UIDAI Paperless e-KYC XML / Secure QR validation.

---

## 11. Payment Integration Requirements

> **Important Distinction:** The current prototype uses an **internal Payment Sandbox** and **never collects real card numbers, CVVs, UPI PINs, or banking passwords**. Transitioning to real monetary settlement requires the following:

1. **Mandatory Zero-Payment Separation:**
   - Commodities carrying `₹0.00` statutory pricing (such as free NFSA/State PHH/AAY rice in Tamil Nadu) **must never route through a commercial payment gateway** to avoid unnecessary convenience fees or gateway failures blocking food access. They must retain the dedicated direct confirmation path.
2. **NPCI & RBI-Compliant Gateway Rails:**
   - Paid subsidized commodities (e.g., sugar, cooking oil, pulses) should integrate via an **RBI-authorized Payment Aggregator (PA)** or government nodal treasury aggregator supporting **NPCI UPI (Intent / Collect / BharatQR)**, **RuPay/Card CoFT Tokenization** (zero PAN/CVV capture on e-Ration servers), and **authorized Net Banking**.
   - Public-sector zero-MDR policies on UPI / RuPay Debit transactions should be configured per prevailing DFS/RBI circulars so beneficiaries incur **zero convenience surcharge**.
3. **Asynchronous Webhook Verification & Reconciliation:**
   - Final order confirmation must rely on **HMAC/RSA-signed server-to-server Payment Gateway Webhooks** plus an active **Status Check API** (handling network drops where the citizen paid via UPI app but closed the browser).
   - Implement **Idempotency Keys** per transaction reference, automated refund reversal APIs if inventory depletes between initiation and late settlement, and daily **T+1 Treasury / Civil Supplies Nodal Account Settlement Reconciliation**.

---

## 12. State-Wise Implementation Strategy

Unlike single-state portals that embed business rules inside application code, **e-Ration India** separates **National Platform Invariants** from **State & District Policy Data**:

```
+-------------------------------------------------------------------------+
|               1. CENTRAL CONFIGURATION LAYER (DFPD / NATIONAL)          |
|  - Global Platform Policies, Default Languages, Max Family Cap (1..25)  |
|  - Zero-Payment Toggle, Identity-Before-Order Gate, Billing Cycle Mode  |
+-------------------------------------------------------------------------+
                                    |
        +---------------------------+---------------------------+
        v                           v                           v
+------------------+      +------------------+      +------------------+
| TAMIL NADU (TN)  |      | MAHARASHTRA (MH) |      | NEW STATE (e.g.  |
| Pilot Baseline   |      | Pre-Seeded Demo  |      | KL / AP / UP)    |
+------------------+      +------------------+      +------------------+
| Categories:      |      | Categories:      |      | Zero Code Change |
|  PHH, AAY, NPHH, |      |  PHH, AAY,       |      | Created via      |
|  NPHH-S          |      |  ORANGE, WHITE   |      | Admin Console:   |
| Rules: Free Rice |      | Rules: Subsidized|      | - Categories     |
| + Subsidized Dal |      | Wheat/Rice/Sugar |      | - Catalog & Lang |
| Lang: TA / EN    |      | Lang: HI / EN    |      | - District Stock |
+------------------+      +------------------+      +------------------+
```

### Phased National Rollout Strategy
1. **Phase 0 — Configuration Baseline (Weeks 1–4):** Configure state master schema, local product names, category eligibility matrix, and regional language packs (`languageConfigs`) cleanly in database collections with zero codebase fork per state.
2. **Phase 1 — Tamil Nadu Controlled Pilot:** Validate against Tamil Nadu’s multi-tier category nuances (rice cards vs. sugar-option cards vs. no-commodity cards) and bilingual Tamil/English citizen experience.
3. **Phase 2 — State-by-State Onboarding via Administrative Console:** New states configure districts, FPS inventory thresholds, regional notices, and state-specific market/subsidy prices directly from `Admin -> State Config / Entitlements / Notifications`.
4. **Phase 3 — Interoperable ONORC Sync:** Align `stateCode` and cross-state portability flags (`portabilityAllowed`) with national IM-PDS / ONORC APIs so migrant cardholders can inspect home-state balance and draw eligible NFSA rations across state borders cleanly.

---

## 13. Accessibility

To serve diverse Indian households—including senior citizens, low-vision readers, and mobile-only users in rural/semi-urban areas—the interface targets **WCAG 2.1 Level AA** conformance and GIGW (Guidelines for Indian Government Websites) principles:

1. **Implemented in Prototype:**
   - **Skip Navigation & Landmarks:** Keyboard-accessible `Skip to main content` link (`Layout.tsx`) jumping directly to `<main id="main-content">`.
   - **Root Typography Scaling (`A+`):** Header toggle updates `document.documentElement.style.fontSize = '18px'`, proportionally scaling all `rem`-based text across dashboards, catalogues, carts, and tables.
   - **High-Contrast Palette Mode:** Toggle applies enhanced contrast tokens for bright outdoor mobile readability and visual impairments.
   - **Dynamic Multi-Language Switching:** Switches active portal labels across `English`, `தமிழ்`, and `हिन्दी`, updating `<html lang="...">` dynamically for assistive screen readers.
   - **Semantic Controls & Touch Targets:** `>= 44px` minimum mobile touch buttons, `aria-pressed` states on filter toggles, `aria-expanded` on FAQ accordions, explicit `<label htmlFor>` input bindings, Escape-key + backdrop modal dismissal, and tabular numerals across all financial/quantity columns.
2. **Recommended Before Production Rollout:**
   - Formal screen-reader certification testing (NVDA, VoiceOver, TalkBack in Tamil/Hindi/English), automated axe-core CI checks, **Unicode Tamil/Devanagari font embedding in PDF receipts** (currently PDF receipts render Latin/English fields via Helvetica), and **assisted operator / voice IVRS kiosk support** for citizens without smartphones.

---

## 14. Expected Benefits

> **Evidence Note:** The outcomes below are **hypothesized design objectives and expected operational benefits** based on system capabilities. **No empirical cost savings, fraud-reduction percentages, or verified time-saving metrics are claimed** prior to controlled pilot measurement.

1. **For Beneficiaries:**
   - Clear visibility of remaining monthly entitlement, per-member calculation, and district demonstration stock *before* travelling to an outlet.
   - Transparent itemized subsidy breakdown showing market reference value vs. subsidized payable amount.
   - Permanent, privacy-masked digital transaction history and downloadable A4 PDF receipts verifiable via QR code.
   - Online grievance filing (`SupportPage`) linked directly to masked card/district identifiers with coordinator status tracking.
2. **For Fair Price Shop (FPS) Operators:**
   - Predictable demand visibility from pre-validated cart/order counts, helping balance peak-week queue congestion.
   - Digital verification references (`TXN-*`, `RCP-*`) reducing manual tallying disputes during end-of-day stock reconciliation.
3. **For State Civil Supplies & Central DFPD Administrators:**
   - State-specific policy agility: revise quotas, prices, subsidies, or targeted district alerts cleanly without software releases.
   - Role-isolated oversight across beneficiaries, ration cards, stock levels, payment gateway exceptions, complaints, and immutable audit logs.
   - Ready CSV breakdown exports by state, commodity, and payment method for policy review.

---

## 15. Estimated Development and Operating Costs

> **Cost Disclaimer:** All financial figures below are **indicative Rough-Order-of-Magnitude (ROM) engineering and cloud planning estimates** in Indian Rupees (INR), excluded of GST. They are **not audited vendor quotes or binding financial proposals**, assume utilization of existing government FPS e-PoS hardware, and require formal NIC/MeitY rate-card benchmarking during DPR preparation.

### 15.1 Indicative Pre-Pilot & Pilot Engineering Cost (6-Month Build + 12-Week Tamil Nadu Sandbox Pilot)

| Cost Component | Scope & Assumptions | Indicative Estimate (INR Lakhs) |
| --- | --- | --- |
| **1. Core Software Hardening & State API Adapters** | Multi-state backend hardening, TNPDS/NIC staging bridge, multilingual PDF Unicode fonts, audit/CSV enhancements (3–4 engineers × 4 months). | ₹22.0 – ₹32.0 |
| **2. Cloud & Staging Infrastructure (MeitY-Empaneled / NIC Cloud)** | Staging + pilot HA Kubernetes/VM nodes, MongoDB 3-node replica set, encrypted backups, WAF/CDN (6 months). | ₹4.5 – ₹8.0 |
| **3. Security Audit & Compliance Testing** | CERT-In empaneled VAPT audit, WCAG 2.1 AA accessibility testing, load testing (10k concurrent sessions). | ₹5.0 – ₹9.0 |
| **4. Sandbox / UAT Third-Party Onboarding** | KUA/ASA staging integration engineering, RBI PA/UPI sandbox certification, NIC SMS gateway templates. | ₹4.0 – ₹7.5 |
| **5. Pilot Operations, Training & Field Evaluation** | FPS operator orientation materials (Tamil/English), bilingual helpdesk support (2 agents × 3 months), pilot survey & M&E report. | ₹4.5 – ₹8.5 |
| **Total Indicative Pilot Package** | **Covers full pilot engineering, security audit & 12-week field validation** | **₹40.0 – ₹65.0 Lakhs** |

### 15.2 Indicative Annual Operating Expenditure (Post-Pilot State-Scale — Illustrative 50 Lakh Monthly Active Households)

| Operating Line Item | Assumptions & Cost Drivers | Indicative Annual Estimate (INR Lakhs / Year) |
| --- | --- | --- |
| **MeitY Cloud Compute, Managed MongoDB & Storage** | Auto-scaled stateless API pods + HA MongoDB cluster + S3-compatible archived audit logs & receipts. | ₹24.0 – ₹48.0 |
| **UIDAI Authentication & SMS Notification Charges** | Subject strictly to prevailing UIDAI AUA/ASA & TRAI DLT NIC SMS bulk tariffs; varies directly with OTP/e-KYC volume. | Variable (₹18.0 – ₹45.0 estimated pass-through) |
| **Payment Gateway / UPI Collection Charges** | Zero-MDR expected for UPI / RuPay Debit per DFS policy; zero-payment items (`₹0.00`) incur **zero** PG cost. | Minimal / Policy-Dependent |
| **Ongoing Maintenance, Annual CERT-In Re-Audit & L2/L3 DevOps** | Security patches, new Government Order rule updates, 24×7 monitoring during 1st–15th peak ration cycle. | ₹28.0 – ₹42.0 |
| **Total Indicative Annual OPEX** | *Excludes existing FPS hardware/bandwidth already funded under TPDS* | **₹70.0 – ₹135.0 Lakhs / yr** |

---

## 16. Pilot Implementation Proposal

**Target Territory:** Selected Controlled Pilot Across **Tamil Nadu** (`TN`) — e.g., **2 Urban FPS Clusters (Chennai)** and **2 Rural/Semi-Urban Taluk FPS Clusters (Madurai / Coimbatore)** covering ~2,000–5,000 volunteer ration-card households in parallel ("shadow-plus-opt-in") mode alongside existing TNPDS billing.

### 16.1 12-Week Phased Pilot Schedule

| Phase | Timeline | Key Milestones | Exit / Gate Criteria |
| --- | --- | --- | --- |
| **Phase 1: Governance, Staging & Security Audit** | Weeks 1–3 | Establish Joint Technical Review Group (CSC&PD + NIC/TNeGA observers); deploy staging on MeitY-empaneled cloud; complete CERT-In VAPT + bilingual Tamil PDF support. | Zero critical/high VAPT findings; approved data minimization checklist. |
| **Phase 2: Master Data Sync & FPS Orientation** | Weeks 4–5 | Mirror non-production synthetic/masked card & FPS stock datasets for pilot shops; orient FPS shopkeepers and field officers using Tamil user guides. | Stock sync accuracy validated; 100% pilot FPS operators briefed. |
| **Phase 3: Controlled Volunteer Field Run** | Weeks 6–10 | Enable opt-in beneficiary registration, eligibility preview, pre-booking confirmation, and QR verification at pilot FPS counters alongside mandatory existing e-PoS billing. | Continuous operation across 1 full monthly distribution cycle (days 1–25). |
| **Phase 4: Audit, Citizen Feedback & Evaluation Report** | Weeks 11–12 | Analyze transaction logs, error rates, payment edge cases, accessibility usage (`A+`, High Contrast, Tamil), and grievance turnaround; submit empirical report. | Formal Go / No-Go / Iterate decision by Department of Food & Civil Supplies. |

### 16.2 Quantitative Evaluation Metrics (To Measure During Pilot — Not Pre-Claimed)
- **Usability & Inclusion:** % of pilot orders completed in Tamil vs. English; adoption of `A+` / High Contrast modes; assistance rate required at FPS counters.
- **Technical Reliability:** API uptime during peak days 1–10; inventory discrepancy rate between e-Ration pre-bookings and physical e-PoS stock registers.
- **Process Speed & Transparency:** Average grievance resolution SLA; % of citizens successfully verifying QR codes cleanly without exposing personal details.

---

## 17. Risks and Limitations

### 17.1 Current Prototype Technical Limitations (Transparent Disclosure)
1. **No Live Government Backend Connected:** Card verification, 6-digit Demo OTPs, simulated biometric pass/fail, and payment gateways are internal prototype simulations.
2. **Persistence Mode During Demo:** While MongoDB schemas and indexes are implemented (`server/db/store.ts`), local demonstration environments without `MONGODB_URI` run on a JSON file store (`data/eration-db.json`), and session revocation/rate limiters operate in single-process memory (requiring Redis in multi-node horizontal scaling).
3. **PDF Unicode Font Scope:** Current client PDF generation (`jsPDF`) uses standard Helvetica fonts; English/Latin labels render cleanly, whereas localized Tamil/Devanagari script rendering in downloadable PDFs requires embedding Unicode Noto Sans fonts before state production launch.
4. **No Headless Browser UI Certification Yet:** Responsive views (`375px` mobile to `1440px` desktop) and WCAG attributes were verified statically; automated headless visual regression and assistive screen-reader testing remain pending.

### 17.2 Production Deployment Risks & Mitigations

| Risk | Severity | Practical Mitigation |
| --- | --- | --- |
| **Digital Divide & Smartphone Exclusion** | High | Never mandate web self-service exclusively; maintain physical walk-in e-PoS service and enable assisted FPS/Common Service Centre booking. |
| **Stale Inventory Between Walk-Ins and Online Bookings** | High | Reserve soft-held pre-booking quotas with short expiry windows (e.g., 24h pickup hold) and sync stock every few minutes with state e-PoS central APIs. |
| **UIDAI / NPCI Regulatory Lead Times** | Medium–High | Route Aadhaar auth exclusively through existing state KUA/ASA infrastructure (e.g., TNeGA/NIC) and initiate RBI PA/PG compliance in Week 1. |
| **Peak-Cycle Traffic Spikes (Days 1–5)** | Medium | Stateless horizontal API autoscaling, CDN asset caching, Redis-backed rate limiting & token blacklists, and circuit breakers for downstream gateways. |

---

## 18. Future Development

1. **Bi-Directional TNPDS / NIC e-PoS Sync Adapter:** Standardized webhook/REST bridge synchronizing real-time FPS closing balances and physical counter disbursements with e-Ration online pre-bookings.
2. **Licensed UIDAI VID / Offline e-KYC Module:** Drop-in adapter implementing UIDAI ASA/KUA XML signatures, STQC L1 RD biometric device calls, and masked Aadhaar Data Vault references.
3. **Live NPCI UPI Intent & Treasury Nodal Reconciliation:** Production payment orchestrator with asynchronous signed webhooks, automated timeout recovery, and T+1 treasury ledger reports.
4. **Multilingual PDF/A & Voice/IVRS Channel:** Embed Tamil (`NotoSansTamil`) and Hindi (`NotoSansDevanagari`) TrueType subsets in PDF receipts, plus toll-free IVRS balance & stock inquiries (`1967` extension) for feature-phone beneficiaries.
5. **ONORC Cross-State Portability Ledger:** Full inter-state quota deduction reconciliation so migrant households travelling across configured states draw entitled NFSA quotas seamlessly.

---

## 19. Conclusion

**e-Ration India** demonstrates how modern web engineering, privacy-by-design data masking, server-authoritative quota enforcement, and zero-code multi-state configuration can complement India’s existing Public Distribution System without replacing statutory controls. Starting cleanly with **Tamil Nadu’s** multi-tier card and subsidy model while remaining architecturally ready for other States and Central DFPD oversight, the prototype establishes a tangible foundation for review.

The project team respectfully submits this **Technical Documentation Package** and the accompanying **Government Presentation Deck** for technical inspection, security review, and consideration of a non-binding, closely audited controlled pilot evaluation.
