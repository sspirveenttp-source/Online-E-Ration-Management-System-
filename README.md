# e-Ration India — National Digital Ration Management System

> **Disclaimer:** Independent proposed digital ration management platform. Not an official government service. All ration card references, entitlements, pricing, OTP codes, and payment flows in this application are fictional demonstration data for prototype evaluation.

## Overview
**e-Ration India** is a responsive full-stack web application designed to demonstrate transparent digital access to Public Distribution System (PDS) workflows. It initializes with **Tamil Nadu (`TN`)** as the primary demonstration configuration while supporting configurable multi-state rules (`TN`, `MH`, `KA`) stored as data rather than hardcoded logic.

## Folder Structure
- `server.ts` — Express full-stack entrypoint with Helmet security headers, `/api` REST router, and Vite middleware.
- `server/db/` — Persistent document store (`store.ts`) and multi-state demonstration seed data (`seed.ts`) covering all 14 domain collections (`users`, `beneficiaries`, `rationCards`, `states`, `districts`, `products`, `entitlementRules`, `inventory`, `orders`, `transactions`, `paymentRecords`, `receipts`, `complaints`, `auditLogs`).
- `server/security/auth.ts` — `scrypt` password hashing, HMAC-SHA256 stateless Bearer token signing, role-based access control (`beneficiary` / `admin`), card/mobile masking, and Demo OTP challenge management.
- `server/routes/api.ts` — Zod-validated REST APIs with rate limiting, monthly entitlement enforcement, inventory deduction, simulated payment sandbox, and admin management routes.
- `shared/types.ts` — Shared TypeScript interfaces across frontend and backend.
- `src/context/AppContext.tsx` — In-memory session management, hash routing, i18n (`EN` / `தமிழ்` / `हिन्दी`), and cart state.
- `src/pages/` — Modular views for Homepage, Registration, Login/OTP, Identity Verification, Beneficiary Dashboard, Catalogue & Cart, Payment Sandbox, Transaction Confirmation, QR Receipt Verification, History, Help & Support, and Administration Console.
- `src/utils/pdfReceipt.ts` — A4 PDF receipt generator using `jsPDF` and `qrcode` with explicit `DEMONSTRATION RECEIPT` markings.

## Local Setup & Scripts
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` if you want to configure custom secrets:
   - `SESSION_SECRET`: Optional HMAC signing secret (falls back to an ephemeral cryptographic key in memory if unset).
   - `ADMIN_PASSCODE`: Optional administrator console passcode (if unset, use the first-run setup form in the Admin Console).
   - `MONGODB_URI`: Optional MongoDB URI placeholder for external database deployment.
3. Start development server on port `3000`:
   ```bash
   npm run dev
   ```
4. Type-check and build production bundle:
   ```bash
   npm run lint
   npm run build
   ```
