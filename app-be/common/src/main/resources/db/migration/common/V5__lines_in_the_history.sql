-- The record that a line belongs to, such as the bill of a container (ADR 0043). Empty for a record itself. Its module is that of the line.
ALTER TABLE change_log
    ADD COLUMN owner_entity varchar(100),
    ADD COLUMN owner_id     bigint;
CREATE INDEX change_log_owner ON change_log (owner_entity, owner_id, at);
