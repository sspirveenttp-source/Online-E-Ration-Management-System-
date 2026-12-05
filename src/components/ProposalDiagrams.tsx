import React from 'react';

export type DiagramKind = 'workflow' | 'architecture' | 'database' | 'multistate';

const WorkflowSvg: React.FC = () => (
  <svg
    viewBox="0 0 920 330"
    role="img"
    aria-label="Beneficiary end-to-end workflow and dual settlement branching diagram"
    className="w-full h-auto min-w-[680px]"
  >
    <defs>
      <marker id="arrowNavy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#0F2747" />
      </marker>
      <marker id="arrowGreen" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#14532D" />
      </marker>
      <marker id="arrowAmber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#B45309" />
      </marker>
    </defs>

    <rect x="0" y="0" width="920" height="330" rx="8" fill="#F8FAFC" stroke="#E2E8F0" />

    {/* Top Stage Sequence */}
    <rect x="20" y="26" width="160" height="74" rx="6" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.5" />
    <text x="100" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F2747">1. Registration &amp; OTP</text>
    <text x="100" y="65" textAnchor="middle" fontSize="9.5" fill="#475569">Demo OTP Required</text>
    <text x="100" y="80" textAnchor="middle" fontSize="9.5" fill="#475569">Session JWT (JTI)</text>

    <line x1="180" y1="63" x2="206" y2="63" stroke="#0F2747" strokeWidth="1.5" markerEnd="url(#arrowNavy)" />

    <rect x="210" y="26" width="175" height="74" rx="6" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.5" />
    <text x="297" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F2747">2. Identity Verification</text>
    <text x="297" y="65" textAnchor="middle" fontSize="9.5" fill="#475569">Card Scan + Demo OTP</text>
    <text x="297" y="80" textAnchor="middle" fontSize="9.5" fill="#475569">Simulated Biometric Gate</text>

    <line x1="385" y1="63" x2="411" y2="63" stroke="#0F2747" strokeWidth="1.5" markerEnd="url(#arrowNavy)" />

    <rect x="415" y="26" width="195" height="74" rx="6" fill="#FFFFFF" stroke="#14532D" strokeWidth="1.5" />
    <text x="512" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#14532D">3. Multi-State Eligibility</text>
    <text x="512" y="65" textAnchor="middle" fontSize="9.5" fill="#475569">State Rules + Family Size</text>
    <text x="512" y="80" textAnchor="middle" fontSize="9.5" fill="#475569">- Claimed Monthly Balance</text>

    <line x1="610" y1="63" x2="636" y2="63" stroke="#0F2747" strokeWidth="1.5" markerEnd="url(#arrowNavy)" />

    <rect x="640" y="26" width="260" height="74" rx="6" fill="#0F2747" />
    <text x="770" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">4. Server Cart &amp; Quota Validation</text>
    <text x="770" y="65" textAnchor="middle" fontSize="9.5" fill="#CBD5E1">Rejects Tampering (.strict), Over-Quota</text>
    <text x="770" y="80" textAnchor="middle" fontSize="9.5" fill="#CBD5E1">(400), Invalid Steps &amp; Stock Shortage (409)</text>

    {/* Branching down to Settlement */}
    <path d="M 770 100 L 770 124 L 245 124 L 245 148" fill="none" stroke="#14532D" strokeWidth="1.6" markerEnd="url(#arrowGreen)" />
    <path d="M 770 100 L 770 148" fill="none" stroke="#B45309" strokeWidth="1.6" markerEnd="url(#arrowAmber)" />

    {/* Branch A: Zero Payment */}
    <rect x="30" y="152" width="415" height="84" rx="6" fill="#ECFDF5" stroke="#15803D" strokeWidth="1.5" />
    <text x="237" y="173" textAnchor="middle" fontSize="11" fontWeight="700" fill="#14532D">Branch A: Total Payable == INR 0.00 (Free Entitlements)</text>
    <text x="237" y="191" textAnchor="middle" fontSize="9.5" fill="#1E293B">POST /api/orders/confirm-zero-payment (Bypasses Paid Gateway)</text>
    <text x="237" y="207" textAnchor="middle" fontSize="9.5" fill="#1E293B">4s Duplicate Lock · Atomic District Stock Deduction · Immediate Confirmation</text>
    <text x="237" y="223" textAnchor="middle" fontSize="9" fontWeight="600" fill="#15803D">Zero MDR / Gateway Convenience Fees</text>

    {/* Branch B: Paid Gateway Sandbox */}
    <rect x="475" y="152" width="425" height="84" rx="6" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.5" />
    <text x="687" y="173" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400E">Branch B: Total Payable &gt; INR 0.00 (Subsidized Staples)</text>
    <text x="687" y="191" textAnchor="middle" fontSize="9.5" fill="#1E293B">Step 1: POST /api/payments/initiate (UPI / Card Token / Net Banking)</text>
    <text x="687" y="207" textAnchor="middle" fontSize="9.5" fill="#1E293B">Step 2: POST /api/payments/verify (Signed Token · 15m TTL · No Replay)</text>
    <text x="687" y="223" textAnchor="middle" fontSize="9" fontWeight="600" fill="#B45309">Fail (402) / Cancel = Stock Untouched · Success = Atomic Deduction</text>

    {/* Final Shared Step */}
    <path d="M 237 236 L 237 258 L 460 258 L 460 268" fill="none" stroke="#14532D" strokeWidth="1.5" markerEnd="url(#arrowNavy)" />
    <path d="M 687 236 L 687 258 L 460 258 L 460 268" fill="none" stroke="#B45309" strokeWidth="1.5" markerEnd="url(#arrowNavy)" />

    <rect x="135" y="272" width="650" height="44" rx="6" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.5" />
    <text x="460" y="291" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F2747">5. Confirmation, A4 PDF QR Receipt &amp; Privacy-Safe Public Verification</text>
    <text x="460" y="306" textAnchor="middle" fontSize="9.5" fill="#475569">GET /api/receipts/verify/:code strips internal DB IDs &amp; raw PII · Persisted in Owned Transaction History</text>
  </svg>
);

const ArchitectureSvg: React.FC = () => (
  <svg
    viewBox="0 0 920 395"
    role="img"
    aria-label="Four-tier modular system architecture and future government integration boundary"
    className="w-full h-auto min-w-[680px]"
  >
    <rect x="0" y="0" width="920" height="395" rx="8" fill="#F8FAFC" stroke="#E2E8F0" />

    {/* Tier 1 */}
    <rect x="24" y="18" width="872" height="70" rx="6" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.5" />
    <text x="42" y="39" fontSize="11" fontWeight="700" fill="#0F2747">TIER 1 · CLIENT PRESENTATION &amp; ACCESSIBILITY LAYER (React 19, TypeScript, Tailwind v4)</text>
    <rect x="42" y="48" width="202" height="28" rx="4" fill="#F1F5F9" stroke="#CBD5E1" />
    <text x="143" y="66" textAnchor="middle" fontSize="9.5" fill="#0F2747">Public Portal &amp; Proposal Viewer</text>
    <rect x="256" y="48" width="202" height="28" rx="4" fill="#F1F5F9" stroke="#CBD5E1" />
    <text x="357" y="66" textAnchor="middle" fontSize="9.5" fill="#0F2747">Beneficiary Dashboard &amp; Cart</text>
    <rect x="470" y="48" width="202" height="28" rx="4" fill="#F1F5F9" stroke="#CBD5E1" />
    <text x="571" y="66" textAnchor="middle" fontSize="9.5" fill="#0F2747">A4 PDF + QR Renderer (jsPDF)</text>
    <rect x="684" y="48" width="194" height="28" rx="4" fill="#F1F5F9" stroke="#CBD5E1" />
    <text x="781" y="66" textAnchor="middle" fontSize="9.5" fill="#0F2747">EN / தமிழ் / हिन्दी + A+ / Contrast</text>

    {/* Arrow */}
    <line x1="460" y1="88" x2="460" y2="108" stroke="#0F2747" strokeWidth="1.5" />
    <polygon points="455,104 465,104 460,111" fill="#0F2747" />

    {/* Tier 2 */}
    <rect x="24" y="112" width="872" height="64" rx="6" fill="#0F2747" />
    <text x="42" y="133" fontSize="11" fontWeight="700" fill="#FFFFFF">TIER 2 · EDGE SECURITY &amp; API GATEWAY (Express 4, Helmet, Rate Limiting, Zod .strict())</text>
    <text x="42" y="153" fontSize="9.5" fill="#E2E8F0">HMAC-SHA256 Token + JTI Logout Revocation · Active Account Check · Role RBAC (beneficiary vs. admin) · PII Response Sanitization</text>

    {/* Arrow */}
    <line x1="460" y1="176" x2="460" y2="196" stroke="#0F2747" strokeWidth="1.5" />
    <polygon points="455,192 465,192 460,199" fill="#0F2747" />

    {/* Tier 3 */}
    <rect x="24" y="200" width="872" height="72" rx="6" fill="#FFFFFF" stroke="#14532D" strokeWidth="1.5" />
    <text x="42" y="221" fontSize="11" fontWeight="700" fill="#14532D">TIER 3 · MULTI-STATE DOMAIN SERVICES &amp; LEDGER ENGINE</text>
    <rect x="42" y="230" width="196" height="30" rx="4" fill="#ECFDF5" stroke="#BBF7D0" />
    <text x="140" y="249" textAnchor="middle" fontSize="9.5" fill="#14532D">Multi-State Rule Resolver</text>
    <rect x="252" y="230" width="196" height="30" rx="4" fill="#ECFDF5" stroke="#BBF7D0" />
    <text x="350" y="249" textAnchor="middle" fontSize="9.5" fill="#14532D">Quota &amp; Subsidy Calculator</text>
    <rect x="462" y="230" width="204" height="30" rx="4" fill="#ECFDF5" stroke="#BBF7D0" />
    <text x="564" y="249" textAnchor="middle" fontSize="9.5" fill="#14532D">Dual Payment State Machine</text>
    <rect x="680" y="230" width="198" height="30" rx="4" fill="#ECFDF5" stroke="#BBF7D0" />
    <text x="779" y="249" textAnchor="middle" fontSize="9.5" fill="#14532D">Immutable Admin Audit Logger</text>

    {/* Split Arrows */}
    <line x1="250" y1="272" x2="250" y2="294" stroke="#0F2747" strokeWidth="1.5" />
    <polygon points="245,290 255,290 250,297" fill="#0F2747" />
    <line x1="670" y1="272" x2="670" y2="294" stroke="#B45309" strokeWidth="1.5" strokeDasharray="4 3" />
    <polygon points="665,290 675,290 670,297" fill="#B45309" />

    {/* Tier 4A: Active Persistence */}
    <rect x="24" y="298" width="424" height="78" rx="6" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.5" />
    <text x="42" y="319" fontSize="11" fontWeight="700" fill="#0F2747">TIER 4A · ACTIVE PERSISTENCE (MongoDB / JSON Fallback)</text>
    <text x="42" y="338" fontSize="9.5" fill="#475569">18 Indexed Collections · Ownership Keys (userId, beneficiaryId)</text>
    <text x="42" y="355" fontSize="9.5" fill="#475569">Salted scrypt Hashes · Masked Card &amp; Mobile Fields Only</text>

    {/* Tier 4B: Future Integrations */}
    <rect x="468" y="298" width="428" height="78" rx="6" fill="#FFFBEB" stroke="#D97706" strokeDasharray="5 3" strokeWidth="1.5" />
    <text x="486" y="319" fontSize="11" fontWeight="700" fill="#92400E">TIER 4B · FUTURE STATUTORY ADAPTERS (Not Active in Demo)</text>
    <text x="486" y="338" fontSize="9.5" fill="#78350F">UIDAI Licensed AUA/KUA (VID + STQC L1) · TNPDS / NIC e-PoS Sync</text>
    <text x="486" y="355" fontSize="9.5" fill="#78350F">RBI Payment Aggregator / NPCI UPI Webhooks · NIC DLT SMS</text>
  </svg>
);

const DatabaseSvg: React.FC = () => (
  <svg
    viewBox="0 0 920 275"
    role="img"
    aria-label="18-collection MongoDB database groups and ownership isolation diagram"
    className="w-full h-auto min-w-[680px]"
  >
    <rect x="0" y="0" width="920" height="275" rx="8" fill="#F8FAFC" stroke="#E2E8F0" />

    {/* Group 1: Multi-State Config */}
    <rect x="20" y="20" width="280" height="235" rx="6" fill="#FFFFFF" stroke="#14532D" strokeWidth="1.5" />
    <rect x="20" y="20" width="280" height="34" rx="6" fill="#14532D" />
    <text x="160" y="42" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">Configuration &amp; Rules (9)</text>
    <text x="36" y="76" fontSize="10" fontWeight="600" fill="#0F2747">• centralConfigs &amp; languageConfigs</text>
    <text x="36" y="96" fontSize="10" fontWeight="600" fill="#0F2747">• states (code unique) &amp; cardCategories</text>
    <text x="36" y="116" fontSize="10" fontWeight="600" fill="#0F2747">• districts (code unique, stateCode)</text>
    <text x="36" y="136" fontSize="10" fontWeight="600" fill="#0F2747">• products &amp; stateCatalogs (unique pair)</text>
    <text x="36" y="156" fontSize="10" fontWeight="600" fill="#0F2747">• entitlementRules (quota, bonus, ₹)</text>
    <text x="36" y="176" fontSize="10" fontWeight="600" fill="#0F2747">• inventory (state + district stock)</text>
    <text x="36" y="196" fontSize="10" fontWeight="600" fill="#0F2747">• stateNotifications (state/dist/cat)</text>
    <text x="36" y="232" fontSize="9" fill="#475569">Editable by Admin RBAC with Audit Trail</text>

    {/* Group 2: Identity Masters */}
    <rect x="320" y="20" width="280" height="235" rx="6" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.5" />
    <rect x="320" y="20" width="280" height="34" rx="6" fill="#0F2747" />
    <text x="460" y="42" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">Identity &amp; Card Masters (3)</text>
    <text x="336" y="78" fontSize="10" fontWeight="700" fill="#0F2747">users</text>
    <text x="336" y="94" fontSize="9.5" fill="#475569">unique mobile · scrypt salt:hash · role</text>
    <line x1="336" y1="108" x2="584" y2="108" stroke="#E2E8F0" />
    <text x="336" y="128" fontSize="10" fontWeight="700" fill="#0F2747">beneficiaries (1:1 userId)</text>
    <text x="336" y="144" fontSize="9.5" fill="#475569">unique rationCardRef · state/dist/cat</text>
    <text x="336" y="158" fontSize="9.5" fill="#475569">familySize · verificationStatus</text>
    <line x1="336" y1="172" x2="584" y2="172" stroke="#E2E8F0" />
    <text x="336" y="192" fontSize="10" fontWeight="700" fill="#0F2747">rationCards</text>
    <text x="336" y="208" fontSize="9.5" fill="#475569">maskedCardRef · headOfFamily · status</text>
    <text x="336" y="234" fontSize="9" fill="#14532D" fontWeight="600">Sanitized Before Serialization</text>

    {/* Group 3: Transactional Ledgers */}
    <rect x="620" y="20" width="280" height="235" rx="6" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.5" />
    <rect x="620" y="20" width="280" height="34" rx="6" fill="#B45309" />
    <text x="760" y="42" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">Isolated Ledgers &amp; Audit (6)</text>
    <text x="636" y="76" fontSize="10" fontWeight="600" fill="#0F2747">• orders (userId, benId, billingMonth)</text>
    <text x="636" y="96" fontSize="10" fontWeight="600" fill="#0F2747">• transactions (userId, benId, createdAt)</text>
    <text x="636" y="116" fontSize="10" fontWeight="600" fill="#0F2747">• paymentRecords (txId, benId, status)</text>
    <text x="636" y="136" fontSize="10" fontWeight="600" fill="#0F2747">• receipts (benId, verificationCode)</text>
    <text x="636" y="156" fontSize="10" fontWeight="600" fill="#0F2747">• complaints (userId, benId, status)</text>
    <text x="636" y="176" fontSize="10" fontWeight="600" fill="#0F2747">• auditLogs (actorId, role, action)</text>
    <text x="636" y="216" fontSize="9.5" fill="#92400E" fontWeight="600">Compound Isolation Index:</text>
    <text x="636" y="232" fontSize="9" fontFamily="monospace" fill="#475569">{'{ userId: 1, beneficiaryId: 1 }'}</text>
  </svg>
);

const MultiStateSvg: React.FC = () => (
  <svg
    viewBox="0 0 920 250"
    role="img"
    aria-label="Multi-state configuration hierarchy from Central policy to State and District customizations"
    className="w-full h-auto min-w-[680px]"
  >
    <rect x="0" y="0" width="920" height="250" rx="8" fill="#F8FAFC" stroke="#E2E8F0" />

    <rect x="140" y="18" width="640" height="54" rx="6" fill="#0F2747" />
    <text x="460" y="39" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">CENTRAL DFPD POLICY LAYER (centralConfigs &amp; languageConfigs)</text>
    <text x="460" y="57" textAnchor="middle" fontSize="9.5" fill="#E2E8F0">Platform Identity · Max Family Cap (1–25) · Zero-Payment Flag · Verification-Before-Order Gate · Billing Cycle Override</text>

    <line x1="460" y1="72" x2="460" y2="92" stroke="#0F2747" strokeWidth="1.5" />
    <line x1="165" y1="92" x2="755" y2="92" stroke="#0F2747" strokeWidth="1.5" />
    <line x1="165" y1="92" x2="165" y2="112" stroke="#0F2747" strokeWidth="1.5" />
    <line x1="460" y1="92" x2="460" y2="112" stroke="#0F2747" strokeWidth="1.5" />
    <line x1="755" y1="92" x2="755" y2="112" stroke="#0F2747" strokeWidth="1.5" />

    <rect x="25" y="112" width="280" height="118" rx="6" fill="#FFFFFF" stroke="#14532D" strokeWidth="1.8" />
    <text x="165" y="133" textAnchor="middle" fontSize="11" fontWeight="700" fill="#14532D">TAMIL NADU (TN · Pilot Baseline)</text>
    <text x="40" y="153" fontSize="9.5" fill="#334155">Categories: PHH, AAY, NPHH, NPHH-S</text>
    <text x="40" y="170" fontSize="9.5" fill="#334155">Rules: ₹0.00 Rice + Subsidized Staples</text>
    <text x="40" y="187" fontSize="9.5" fill="#334155">Languages: தமிழ் (TA) / English (EN)</text>
    <text x="40" y="204" fontSize="9.5" fill="#334155">5 Sample Districts &amp; Local Catalogs</text>

    <rect x="320" y="112" width="280" height="118" rx="6" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.5" />
    <text x="460" y="133" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F2747">MAHARASHTRA &amp; KARNATAKA</text>
    <text x="335" y="153" fontSize="9.5" fill="#334155">Pre-Seeded Multi-State Reference</text>
    <text x="335" y="170" fontSize="9.5" fill="#334155">Distinct Card Tiers &amp; Wheat/Ragi Mix</text>
    <text x="335" y="187" fontSize="9.5" fill="#334155">State-Specific Market/Subsidy Rates</text>
    <text x="335" y="204" fontSize="9.5" fill="#334155">Separate District Stock &amp; Alerts</text>

    <rect x="615" y="112" width="280" height="118" rx="6" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.5" />
    <text x="755" y="133" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400E">NEW STATES (Zero Code Change)</text>
    <text x="630" y="153" fontSize="9.5" fill="#78350F">Created Live via Admin Console:</text>
    <text x="630" y="170" fontSize="9.5" fill="#78350F">• State Code + Custom Categories</text>
    <text x="630" y="187" fontSize="9.5" fill="#78350F">• Auto-Seeded Catalog &amp; Local Names</text>
    <text x="630" y="204" fontSize="9.5" fill="#78350F">• District Stock &amp; Quota Formulae</text>
  </svg>
);

export const ProposalDiagram: React.FC<{ kind: DiagramKind; caption?: string }> = ({ kind, caption }) => {
  return (
    <figure className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3 print:break-inside-avoid">
      <div className="overflow-x-auto">
        {kind === 'workflow' && <WorkflowSvg />}
        {kind === 'architecture' && <ArchitectureSvg />}
        {kind === 'database' && <DatabaseSvg />}
        {kind === 'multistate' && <MultiStateSvg />}
      </div>
      {caption && (
        <figcaption className="text-xs text-slate-500 border-t border-slate-100 pt-2">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};
