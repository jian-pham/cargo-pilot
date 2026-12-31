-- An order is confirmed, issued and cancelled (ADR 0039). Those from before are drafts.
CREATE SEQUENCE demo_invoice_number;
ALTER TABLE demo_order
    ADD COLUMN state          varchar(20) NOT NULL DEFAULT 'DRAFT',
    ADD COLUMN invoice_number varchar(20) UNIQUE;
COMMENT ON COLUMN demo_order.invoice_number IS 'Given when the order is issued. It stays when the order is cancelled.';

-- These two follow the choice of today now. An order has one of them only when somebody tried it for that order.
UPDATE demo_order SET choices = choices - 'demo.limit' - 'demo.delete';
