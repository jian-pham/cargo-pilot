-- A small bill to try logic options on (ADR 0036). It is no design of invoices, and goes with its schema.
CREATE TABLE bill (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    number         varchar(20)   NOT NULL UNIQUE,
    customer_id    bigint        NOT NULL,
    bill_date      date          NOT NULL,
    departure_date date,
    currency       char(3)       NOT NULL,
    rate           numeric(19,8) NOT NULL CHECK (rate > 0),
    lines          jsonb         NOT NULL,
    typed_vat      numeric(19,4),
    vat_way        varchar(20)   NOT NULL,
    rate_date_from varchar(20)   NOT NULL,
    rate_date      date          NOT NULL,
    vat_lines      jsonb         NOT NULL,
    net            numeric(19,4) NOT NULL,
    vat            numeric(19,4) NOT NULL,
    total          numeric(19,4) NOT NULL,
    local_total    numeric(19,4) NOT NULL,
    version        int           NOT NULL DEFAULT 0,
    created_by     varchar(50)   NOT NULL,
    created_at     timestamptz   NOT NULL,
    updated_by     varchar(50)   NOT NULL,
    updated_at     timestamptz   NOT NULL
);
CREATE INDEX bill_customer ON bill (customer_id);
COMMENT ON COLUMN bill.customer_id IS 'master.trade_partner, without a key: no key crosses schemas.';
COMMENT ON COLUMN bill.vat_way IS 'The choice of the company when the bill was made. It stays, as rate_date_from does.';

-- Saving twice makes one record (ADR 0023). Neither the key nor a readable answer is here: both columns are made with the key.
CREATE TABLE idempotency_key (
    id         bytea        PRIMARY KEY,
    login_id   varchar(50)  NOT NULL,
    call       text         NOT NULL,
    request    bytea        NOT NULL,
    -- Both are empty only inside the transaction of the first call.
    status     smallint,
    answer     bytea,
    created_at timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX idempotency_key_created_at ON idempotency_key (created_at);
