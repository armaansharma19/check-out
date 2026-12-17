# Product Requirements — Check-Out

**Status:** Initial Version 1 baseline; features are planned, not yet implemented.
**Budget:** ₹0. Use free tiers and open-source tools only. Do not add a paid service or dependency without explicit approval.

## Purpose
Check-Out is a QR-based, multi-tenant point-of-sale and billing application for small retail marts. Owners use a desktop-oriented administration dashboard. Employees use an installable mobile Progressive Web App (PWA) to scan products, build carts, record payment method, and generate receipts.

## Roles

### Mart owner
- Creates and manages a mart account.
- Adds, edits, and deletes products.
- Stores each product's QR-decoded text value, name, and price. QR codes are generated externally.
- Creates employee accounts with employee ID, name, and password; can deactivate employees and reset credentials.
- Views all transactions for their mart and detailed receipts.
- Views sales analytics and employee-wise reports.
- Is the only role allowed to cancel transactions or process refunds.
- Reviews an audit trail of sensitive actions.

### Employee
- Signs in on a phone using credentials supplied by the owner.
- Uses the employee checkout interface, not owner administration screens.
- Scans product QR codes and reviews each product before adding it.
- Adjusts quantity with plus/minus controls and confirms the product.
- Returns to the scanner after adding a product; can end scanning to review/edit the cart.
- Enters the customer's mobile number and selects UPI, card, or cash.
- Completes checkout and generates a bill/PDF.
- Views all transactions belonging to their own mart, including transactions created by other employees.
- Filters transactions by employee name, amount range, customer mobile number, and date.
- Cannot cancel or refund transactions.

## Tenant isolation
- Each mart is a separate tenant.
- Products, employees, customers, transactions, and audit records belong to a mart.
- Every authenticated request derives tenant identity from a server-validated session/token, not an untrusted tenant ID supplied by the browser.
- An owner or employee must never read or modify another mart's data.
- Tenant isolation is tested at API and database layers.

## Products and QR codes
- Owners generate QR codes using an external website/tool.
- The owner stores the decoded QR text alongside product name and price.
- QR values are unique within a mart; different marts may use the same QR value.
- The scanner decodes QR content to text, then looks up the product within the authenticated employee's mart.
- Prices come from the database, never from untrusted QR contents.
- Unknown QR values show a clear not-found message.
- QR image generation and inventory management are outside Version 1.

## Checkout workflow
1. Employee starts checkout and enters the customer's mobile number.
2. Employee scans a product QR.
3. The app decodes the QR text and requests a product lookup from the API.
4. A product confirmation screen displays product details and quantity controls.
5. Confirm & Add puts the selected quantity in the cart and returns to scanning.
6. Intentional repeated scans can increase cart quantity. Repeated decoder callbacks from one physical scan must not multiply quantity.
7. End Scanning opens cart review.
8. Employee can edit quantities or remove lines.
9. Employee selects UPI, card, or cash and confirms checkout.
10. Server creates the transaction and line items atomically.
11. Receipt is displayed and can be saved as PDF.

Cancelling product confirmation must not add an item. Returning from cart review to scanning must preserve the cart. Server-calculated prices and totals are authoritative.

## Transactions
- Recent transactions appear first.
- Employees can view all transactions within their own mart.
- Filters: employee name, minimum/maximum amount, customer mobile number, and date/date range.
- Details include invoice ID, customer mobile, employee, timestamp, payment method, items, quantities, unit prices, and total.
- Only owners can cancel/refund. Require a reason and record actor, action, timestamp, reason, and affected transaction in an audit log.
- Store product-name and unit-price snapshots on transaction items so historical bills do not change when a product is edited later.

## Analytics
Owner dashboard metrics:
- Revenue and transaction count
- Average transaction value
- Best-selling products by quantity
- Revenue by payment method
- Employee-wise sales
- Daily, weekly, and monthly trends

Analytics must only include the owner's mart. Treatment of cancelled/refunded transactions in revenue metrics must be explicit and consistent.

## PDF receipt
Include mart details, unique invoice number, date/time, customer mobile, employee, product names, quantities, unit prices, line totals, final total, and payment method. Thermal printer integration is out of scope.

## PWA requirements
- Employee app is an installable PWA.
- Owner dashboard is optimized for desktop and usable on smaller screens.
- Camera access requires HTTPS and user permission.
- Provide manual QR text entry if camera access is unavailable.
- Offline checkout is not supported in Version 1; checkout requires a server response.

## Version 1 scope

### Included
Owner and employee accounts; role-based interfaces; tenant isolation; product CRUD with external QR values; mobile PWA and QR decoding; product confirmation; cart review; customer mobile; payment-method recording; transactions and filters; PDF receipts; owner analytics; owner-only cancellations/refunds and audit log; tests and deployment documentation.

### Deferred
Stock/inventory tracking or stock deductions; in-app QR generation; payment gateway integration or actual payment verification; thermal printing; native Android/iOS apps; offline transaction processing.

**Payment method selection only records how the customer says they paid.** Version 1 does not process or verify UPI/card payments.

## Proposed technology
- React + Tailwind CSS
- PWA manifest and service worker
- QR decoding library to be evaluated (candidate: html5-qrcode)
- Node.js + Express REST API
- PostgreSQL, planned on Supabase free tier
- GitHub Pages for frontend hosting
- Render free web service as candidate backend hosting

Free-tier limits and inactivity policies must be rechecked before deployment. Do not store secrets in the repository.

## Non-functional requirements
- Validate request bodies and query parameters.
- Hash passwords; never store plaintext passwords.
- Keep secrets in environment variables; commit only safe example files.
- Enforce authorization on the server, not only by hiding UI controls.
- Use database constraints and foreign keys for integrity.
- Finalize checkout in a database transaction.
- Use stable transaction identifiers.
- Test cross-tenant access denial and owner-only operations.
- Document setup, environment variables, migrations, tests, and deployment.

## Open decisions
- Exact owner/employee authentication and session strategy.
- Customer deduplication and repeat-purchase history rules.
- Discount/tax support (not currently in agreed Version 1).
- Cancellation/refund state model and analytics treatment.
- Exact hosting free-tier limits at deployment time.
