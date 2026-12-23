-- Written in the same transaction as the business change, relayed to the broker afterwards.
CREATE TABLE outbox_event (
    id         uuid        PRIMARY KEY,
    type       varchar(60) NOT NULL,
    payload    jsonb       NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    sent_at    timestamptz
);
CREATE INDEX outbox_event_unsent ON outbox_event (created_at) WHERE sent_at IS NULL;
