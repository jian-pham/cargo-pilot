-- A new action: values put back to those of a file or a backup. The table of a month can hold the check as its own, so it goes from each.
DO $$
DECLARE
    part regclass;
BEGIN
    ALTER TABLE activity_log DROP CONSTRAINT activity_log_action_check;
    FOR part IN SELECT inhrelid::regclass FROM pg_inherits WHERE inhparent = 'activity_log'::regclass LOOP
        EXECUTE format('ALTER TABLE %s DROP CONSTRAINT IF EXISTS activity_log_action_check', part);
    END LOOP;
    ALTER TABLE activity_log ADD CONSTRAINT activity_log_action_check CHECK (action IN
        ('SIGN_IN', 'SIGN_OUT', 'END_SESSIONS', 'MAKE_LINK', 'CHOOSE_PASSWORD', 'SAVE', 'CONFIRM', 'PRINT', 'EXPORT', 'RESTORE'));
END $$;
