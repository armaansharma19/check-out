# Check-Out

A QR-based, multi-tenant point-of-sale (POS) and billing system designed for small retail marts.

The project is being developed as a portfolio project with a **zero-cost hosting and tooling goal**. It will provide a desktop administration experience for mart owners and an installable mobile Progressive Web App (PWA) for employees.

> **Status:** Planning / initial setup. Features described below are planned and are not yet implemented.

## Product vision

Mart owners manage their mart from a web dashboard. They register products by storing a QR code value, product name, and price, and create employee accounts. Employees sign in on their phones, scan product QR codes, confirm each product and quantity, build a cart, and complete checkout.

Each mart's products, employees, customers, and transactions must remain isolated from every other mart.

## Planned roles and capabilities

### Mart owner
- Register and manage a mart account.
- Add, edit, and remove products.
- Store the text value encoded in each externally generated product QR code.
- Create, deactivate, and reset employee accounts.
- View all mart transactions and detailed receipts.
- View sales analytics and employee-wise reports.
- Cancel transactions and process refunds, with an audit trail.

### Employee
- Sign in using credentials created by the mart owner.
- Use the mobile QR scanner and product confirmation flow.
- Adjust quantity before confirming a scanned product.
- Return to scanning after adding an item.
- End scanning and review or edit the cart.
- Capture the customer's mobile number and payment method (UPI, card, or cash).
- Generate a bill and PDF receipt.
- View and filter all transactions belonging to their own mart. Employees cannot cancel or refund transactions.

## Checkout flow

1. Employee starts a checkout and enters the customer's mobile number.
2. Employee scans a product QR code.
3. The app decodes the QR content and looks up the product within the authenticated employee's mart.
4. A product confirmation screen displays the product details and lets the employee adjust quantity.
5. **Confirm & Add** adds the item to the cart and returns to the scanner.
6. Repeated intentional scans of the same product increase its cart quantity. Repeated camera detections from one scan must not accidentally add duplicates.
7. Employee selects **End Scanning** and reviews or edits the cart.
8. Employee selects the payment method and confirms checkout.
9. The system saves the transaction and its line items, then generates a receipt/PDF.

Product prices must be retrieved from the database, not trusted from QR contents. Transaction line items should preserve the product name and unit price at the time of sale.

## Transaction history

Employees can view recent transactions for their own mart and filter by:
- Employee name
- Minimum and maximum transaction amount
- Customer mobile number
- Transaction date

Owners have full transaction visibility and exclusive cancellation/refund permissions. Sensitive actions should be recorded in an audit log with actor, timestamp, reason, and affected transaction.

## Analytics

Planned owner dashboard metrics:
- Revenue and transaction count
- Average transaction value
- Best-selling products by quantity
- Revenue by payment method
- Employee-wise sales
- Daily, weekly, and monthly sales trends

## Version 1 scope

**Included**
- Separate owner and employee experiences
- Multi-mart account and data isolation
- Product and QR-value management
- Mobile-first installable PWA
- QR scanning and product confirmation
- Cart review and checkout
- Customer mobile number and payment method
- Transaction history and filtering
- PDF receipts
- Owner analytics
- Owner-only cancellations/refunds and audit records

**Deferred**
- Stock/inventory tracking and stock deductions
- Automatic QR image generation
- Thermal printer integration
- Native Android/iOS applications

Mart owners will generate QR codes using an external QR generator. The database will store the decoded QR text as a unique product identifier within that mart.

## Proposed technology

| Layer | Technology |
| --- | --- |
| Frontend | React |
| Styling | Tailwind CSS |
| Employee app | Progressive Web App (PWA) |
| QR decoding | html5-qrcode (to be evaluated during implementation) |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Database hosting | Supabase free tier (subject to current limits and policies) |
| Frontend hosting | GitHub Pages |
| Backend hosting | Render free web service (subject to current limits and policies) |

The backend will own authorization and business logic. The browser must never receive database credentials or privileged secrets. Database queries must enforce mart-level isolation; frontend-only route hiding is not a security boundary.

## High-level architecture

```text
Owner desktop browser ─┐
                       ├── React PWA ── HTTPS API ── Node.js / Express
Employee mobile PWA ───┘                                │
                                                       │
                                                 PostgreSQL
                                                (Supabase)
```

GitHub Pages will serve the frontend. The Express API will be deployed separately. PostgreSQL will be hosted independently of the API, so restarting or redeploying the API does not erase database records.

## Repository structure (target)

The exact structure may evolve as implementation starts.

```text
check-out/
├── client/                 # React PWA (owner + employee interfaces)
├── server/                 # Node.js + Express API
├── docs/                   # Requirements, architecture, API and decisions
├── database/               # SQL schema, migrations and seed data
├── .gitignore
└── README.md
```

## Security and engineering principles

- Enforce tenant isolation on the server and in database access policies.
- Hash passwords using a suitable password-hashing algorithm; never store plaintext passwords.
- Keep secrets in environment variables and out of Git.
- Use role-based authorization for owner and employee operations.
- Validate and normalize all API input.
- Use database transactions when finalizing a checkout so a bill and its line items are saved consistently.
- Record historical product names and prices on transaction line items.
- Use audit records for owner cancellation/refund operations.
- Add automated tests for authentication, tenant isolation, checkout, and authorization.
- Provide regular database exports/backups; free hosting tiers are not a substitute for backups.

## Development roadmap

1. Repository documentation and project structure
2. Requirements and architecture decisions
3. Database schema and migrations
4. Backend foundation, configuration, validation, and tests
5. Authentication, roles, and tenant isolation
6. Owner product and employee management
7. Employee PWA and QR scanning
8. Cart, checkout, transactions, and PDF receipts
9. Transaction search and owner analytics
10. Security review, deployment, and end-to-end testing

## Local development

Setup instructions will be added when the client and server scaffolds are committed.

## License

No license has been selected yet. Until one is added, standard copyright applies; public visibility does not automatically grant permission to reuse the code.
