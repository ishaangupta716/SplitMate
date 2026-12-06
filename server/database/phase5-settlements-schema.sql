-- Phase 5: settlements recorded between members of a group.
-- Hibernate ddl-auto=update can create this table automatically; this script is
-- provided for manual database setup / review.
CREATE TABLE IF NOT EXISTS settlements (
    id BIGSERIAL PRIMARY KEY,
    group_id BIGINT NOT NULL REFERENCES expense_groups(id),
    paid_by BIGINT NOT NULL REFERENCES users(id),
    paid_to BIGINT NOT NULL REFERENCES users(id),
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    payment_date DATE NOT NULL,
    note VARCHAR(500),
    created_by BIGINT NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_settlement_different_users CHECK (paid_by <> paid_to)
);
CREATE INDEX IF NOT EXISTS idx_settlements_group_date
    ON settlements(group_id, payment_date);
