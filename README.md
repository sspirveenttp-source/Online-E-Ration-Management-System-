Rate limiting on API routes
🧾 Receipts	Explicit DEMONSTRATION RECEIPT markings
🌐 Multi-State & Multi-Language
<div align="center">
State	Code	Status
🟢 Tamil Nadu	TN	Primary demo configuration
🟢 Maharashtra	MH	Supported via data rules
🟢 Karnataka	KA	Supported via data rules
Language	Label
English	EN
Tamil	தமிழ்
Hindi	हिन्दी
</div>
Entitlement rules, products, and pricing live in the data layer, so adding a new state means adding data — not changing code.
⚙️ Local Setup & Scripts
Prerequisites: Node.js 18+ and npm.
1. Install dependencies
bash
npm install
2. (Optional) Configure environment
bash
cp .env.example .env
3. Start the development server on port 3000
bash
npm run dev
Then open http://localhost:3000.
4. Type-check and build the production bundle
bash
npm run lint
npm run build
🔑 Environment Variables
Variable	Required	Description
SESSION_SECRET	❌	HMAC signing secret. Falls back to an ephemeral in-memory cryptographic key if unset
ADMIN_PASSCODE	❌	Admin console passcode. If unset, use the first-run setup form in the Admin Console
MONGODB_URI	❌	Optional MongoDB URI placeholder for external database deployment
🗺️ Roadmap
[x] Multi-state rules as data (TN, MH, KA)
[x] Demo OTP login & identity verification
[x] Payment sandbox & QR receipts
[x] Admin console with audit logs
[x] English / தமிழ் / हिन्दी
[ ] Full MongoDB adapter
[ ] Offline-friendly PWA mode
[ ] Voice-assisted navigation for accessibility
[ ] More states and regional languages
[ ] Automated test suite & CI
🤝 Contributing
Contributions, issues, and ideas are welcome.
Fork the repository
Create a branch: git checkout -b feature/your-feature
Commit: git commit -m "Add your feature"
Push: git push origin feature/your-feature
Open a Pull Request
<div align="center">
Made with ❤️ for transparent public service delivery in India
Independent prototype · Not affiliated with any government body · Fictional demonstration data only
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:f59e0b,50:15803d,100:0f766e&height=120&section=footer" alt="footer" width="100%"/> </div>
