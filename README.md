# WarranTrack — Smart Digital Warranty & After-Sales Service Platform
### Final Year University Project | Full-Stack Web Application

---

## 📖 1. Project Abstract & Motivation

In traditional retail and consumer commerce, warranty management relies heavily on paper receipts, physical warranty cards, and manual claims handling. This conventional model suffers from critical pain points:
- **Receipt Degradation & Loss**: Thermal paper receipts fade over time or get misplaced, leading to rejected valid warranty claims.
- **Fraud & Falsification**: Physical documents are susceptible to forgery and date tampering.
- **Dispute Inefficiencies**: Retailers and service centers face high administrative friction verifying authentic purchase dates, serial numbers, and policy snapshots.
- **Privacy Risks**: Traditional receipts expose full customer phone numbers, addresses, and payment details to anyone inspecting the document.

**WarranTrack** resolves these challenges by introducing a centralized, multi-tenant digital warranty platform. Built with **Spring Boot 3.2.5** and **React 18**, it enables authorized retailers to register sales and POS transactions with instant stock deduction, generate tamper-resistant digital warranty cards with dynamic QR verification codes, and manage an auditable, state-machine-driven claim lifecycle. Customers access a unified wallet of all their warranties across multiple participating merchants through a single global account, assisted by an agentic AI chatbot, secondary email purchase linking, and automated expiration reminders.

---

## 🏛️ 2. System Architecture & Design Patterns

The platform implements a clean, layered monolithic architecture following industry-standard design patterns, containerized with Docker and automated via GitHub Actions CI/CD:

```
WarranTrack/
├── .github/workflows/
│   └── ci-cd.yml                          # GitHub Actions CI/CD (Tests, Lint, Build, ECR, EC2)
├── backend/                               # Spring Boot 3.2.5 (Java 17)
│   ├── Dockerfile                         # Multi-stage Maven + Temurin 17 JRE image
│   ├── .env.example                       # Environment variable template
│   ├── pom.xml                            # Maven dependencies (Web, MongoDB, Security, Mail, JWT, Selenium 4)
│   └── src/
│       ├── main/
│       │   ├── java/com/warrantrack/
│       │   │   ├── config/                # SecurityConfig, DataInitializer
│       │   │   ├── controller/            # RESTful API Endpoints (/api/*)
│       │   │   ├── dto/                   # Request & Response Data Transfer Objects
│       │   │   ├── exception/             # Centralized GlobalExceptionHandler
│       │   │   ├── model/                 # MongoDB Document Entities & Enums
│       │   │   ├── repository/            # Spring Data MongoDB Repositories
│       │   │   ├── security/              # JWT Token Provider, Filters, UserPrincipal
│       │   │   ├── service/               # Business Logic, FSM, AI Chatbot, Email & Cloud Storage
│       │   │   └── util/                  # DateCalculator, EmailNormalizer, OtpUtil
│       │   └── resources/
│       │       ├── application.yml        # Core Spring & Integration Configuration
│       │       └── application-e2e.yml    # E2E Test Profile Configuration
│       └── test/java/com/warrantrack/
│           ├── controller/                # Controller Security Tests
│           ├── service/                   # Unit Tests (Billing, Claims, Auth, Chatbot, Linking, etc.)
│           ├── util/                      # Utility Tests
│           └── e2e/                       # Selenium 4 Page Object Model (POM) E2E Suite
│
├── frontend/                              # React 18 + TypeScript (Vite 6 + Tailwind CSS v4)
│   ├── Dockerfile                         # Multi-stage Node 20 build + Nginx 1.27 runtime
│   ├── nginx.conf                         # Reverse proxy (/api) & SPA routing
│   ├── package.json                       # Vitest, oxlint, Axios, Lucide, QRCode.react
│   └── src/
│       ├── api/                           # Centralized Axios Client & JWT Interceptor
│       ├── components/                    # Layout, Navbar, Sidebar, ChatbotWidget, InvoiceReceipt, ThemeToggle
│       ├── context/                       # AuthContext, NotificationContext, ThemeContext
│       ├── pages/
│       │   ├── admin/                     # Dashboard, Retailer Applications, Customers, Platform Claims, Audit Logs
│       │   ├── auth/                      # Login, Registration, OTP Verification, Password Reset
│       │   ├── customer/                  # Dashboard, Warranties, Find & Link Purchases, Submit Claim, Claims, Profile, Notifications
│       │   ├── public/                    # Landing Page, Public QR Verification View
│       │   └── retailer/                  # POS Billing, Bills, Products, Purchases, Claims & Service, Profile
│       ├── types/                         # TypeScript Domain Interfaces & Enums
│       └── utils/                         # Helpers & Vitest Unit Tests
│
├── docker-compose.yml                     # Local/Dev multi-container orchestration (with optional local MongoDB profile)
├── docker-compose.prod.yml                # Production deployment stack (AWS ECR images)
├── SELENIUM_TESTS.md                      # Detailed guide for running Selenium 4 E2E tests
└── DESIGN.md                              # UI/UX & visual design system documentation
```

### Applied Software Design Patterns & Integrations:
1. **Layered Architecture (Separation of Concerns)**: Clear boundaries between Presentation (Controllers), Business Logic (Services), Data Access (Repositories), and Persistence (MongoDB).
2. **Stateless Authentication (JWT + Spring Security)**: Token-based authentication using cryptographically signed HMAC-SHA256 tokens (`jjwt`).
3. **Finite State Machine (FSM)**: Deterministic lifecycle management for warranty claims preventing invalid state transitions.
4. **Data Transfer Object (DTO) Pattern**: Decouples internal database entities from external client API contracts to prevent mass assignment vulnerabilities.
5. **Observer / Scheduled Polling**: Proactive daily cron jobs (`WarrantyReminderScheduler`) for warranty expiration alerts alongside client-side notification polling.
6. **Data Masking & Privacy Shielding**: Sensitive purchase details (serial numbers, invoice IDs) are shielded until email ownership is proven via OTP.
7. **Agentic Tool Calling (AI Chatbot)**: `ChatbotService` and `ChatToolExecutor` integrate Groq's OpenAI-compatible Chat Completions API with strict role-based access control (RBAC) to execute real platform actions.
8. **Cloud Media Storage with Local Fallback**: `EvidenceStorageService` uploads claim defect evidence to Cloudinary when configured, automatically falling back to local filesystem storage during development.

---

## 👥 3. User Roles & Functional Modules

### 🛡️ Module 1: System Administrator
- **Secure Bootstrapping**: Default admin account (`admin@warrantrack.com`) is provisioned on startup via `DataInitializer` using the `INITIAL_ADMIN_PASSWORD` environment variable.
- **Merchant Verification (KYC)**: Inspect retailer business details (Tax Registration Number, business email, physical address) and approve, reject (with mandatory reason), or suspend merchant accounts.
- **Customer & Platform Claim Oversight**: Manage customer account statuses (`/admin/customers`) and monitor platform-wide warranty claims (`/admin/claims`).
- **Platform Analytics**: Real-time aggregated metrics across total merchants, customers, catalog inventory, issued warranties, and platform claim volume.
- **Audit Logging**: Sensitive administrative and linking actions are recorded in the `auditLogs` collection and viewable at `/admin/audit-logs`.

### 🏪 Module 2: Retailer & Point-of-Sale (POS)
- **Merchant Onboarding**: Retailers register their business and remain in `PENDING` review until approved by an administrator.
- **Product Catalog Management** (`/retailer/products`): Define products with selling prices, current stock inventory, warranty duration (in Days, Months, or Years), and terms.
- **POS Billing & Checkout Terminal** (`/retailer/pos`):
  - Ring up multi-item orders supporting both warranty and non-warranty catalog goods, with customer lookup (`CustomerLookupInput`).
  - Automatic stock validation preventing sales of out-of-stock items.
  - Real-time tax, discount, and subtotal calculation.
  - Automatically provisions `Purchase` and active `Warranty` records within an atomic database transaction.
  - Generates official invoices (`/retailer/bills`) with printable, responsive receipts (`InvoiceReceipt`) and embedded digital warranty QR passports.
- **Purchase Ledger & After-Sales Service Desk** (`/retailer/purchases`, `/retailer/claims`):
  - Review customer defect submissions and uploaded photo evidence (`ImagePreviewModal`).
  - Start review, request additional details, or issue formal decisions (Approve for `REPAIR` or `REPLACEMENT`, or Reject with reason).
  - Add progress service updates (`IN_PROGRESS`) and finalize with completion notes (`COMPLETED`).

### 👤 Module 3: Customer Portal
- **Single Global Account**: One login across all participating merchants, with dark/light theme support (`ThemeToggle`).
- **Find & Link Purchases / Secondary Emails** (`/customer/find-purchases`, `/customer/claim-purchase`):
  - When retailers record a customer email at checkout, unverified purchases appear with sensitive details masked until email ownership is verified.
  - Customers can also link **secondary/alternative email addresses** via a **single-use, 6-digit OTP (5-minute expiry)** to discover and claim historical purchases made under other emails.
- **Digital Warranty Wallet** (`/customer/warranties`):
  - Displays dynamic warranty cards with visual validity progress bars and remaining days countdown.
  - Includes a printable official **Digital Warranty Certificate** and dynamic QR modal.
- **Claim Submission, Tracking & Notifications** (`/customer/submit-claim`, `/customer/claims`, `/notifications`):
  - Submit defect claims with image/file evidence directly on active warranties (inclusive expiry check).
  - Reply to `ADDITIONAL_INFO_REQUIRED` requests or cancel pending claims while in review.
  - Rate completed repairs/replacements and provide merchant service feedback.

### 🤖 Module 4: Agentic AI Assistant (`ChatbotWidget`)
- Accessible across public and authenticated views via `POST /api/chat`.
- Powered by Groq (`llama-3.3-70b-versatile` by default) with native tool calling (`ChatToolExecutor`) to answer questions, look up warranties/claims/products, guide navigation (`UiActionDto`), and execute role-authorized workflows.

### 🌐 Module 5: Public QR Verification
- **URL**: `/verify/:qrToken`
- Allows service technicians or third-party buyers to scan a warranty's QR code and verify product authenticity, coverage validity dates, and authorized issuing merchant **without exposing the customer's personal contact information or internal database IDs**.

---

## ⚙️ 4. Finite State Machine (Claim Lifecycle)

Warranty claims strictly enforce a deterministic finite state machine implemented in `ClaimService.java`:

```
               ┌─────────────┐
               │  SUBMITTED  │
               └──────┬──────┘
                      │
            ┌─────────┴─────────┐
            │                   │
            ▼                   ▼
    ┌──────────────┐     ┌─────────────┐
    │ UNDER_REVIEW │     │  CANCELLED  │
    └───────┬──────┘     └─────────────┘
            │
    ┌───────┼──────────────────────────────┐
    │       │                              │
    ▼       ▼                              ▼
┌───────┐ ┌──────────────────────────┐ ┌──────────┐
│REJECTED│ │ ADDITIONAL_INFO_REQUIRED │ │ APPROVED │
└───────┘ └─────────────┬────────────┘ └────┬─────┘
                        │                   │
                        ▼ (Customer replies)│
                 [UNDER_REVIEW]             │
                                            ▼
                                     ┌─────────────┐
                                     │ IN_PROGRESS │
                                     └──────┬──────┘
                                            │
                                            ▼
                                     ┌─────────────┐
                                     │  COMPLETED  │
                                     └─────────────┘
```

**Transition Rules**:
- `SUBMITTED` &rarr; `UNDER_REVIEW` or `CANCELLED`
- `UNDER_REVIEW` &rarr; `APPROVED`, `REJECTED`, `ADDITIONAL_INFO_REQUIRED`, or `CANCELLED`
- `ADDITIONAL_INFO_REQUIRED` &rarr; `UNDER_REVIEW` (when customer submits requested evidence)
- `APPROVED` &rarr; `IN_PROGRESS` or `COMPLETED`
- `IN_PROGRESS` &rarr; `COMPLETED`

---

## 🗄️ 5. Database Schema & Collections

| Collection | Key Fields | Purpose |
| :--- | :--- | :--- |
| **`users`** | `name`, `email`, `emailNormalized` (unique), `secondaryEmails[]`, `passwordHash`, `role`, `emailVerified`, `accountStatus` | System user credentials, identity, linked secondary emails, and role access control |
| **`retailers`** | `userId` (unique), `businessName`, `registrationNumber`, `approvalStatus`, `contactEmail`, `address` | Merchant profiles and KYC approval status |
| **`products`** | `retailerId`, `name`, `brand`, `model`, `warrantyDuration`, `warrantyUnit`, `stockQuantity`, `price` | Retail product catalog and inventory levels |
| **`purchases`** | `retailerId`, `purchaseReference` (compound unique), `serialNumber`, `invoiceNumber`, `customerEmailNormalized`, `linkingStatus` | Unified sales ledger across all transactions |
| **`warranties`** | `purchaseId` (unique), `retailerId`, `customerId`, `startDate`, `expiryDate`, `qrToken` (unique), `termsSnapshot` | Digital warranty cards and cryptographic QR tokens |
| **`bills`** | `invoiceNumber` (unique), `retailerId`, `customerEmail`, `items[]`, `subtotal`, `taxAmount`, `grandTotal` | Official retail tax invoices and POS receipts |
| **`claims`** | `warrantyId`, `purchaseId`, `retailerId`, `customerId`, `currentStatus`, `resolutionType`, `serviceNotes[]` | Defect repair/replacement claims and dispute tracking |
| **`claimStatusHistories`** | `claimId`, `previousStatus`, `newStatus`, `changedBy`, `note`, `changedAt` | Immutable chronological audit timeline of all claim transitions |
| **`alternative_email_verifications`** | `userId`, `emailNormalized`, `otpHash`, `otpExpiresAt`, `attempts` | OTP verification state for linking secondary customer emails |
| **`notifications`** | `userId`, `type`, `message`, `relatedEntityId`, `isRead`, `createdAt` | Real-time alerts and expiration reminders for customers and merchants |
| **`auditLogs`** | `actorId`, `actorEmail`, `action`, `targetType`, `targetId`, `details`, `timestamp` | Security and administrative audit log |

---

## 🚀 6. Installation & Running the Application

### Prerequisites
- **Java Development Kit (JDK) 17+** & **Apache Maven 3.8+** (for local backend)
- **Node.js 20+** & **npm** (for local frontend)
- **MongoDB Atlas** URI (or **Docker** with the optional `local-db` MongoDB 7 profile)

### Step 1: Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and fill in your configuration:
```env
SPRING_DATA_MONGODB_URI=<your-mongodb-uri>
JWT_SECRET=<your-hmac-sha256-secret>
INITIAL_ADMIN_PASSWORD=<initial-admin-password>

# Optional SMTP Email Delivery (Gmail / SMTP)
SPRING_MAIL_HOST=smtp.gmail.com
SPRING_MAIL_PORT=587
SPRING_MAIL_USERNAME=
SPRING_MAIL_PASSWORD=

# Optional AI Chatbot (Groq API)
GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile

# Optional Cloud Evidence Storage (Cloudinary; falls back to local disk if omitted)
CLOUDINARY_URL=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

### Option A: Run Locally (Development)
1. **Start the Spring Boot Backend** (`http://localhost:8080`):
   ```bash
   cd backend
   mvn spring-boot:run
   ```
2. **Start the React Frontend** (`http://localhost:5173`):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

### Option B: Run with Docker Compose
- **Using MongoDB Atlas** (configured in `backend/.env`):
  ```bash
  docker compose up --build
  ```
- **Using an isolated local MongoDB 7 container**:
  Set `SPRING_DATA_MONGODB_URI=mongodb://mongo:27017/warrantrack_db` in `backend/.env`, then run:
  ```bash
  docker compose --profile local-db up --build
  ```
- Frontend will be served via Nginx at **`http://localhost:5173`** (proxying `/api` to the backend at port **`8080`**).

---

## 🧪 7. Testing & CI/CD Pipeline

### Backend Unit & Security Tests
```bash
cd backend
mvn test -B
```
Covers security access control (`ControllerSecurityTest`), service business logic (`BillingServiceTest`, `ClaimServiceTest`, `WarrantyServiceTest`, `AdminServiceTest`, `AuthServicePasswordResetTest`, `FindAndLinkPurchasesServiceTest`, `ChatToolExecutorTest`, `RetailerServiceCustomerLookupTest`), and utility functions.

### Frontend Linting, Unit Tests & Build
```bash
cd frontend
npm run lint    # oxlint
npm test        # Vitest unit tests
npm run build   # TypeScript check + Vite production bundle
```

### Automated Selenium 4 End-to-End (E2E) Tests
With both backend (`8080`) and frontend (`5173`) running, execute the Page Object Model (POM) E2E suite:
```bash
mvn test -f backend/pom.xml -P e2e
```
See [SELENIUM_TESTS.md](SELENIUM_TESTS.md) for browser selection (`chrome`/`edge`), visible mode (`-De2e.headless=false`), and single-suite commands.

### CI/CD Pipeline (`.github/workflows/ci-cd.yml`)
- **On Pull Requests & Pushes to `main`**: Runs backend unit tests (`mvn test -B`) and frontend lint, Vitest tests, and production build.
- **On Merge/Push to `main`**: Builds and pushes multi-stage Docker images to **Amazon ECR** and deploys `docker-compose.prod.yml` to **AWS EC2**.

---

## 🎓 8. Project Defense / Viva Voce Q&A Guide

### Q1: Why did you choose MongoDB instead of a traditional relational database (MySQL/PostgreSQL)?
**Answer**: Warranties require **immutable snapshots of terms and product attributes at the exact time of purchase**. In a relational schema, if a merchant later edits a product's price, warranty policy, or description, historical warranties risk being retroactively altered unless complex audit tables are maintained. MongoDB's document model allows us to embed a complete terms snapshot and line-item details directly inside the `Warranty` and `Bill` documents. Additionally, MongoDB easily accommodates varying product categories and attributes without requiring frequent schema migrations.

### Q2: Why use JWT stateless authentication instead of traditional HTTP Sessions?
**Answer**: HTTP sessions require the server to store session state in memory or in a shared session store (like Redis), creating horizontal scaling bottlenecks. JSON Web Tokens (JWT) are self-contained and cryptographically signed using HMAC-SHA256. The server validates the token on every request via `JwtAuthenticationFilter` without database lookups for session validation, making the architecture stateless, scalable, and ideal for decoupled Single Page Applications (React + Spring Boot REST).

### Q3: How is multi-tenancy and data isolation enforced between different retailers?
**Answer**: Multi-tenancy is enforced at both the security layer and the service layer. Rather than trusting the `retailerId` sent in request bodies (which could be spoofed), the backend extracts the authenticated user ID directly from the validated JWT `UserPrincipal` inside Spring Security's context. Service queries always scope database operations by the verified `retailerId`, ensuring a merchant cannot view, modify, or approve claims belonging to another business.

### Q4: How does the system prevent duplicate claims on the same item?
**Answer**: When a customer submits a claim, `ClaimService` checks if any claim currently exists for that `warrantyId` with an active status (`SUBMITTED`, `UNDER_REVIEW`, `ADDITIONAL_INFO_REQUIRED`, `APPROVED`, or `IN_PROGRESS`). If an active claim is already underway, subsequent submissions are blocked with a `400 Bad Request` until the existing claim is resolved or cancelled.

### Q5: How is customer privacy safeguarded during public QR verification?
**Answer**: Each warranty record generates a unique, non-sequential UUID `qrToken`. The public verification endpoint (`/api/public/warranties/verify/{qrToken}`) returns a specialized DTO (`PublicWarrantyResponse`) that exposes only non-sensitive validity information: product brand, model, coverage start date, expiry date, current validity status, and retailer business name. The customer's full name, email, phone number, invoice number, and internal database IDs are strictly omitted from this response.
