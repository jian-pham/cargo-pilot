-- Who did what, and what changed (ADR 0019). Both tables are only ever added to, and are divided by month of UTC.
CREATE TABLE change_log (
    id          bigint GENERATED ALWAYS AS IDENTITY,
    at          timestamptz  NOT NULL,
    login_id    varchar(50)  NOT NULL,
    user_name   varchar(100),
    office_code varchar(20),
    screen      varchar(30),
    api_method  varchar(10),
    api_path    text,
    trace_id    varchar(32),
    module      varchar(60)  NOT NULL,
    entity      varchar(100) NOT NULL,
    record_id   bigint       NOT NULL,
    record_code text,
    action      varchar(20)  NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'DELETE')),
    -- {"phone": ["old", "new"]}. Empty for a new record.
    changes     jsonb        NOT NULL,
    PRIMARY KEY (id, at)
) PARTITION BY RANGE (at);
CREATE INDEX change_log_record ON change_log (entity, record_id, at);
CREATE INDEX change_log_trace ON change_log (trace_id);

CREATE TABLE activity_log (
    id          bigint GENERATED ALWAYS AS IDENTITY,
    at          timestamptz NOT NULL,
    -- Empty for a sign-in with a login that does not exist: people type passwords there.
    login_id    varchar(50),
    user_name   varchar(100),
    office_code varchar(20),
    screen      varchar(30),
    api_method  varchar(10),
    api_path    text,
    trace_id    varchar(32),
    module      varchar(60),
    entity      varchar(100),
    record_id   bigint,
    record_code text,
    action      varchar(20) NOT NULL CHECK (action IN
        ('SIGN_IN', 'SIGN_OUT', 'END_SESSIONS', 'MAKE_LINK', 'CHOOSE_PASSWORD', 'SAVE', 'CONFIRM', 'PRINT', 'EXPORT')),
    -- Both are empty when the row was written inside the work itself: then it was done, or the row would not exist.
    status      smallint,
    duration_ms bigint,
    error_code  varchar(60),
    client_ip   varchar(45),
    PRIMARY KEY (id, at)
) PARTITION BY RANGE (at);
CREATE INDEX activity_log_at ON activity_log (at);
CREATE INDEX activity_log_login ON activity_log (login_id, at);

-- Takes every row whose month has no table of its own, so that a missing month never refuses a save.
CREATE TABLE change_log_other PARTITION OF change_log DEFAULT;
CREATE TABLE activity_log_other PARTITION OF activity_log DEFAULT;

-- Makes the tables from this month to months_ahead later, and those of earlier months whose rows had to go to the default
-- one. Repeating it changes nothing. A writer waits at most while one table is made; when the locks are not free soon, it fails and is tried again.
CREATE FUNCTION add_history_months(months_ahead int) RETURNS void LANGUAGE plpgsql SET lock_timeout = '3s' AS $$
DECLARE
    parent text;
    part   text;
    other  text;
    month  timestamp;
    starts timestamptz;
    ends   timestamptz;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('common.history'));
    FOREACH parent IN ARRAY ARRAY['change_log', 'activity_log'] LOOP
        other := parent || '_other';
        EXECUTE format('SELECT min(at) FROM common.%I', other) INTO starts;
        month := date_trunc('month', least(starts, now()) AT TIME ZONE 'UTC');
        WHILE month <= date_trunc('month', now() AT TIME ZONE 'UTC') + make_interval(months => months_ahead) LOOP
            part := parent || to_char(month, '_YYYY_MM');
            starts := month AT TIME ZONE 'UTC';
            month := month + interval '1 month';
            ends := month AT TIME ZONE 'UTC';
            CONTINUE WHEN to_regclass(format('common.%I', part)) IS NOT NULL;
            -- First, so that no row for this month arrives in the default table between moving and attaching.
            EXECUTE format('LOCK TABLE common.%I IN ACCESS EXCLUSIVE MODE', other);
            EXECUTE format('CREATE TABLE common.%I (LIKE common.%I INCLUDING DEFAULTS INCLUDING CONSTRAINTS)', part, parent);
            EXECUTE format('WITH moved AS (DELETE FROM common.%I WHERE at >= %L AND at < %L RETURNING *) INSERT INTO common.%I SELECT * FROM moved',
                other, starts, ends, part);
            EXECUTE format('ALTER TABLE common.%I ATTACH PARTITION common.%I FOR VALUES FROM (%L) TO (%L)', parent, part, starts, ends);
        END LOOP;
    END LOOP;
END $$;

-- Drops the months of actions that ended more than months_kept months ago. Changes are never dropped, so they are not named here.
CREATE FUNCTION drop_old_activities(months_kept int) RETURNS void LANGUAGE plpgsql SET lock_timeout = '3s' AS $$
DECLARE
    part text;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('common.history'));
    FOR part IN
        SELECT c.relname FROM pg_inherits i JOIN pg_class c ON c.oid = i.inhrelid
        WHERE i.inhparent = 'common.activity_log'::regclass AND c.relname ~ '^activity_log_\d{4}_\d{2}$'
          AND to_date(right(c.relname, 7), 'YYYY_MM') + interval '1 month' <= now() AT TIME ZONE 'UTC' - make_interval(months => months_kept)
        ORDER BY c.relname
    LOOP
        EXECUTE format('DROP TABLE common.%I', part);
    END LOOP;
END $$;

SELECT add_history_months(3);
