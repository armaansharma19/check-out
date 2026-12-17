# Check-Out

A QR-based, multi-tenant point-of-sale (POS) and billing system for small retail marts.

The goal is to build a portfolio-quality full-stack application while keeping the **development and hosting budget at ₹0**. Owners will manage products and employees from a desktop dashboard. Employees will use an installable mobile Progressive Web App (PWA) to scan products, confirm quantities, create bills, and review transactions.

> **Current status:** Initial project scaffold. Product features are planned and are not yet implemented.

## Product capabilities (planned)

### Owner dashboard
- Manage mart details, products, and employees.
- Store product name, price, and the text value encoded in an externally generated QR code.
- View all transactions, receipts, and sales analytics.
- Cancel transactions or process refunds; record each sensitive action in an audit log.

### Employee mobile app
- Sign in using credentials created by the owner.
- Scan a product QR code and review its details.
- Adjust quantity, then choose **Confirm & Add** to return to scanning.
- Choose **End Scanning** to review and edit the cart.
- Enter the customer's mobile number and record UPI, card, or cash as the payment method.
- Complete checkout and save a PDF receipt.
- View and filter all transactions belonging to their own mart. Employees cannot cancel or refund transactions.

### Multi-mart isolation
Every mart's employees, products, customers, transactions, and audit records must be isolated. The server must derive the tenant from the authenticated session, not trust a tenant ID supplied by the browser.

## Checkout flow

1. Enter the customer's mobile number.
2. Scan a QR code; the browser decodes it to text.
3. Look up that value within the authenticated employee's mart.
4. Review the product and adjust quantity.
5. Confirm & Add; return to scanning.
6. End Scanning and review/edit the cart.
7. Select the payment method and confirm checkout.
8. Save the transaction and line items atomically; generate a PDF receipt.

Intentional repeated scans may increase quantity. Repeated camera detections from a single physical scan must not. Prices are fetched from the database, never trusted from QR contents. Transaction items preserve the product name and price at the time of sale.

## Transaction history and analytics

Employees can view recent transactions in their mart and filter by employee name, amount range, customer mobile number, and date. Owners can see sales analytics including revenue, transaction count, average bill value, best-selling products, payment-method breakdown, employee-wise sales, and daily/weekly/monthly trends.

Version 1 does not include stock tracking, payment gateway processing, QR generation, or thermal printer integration. Selecting a payment method records the customer's stated method; it does not verify or collect the payment.

## Proposed technology

| Layer | Technology |
|---|---|
| Frontend | React + Vite |
| Styling | Tailwind CSS |
| Employee experience | Progressive Web App |
| QR decoding | Library to be evaluated (candidate: html5-qrcode) |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Database hosting | Supabase free tier (subject to current limits) |
| Frontend hosting | GitHub Pages |
| Backend hosting | Render free web service (subject to current limits) |

The browser must never receive database credentials or privileged secrets. Server-side authorization and database constraints must enforce mart-level isolation.

## Repository structure

```text
check-out/
├── client/                 # React application and PWA
├── server/                 # Express REST API
├── database/               # PostgreSQL schema and migrations
├── docs/                   # Product requirements and architecture
├── .github/workflows/      # Automated checks
├── package.json            # npm workspaces and root scripts
└── README.md
```

More detail:
- [Version 1 product requirements](docs/PROJECT_SPEC.md)
- [Architecture notes](docs/ARCHITECTURE.md)

## Local development

### Requirements
- Node.js **24** (see `.nvmrc`)
- npm (included with Node.js)

On macOS with nvm:

```bash
nvm install
nvm use
```

Install dependencies from the repository root:

```bash
npm install
```

Create the local API environment file:

```bash
cp server/.env.example server/.env
```

Start both the frontend and API:

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API health check: http://localhost:4000/api/health

Run the API tests and frontend production build:

```bash
npm test
npm run build
```

The frontend's public API URL can be set in `client/.env` using `VITE_API_BASE_URL`. Never put secrets in variables prefixed with `VITE_`; they are exposed to browser code.

## Engineering principles

- Hash passwords; never store plaintext passwords.
- Keep credentials in environment variables and out of Git.
- Enforce role permissions and tenant isolation on the server.
- Use database transactions when finalizing a checkout.
- Preserve historical product/price snapshots on transaction items.
- Test authentication, cross-tenant access denial, checkout, and owner-only actions.
- Keep backup/export instructions for the database.
- Verify free-tier limits and inactivity policies before deployment.

## License

No license has been selected. Until one is added, standard copyright applies; public visibility does not automatically grant permission to reuse the code.
