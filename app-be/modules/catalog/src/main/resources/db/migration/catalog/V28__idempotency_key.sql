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
