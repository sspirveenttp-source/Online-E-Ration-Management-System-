# 🇮🇳 e-Ration India
### National Digital Ration Management System

<p align="center">
  <img src="https://img.shields.io/badge/Project-e--Ration%20India-138808?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Platform-Full%20Stack-blue?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Status-Demonstration%20Prototype-orange?style=for-the-badge" />
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" />
</p>

<p align="center">
  <b>A Smart, Transparent and Digital Approach to India's Public Distribution System</b>
</p>

<p align="center">
  🌐 <a href="https://ais-dev-jypltu4yfxihil3krfmqwe-88668727752.asia-southeast1.run.app/#/confirmation"><b>LIVE PROJECT DEMO</b></a>
  &nbsp; | &nbsp;
  💻 <a href="https://github.com/">GitHub Repository</a>
</p>

---

## 🚀 Project Overview

**e-Ration India** is a responsive, full-stack web application designed to demonstrate how India's Public Distribution System (PDS) can be made more accessible, transparent, secure, and digitally manageable.

The platform provides a centralized digital environment where beneficiaries can explore ration entitlements, view available products, manage their carts, simulate payments, access digital receipts, and track transaction history.

The system initially uses **Tamil Nadu (TN)** as its primary demonstration configuration while supporting configurable state-level rules for:

- Tamil Nadu (TN)
- Maharashtra (MH)
- Karnataka (KA)

Instead of hardcoding state-specific business logic, the application stores state configurations and entitlement rules as structured data.

### 🎯 Main Objective

To demonstrate how technology can improve:

- Digital accessibility to ration services.
- Transparency in monthly ration entitlements.
- Secure beneficiary authentication.
- Digital transaction management.
- Inventory and distribution tracking.
- Complaint management and accountability.

---

## 🌐 Live Application

<p align="center">
  <a href="https://ais-dev-jypltu4yfxihil3krfmqwe-88668727752.asia-southeast1.run.app/#/confirmation">
    <img src="https://img.shields.io/badge/OPEN%20LIVE%20APPLICATION-Click%20Here-success?style=for-the-badge&logo=googlechrome&logoColor=white" />
  </a>
</p>

**Live Demo:**  
https://ais-dev-jypltu4yfxihil3krfmqwe-88668727752.asia-southeast1.run.app/#/confirmation

> Note: The application is an independent demonstration prototype and is not connected to any official government ration database or payment gateway.

---

## ✨ Key Features

### 👤 1. Beneficiary Management
- User registration and login.
- OTP-based demonstration verification.
- Identity verification interface.
- Beneficiary dashboard.
- Masked ration card and mobile number display.

### 🪪 2. Digital Ration Card
- Digital ration card representation.
- Beneficiary information management.
- State and district-based configuration.
- Demonstration entitlement information.

### 🛒 3. Ration Product Catalogue
- Browse available ration products.
- View product information and prices.
- Add products to shopping cart.
- Manage cart quantities.
- Monthly entitlement validation.

### 💳 4. Payment Sandbox
- Simulated payment processing.
- Transaction management.
- Payment record generation.
- Transaction confirmation.
- Demonstration-only payment workflow.

### 🧾 5. Digital Receipt System
- PDF receipt generation.
- QR code integration.
- Transaction reference details.
- QR-based receipt verification.
- Explicit DEMONSTRATION RECEIPT markings.

### 📊 6. Administration Console
- Administrative access.
- Beneficiary management.
- Product and inventory management.
- State and district configuration.
- Entitlement rule management.
- Complaint monitoring.
- Audit log management.

### 🌍 7. Multilingual Support

The application supports three demonstration languages:

- 🇬🇧 English
- 🇮🇳 தமிழ் (Tamil)
- 🇮🇳 हिन्दी (Hindi)

---

## 🖥️ Application Preview

Add your actual application screenshots inside the `docs/screenshots/` folder.

| Application Page | Preview |
|---|---|
| Homepage | `docs/screenshots/homepage.png` |
| Login & OTP | `docs/screenshots/login.png` |
| Beneficiary Dashboard | `docs/screenshots/dashboard.png` |
| Product Catalogue | `docs/screenshots/catalogue.png` |
| Payment Sandbox | `docs/screenshots/payment.png` |
| Digital Receipt | `docs/screenshots/receipt.png` |
| Admin Console | `docs/screenshots/admin.png` |

### 📸 Homepage Preview

![e-Ration India Homepage](docs/screenshots/homepage.png)

### 📊 Beneficiary Dashboard

![Beneficiary Dashboard](docs/screenshots/dashboard.png)

### 🛒 Product Catalogue

![Product Catalogue](docs/screenshots/catalogue.png)

### 💳 Payment & Transaction

![Payment Interface](docs/screenshots/payment.png)

### 🧾 Digital QR Receipt

![Digital Receipt](docs/screenshots/receipt.png)

> Replace these example image paths with actual screenshots from your running application. GitHub will display them automatically once the files are uploaded.

---

## 🏗️ System Architecture

The application follows a modular full-stack architecture.

```mermaid
flowchart TD
    A["👤 Beneficiary / Admin"] --> B["React Frontend"]
    B --> C["AppContext"]
    C --> D["Express REST API"]
    D --> E["Authentication & Security"]
    D --> F["Business Logic"]
    F --> G["Document Store"]
    G --> H["Users & Beneficiaries"]
    G --> I["Ration Cards & Entitlements"]
    G --> J["Inventory & Products"]
    G --> K["Orders & Transactions"]
    G --> L["Receipts & Complaints"]
    F --> M["PDF & QR Receipt Generator"]
```

### Application Workflow

1. User registers or logs into the application.
2. Demonstration OTP verification is performed.
3. Beneficiary identity information is displayed.
4. The user explores available ration products.
5. Monthly entitlement rules are validated.
6. The user proceeds through the simulated payment workflow.
7. A demonstration transaction and digital receipt are generated.
8. The receipt can be verified through its QR code.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript |
| Backend | Node.js, Express.js |
| Language | TypeScript |
| Validation | Zod |
| Authentication | Scrypt, HMAC-SHA256 |
| Security | Helmet, Rate Limiting |
| PDF Generation | jsPDF |
| QR Code | qrcode |
| Development Server | Vite |
| Database Layer | Persistent Document Store |
| Optional Database Configuration | MongoDB URI placeholder |
| Routing | Hash-based Routing |
| Internationalization | English, Tamil, Hindi |

---

## 📂 Project Structure

```text
e-ration-india/
│
├── server.ts
│
├── server/
│   ├── db/
│   │   ├── store.ts
│   │   └── seed.ts
│   │
│   ├── security/
│   │   └── auth.ts
│   │
│   └── routes/
│       └── api.ts
│
├── shared/
│   └── types.ts
│
├── src/
│   ├── context/
│   │   └── AppContext.tsx
│   │
│   ├── pages/
│   │   ├── Homepage
│   │   ├── Registration
│   │   ├── Login
│   │   ├── IdentityVerification
│   │   ├── BeneficiaryDashboard
│   │   ├── Catalogue
│   │   ├── Cart
│   │   ├── PaymentSandbox
│   │   ├── TransactionConfirmation
│   │   ├── QRReceiptVerification
│   │   ├── History
│   │   ├── HelpSupport
│   │   └── AdministrationConsole
│   │
│   └── utils/
│       └── pdfReceipt.ts
│
├── docs/
│   └── screenshots/
│
├── .env.example
├── package.json
└── README.md
```

---

## 🗄️ Database Design

The demonstration system contains 14 domain collections.

| Collection | Purpose |
|---|---|
| users | User authentication |
| beneficiaries | Beneficiary information |
| rationCards | Digital ration card records |
| states | State configurations |
| districts | District information |
| products | Ration product catalogue |
| entitlementRules | Monthly entitlement rules |
| inventory | Stock management |
| orders | Order management |
| transactions | Transaction records |
| paymentRecords | Payment simulation records |
| receipts | Digital receipt information |
| complaints | Complaint management |
| auditLogs | System activity tracking |

---

## 🔐 Security Implementation

Security is an important part of the e-Ration India prototype.

Implemented security mechanisms include:

- Scrypt-based password hashing.
- HMAC-SHA256 stateless Bearer token signing.
- Role-based access control.
- Beneficiary and administrator roles.
- Card and mobile number masking.
- Demonstration OTP challenge management.
- Zod request validation.
- API rate limiting.
- Helmet security headers.
- Monthly entitlement enforcement.
- Inventory deduction validation.

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git
- Visual Studio Code (recommended)

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

```bash
cd e-ration-india
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Copy `.env.example` to `.env`.

Configure the following optional environment variables:

```env
SESSION_SECRET=your_custom_secret
ADMIN_PASSCODE=your_admin_passcode
MONGODB_URI=your_mongodb_connection_string
```

**Configuration details:**

- `SESSION_SECRET`: Optional HMAC signing secret. If unset, an ephemeral in-memory cryptographic key is used.
- `ADMIN_PASSCODE`: Optional administrator console passcode.
- `MONGODB_URI`: Optional MongoDB URI placeholder for external database deployment.

### Step 4: Start the Development Server

```bash
npm run dev
```

The development server starts on:

```text
http://localhost:3000
```

### Step 5: Run Type Checking and Production Build

```bash
npm run lint
```

```bash
npm run build
```

---

## 🔗 API Overview

The Express backend exposes REST APIs under the `/api` route.

| Endpoint | Method | Purpose |
|---|---|---|
| `/api` | REST | API router base |
| `/api/sensor-data` | POST | Not applicable to this project |
| `/api/stream` | GET | Not applicable to this project |

The backend also includes routes for authentication, beneficiary management, product management, entitlements, inventory, orders, transactions, receipts, complaints, and administrative operations.

---

## 🚀 Future Enhancements

The following features could extend the prototype:

- AI-powered demand forecasting.
- Smart inventory prediction.
- Advanced fraud detection.
- Real-time distribution analytics.
- Cloud database integration.
- Secure government API integration.
- Mobile application support.
- Accessibility improvements.
- Advanced multilingual voice assistance.
- Data visualization dashboards.

---

## 💡 Project Impact

e-Ration India demonstrates how a traditional public distribution workflow can be represented through a centralized digital application.

The project brings together:

- Full-stack web development.
- Secure authentication.
- Data management.
- Role-based authorization.
- Digital transaction workflows.
- QR-based verification.
- Multilingual user interfaces.
- Configurable multi-state architecture.

It serves as a demonstration of how software engineering can support transparency, accessibility, and digital transformation in public service workflows.

---

## ⚠️ Disclaimer

**Independent Demonstration Project — Not an Official Government Service**

e-Ration India is an independently developed digital ration management prototype created for educational, demonstration, and project evaluation purposes.

This application is not affiliated with, authorized by, or connected to the Government of India, the Department of Food and Public Distribution, or any State Government.

All ration card references, beneficiary details, entitlements, product pricing, OTP codes, transactions, and payment flows are fictional demonstration data.

No real government ration distribution, financial transaction, or beneficiary verification takes place through this application.

---

## 👨‍💻 Developer

**Developed as a Full-Stack Software Engineering Project**

Interested in building technology-driven solutions using:

- Full-Stack Development
- Artificial Intelligence & Machine Learning
- Internet of Things (IoT)
- Cloud Computing
- Secure Web Applications

---

<p align="center">
  <b>🇮🇳 e-Ration India — Building a Digital Vision for Transparent Public Distribution</b>
</p>

<p align="center">
  ⭐ If you find this project interesting, consider starring the repository!
</p>
