-- An event that no queue took is tried again later, and later each time, so that it does not hold up the others.
ALTER TABLE outbox_event
    ADD COLUMN trace_id        varchar(32),
    ADD COLUMN attempts        integer     NOT NULL DEFAULT 0,
    ADD COLUMN next_attempt_at timestamptz NOT NULL DEFAULT now();
UPDATE outbox_event SET next_attempt_at = created_at WHERE sent_at IS NULL;

DROP INDEX outbox_event_unsent;
CREATE INDEX outbox_event_unsent ON outbox_event (next_attempt_at) WHERE sent_at IS NULL;
