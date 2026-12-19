-- Check-Out | Migration 001
-- Initial multi-tenant schema for PostgreSQL.
-- This is a first implementation draft based on docs/PROJECT_SPEC.md and
-- the conceptual seven-table design. Review assumptions before production use.

BEGIN;

-- gen_random_uuid() is available in supported modern PostgreSQL versions.
-- pgcrypto is enabled explicitly for compatibility with common deployments.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Each mart is an independent tenant.
CREATE TABLE marts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL,
    address TEXT,
    contact_email VARCHAR(254),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT marts_name_not_blank CHECK (length(trim(name)) > 0)
);

-- 2. Owners and employees belong to one mart.
-- Assumption for this draft: owners sign in with email; employees have an
-- employee_id unique within their mart. The authentication flow is not final.
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mart_id UUID NOT NULL REFERENCES marts(id) ON DELETE RESTRICT,
    employee_id VARCHAR(50),
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(254),
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT users_role_check CHECK (role IN ('owner', 'employee')),
    CONSTRAINT users_name_not_blank CHECK (length(trim(full_name)) > 0),
    CONSTRAINT users_password_hash_not_blank CHECK (length(trim(password_hash)) > 0),
    CONSTRAINT users_role_login_identifier_check CHECK (
        (role = 'owner' AND email IS NOT NULL AND length(trim(email)) > 0)
        OR
        (role = 'employee' AND employee_id IS NOT NULL AND length(trim(employee_id)) > 0)
    ),
    CONSTRAINT users_mart_id_id_unique UNIQUE (mart_id, id),
    CONSTRAINT users_mart_employee_id_unique UNIQUE (mart_id, employee_id)
);

-- Treat email addresses as case-insensitive and globally unique for login.
CREATE UNIQUE INDEX users_email_lower_unique
    ON users (lower(email))
    WHERE email IS NOT NULL;

CREATE INDEX users_mart_role_active_idx
    ON users (mart_id, role, is_active);

-- 3. Product QR values are unique only inside a mart.
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mart_id UUID NOT NULL REFERENCES marts(id) ON DELETE RESTRICT,
    qr_value TEXT NOT NULL,
    product_name VARCHAR(200) NOT NULL,
    price NUMERIC(12, 2) NOT NULL,
    image_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT products_qr_not_blank CHECK (length(trim(qr_value)) > 0),
    CONSTRAINT products_name_not_blank CHECK (length(trim(product_name)) > 0),
    CONSTRAINT products_price_nonnegative CHECK (price >= 0),
    CONSTRAINT products_mart_qr_unique UNIQUE (mart_id, qr_value),
    CONSTRAINT products_mart_id_id_unique UNIQUE (mart_id, id)
);

CREATE INDEX products_mart_name_idx
    ON products (mart_id, product_name);
CREATE INDEX products_mart_active_idx
    ON products (mart_id, is_active);

-- 4. Customer records are kept separate between marts.
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mart_id UUID NOT NULL REFERENCES marts(id) ON DELETE RESTRICT,
    mobile_number VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT customers_mobile_not_blank CHECK (
        length(trim(mobile_number)) BETWEEN 7 AND 20
    ),
    CONSTRAINT customers_mart_mobile_unique UNIQUE (mart_id, mobile_number),
    CONSTRAINT customers_mart_id_id_unique UNIQUE (mart_id, id)
);

-- 5. A transaction is one completed bill. Payments are recorded, not processed
-- or verified by a gateway in Version 1.
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mart_id UUID NOT NULL REFERENCES marts(id) ON DELETE RESTRICT,
    processed_by_user_id UUID NOT NULL,
    customer_id UUID NOT NULL,
    invoice_number VARCHAR(60) NOT NULL,
    payment_method VARCHAR(20) NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'completed',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT transactions_payment_method_check
        CHECK (payment_method IN ('upi', 'card', 'cash')),
    CONSTRAINT transactions_status_check
        CHECK (status IN ('completed', 'cancelled', 'refunded')),
    CONSTRAINT transactions_total_nonnegative CHECK (total_amount >= 0),
    CONSTRAINT transactions_invoice_not_blank CHECK (length(trim(invoice_number)) > 0),
    CONSTRAINT transactions_mart_invoice_unique UNIQUE (mart_id, invoice_number),
    CONSTRAINT transactions_mart_id_id_unique UNIQUE (mart_id, id),
    CONSTRAINT transactions_employee_same_mart_fk
        FOREIGN KEY (mart_id, processed_by_user_id)
        REFERENCES users (mart_id, id)
        ON DELETE RESTRICT,
    CONSTRAINT transactions_customer_same_mart_fk
        FOREIGN KEY (mart_id, customer_id)
        REFERENCES customers (mart_id, id)
        ON DELETE RESTRICT
);

CREATE INDEX transactions_mart_created_idx
    ON transactions (mart_id, created_at DESC);
CREATE INDEX transactions_mart_employee_idx
    ON transactions (mart_id, processed_by_user_id, created_at DESC);
CREATE INDEX transactions_mart_customer_idx
    ON transactions (mart_id, customer_id, created_at DESC);

-- 6. Snapshot fields preserve the name and price shown on the original bill.
-- mart_id is repeated here intentionally so PostgreSQL can enforce that the
-- referenced transaction and product (when present) belong to the same mart.
CREATE TABLE transaction_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mart_id UUID NOT NULL,
    transaction_id UUID NOT NULL,
    product_id UUID,
    product_name_snapshot VARCHAR(200) NOT NULL,
    unit_price NUMERIC(12, 2) NOT NULL,
    quantity INTEGER NOT NULL,
    line_total NUMERIC(12, 2) NOT NULL,

    CONSTRAINT transaction_items_name_not_blank
        CHECK (length(trim(product_name_snapshot)) > 0),
    CONSTRAINT transaction_items_unit_price_nonnegative CHECK (unit_price >= 0),
    CONSTRAINT transaction_items_quantity_positive CHECK (quantity > 0),
    CONSTRAINT transaction_items_line_total_nonnegative CHECK (line_total >= 0),
    CONSTRAINT transaction_items_line_total_matches
        CHECK (line_total = unit_price * quantity),
    CONSTRAINT transaction_items_transaction_same_mart_fk
        FOREIGN KEY (mart_id, transaction_id)
        REFERENCES transactions (mart_id, id)
        ON DELETE RESTRICT,
    CONSTRAINT transaction_items_product_same_mart_fk
        FOREIGN KEY (mart_id, product_id)
        REFERENCES products (mart_id, id)
        ON DELETE RESTRICT
);

CREATE INDEX transaction_items_transaction_idx
    ON transaction_items (transaction_id);
CREATE INDEX transaction_items_mart_product_idx
    ON transaction_items (mart_id, product_id)
    WHERE product_id IS NOT NULL;

-- 7. Audit records provide traceability for sensitive owner actions.
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mart_id UUID NOT NULL REFERENCES marts(id) ON DELETE RESTRICT,
    actor_user_id UUID NOT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id UUID,
    reason TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT audit_logs_action_not_blank CHECK (length(trim(action)) > 0),
    CONSTRAINT audit_logs_entity_type_not_blank CHECK (length(trim(entity_type)) > 0),
    CONSTRAINT audit_logs_sensitive_action_reason_check CHECK (
        action NOT IN ('transaction.cancelled', 'transaction.refunded')
        OR (reason IS NOT NULL AND length(trim(reason)) > 0)
    ),
    CONSTRAINT audit_logs_actor_same_mart_fk
        FOREIGN KEY (mart_id, actor_user_id)
        REFERENCES users (mart_id, id)
        ON DELETE RESTRICT
);

CREATE INDEX audit_logs_mart_created_idx
    ON audit_logs (mart_id, created_at DESC);
CREATE INDEX audit_logs_mart_entity_idx
    ON audit_logs (mart_id, entity_type, entity_id);

-- Enable Row Level Security on all application tables.
ALTER TABLE marts ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

COMMIT;
