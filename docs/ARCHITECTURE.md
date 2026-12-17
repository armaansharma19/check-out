# Architecture Notes

**Status:** Proposed design to validate during implementation.

## System context

Owner desktop browser and employee mobile PWA
          |
          v
React application / PWA
          |
          | HTTPS REST API
          v
Node.js + Express
          |
          v
PostgreSQL (planned: Supabase)

- GitHub Pages serves the static React frontend.
- Render free web service is the current candidate for the Express API host.
- Supabase free tier is the current candidate for managed PostgreSQL.
- The API is the trusted boundary for authentication, tenant resolution, permissions, product lookup, checkout, owner actions, and analytics.
- The API connects to PostgreSQL using server-side environment variables. Database credentials must never be bundled into the frontend.

## Conceptual data model
- marts: one row per retail business/tenant.
- users: owner and employee identities, with role and mart membership.
- products: mart-scoped QR value, product name, current price, optional image.
- customers: mart-scoped customer details (at minimum mobile number).
- transactions: mart, employee, customer, invoice number, payment method, total, status, timestamps.
- transaction_items: transaction, optional product reference, product-name snapshot, unit-price snapshot, quantity, line total.
- audit_logs: mart, actor, action, affected transaction, reason, timestamp.

Use a unique constraint on (mart_id, qr_value), not on QR value globally. Use foreign keys and tenant-aware constraints to prevent cross-mart relationships.

## Checkout consistency
The final checkout endpoint validates the employee session, derives mart identity from the session, validates every cart product against that mart, recalculates prices and totals on the server, then creates the transaction and all line items inside one PostgreSQL transaction.

## Authentication and authorization
The exact authentication design is still open. Regardless of mechanism:
- Passwords are never stored in plaintext.
- Role and mart membership are loaded and validated server-side.
- Employee endpoints allow transaction viewing but deny cancellation/refund.
- Owner-only actions are enforced by API middleware and appropriate database policies/constraints.
- Tenant identifiers from request bodies are not trusted for authorization.

## PWA and QR flow
The browser camera requires HTTPS and explicit permission. QR decoding occurs in the client; decoded text is sent to the API for tenant-scoped product lookup. Scanner callbacks must be gated so one physical scan is not accepted repeatedly. Intentional repeated scans after the employee returns to the scanner remain valid.

## Reliability and privacy
- Do not claim payment was collected; Version 1 records the selected payment method only.
- Preserve product and price snapshots on transaction items.
- Keep customer mobile numbers private and out of demo screenshots/logs.
- Create database export/backup instructions before live demo data is entered.
- Verify free-tier limits and inactivity policies at deployment time.
