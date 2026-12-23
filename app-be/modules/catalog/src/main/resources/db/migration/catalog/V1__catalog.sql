-- The companies that use Cargo Pilot (ADR 0009). No business data and no readable password is ever stored here.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE customer (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code       varchar(30)  NOT NULL UNIQUE,
    name       varchar(200) NOT NULL,
    contact    varchar(200),
    state      varchar(20)  NOT NULL DEFAULT 'ACTIVE' CHECK (state IN ('ACTIVE', 'SUSPENDED')),
    version    int          NOT NULL DEFAULT 0,
    created_by varchar(50)  NOT NULL,
    created_at timestamptz  NOT NULL,
    updated_by varchar(50)  NOT NULL,
    updated_at timestamptz  NOT NULL
);

CREATE TABLE tenant (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code         varchar(30)  NOT NULL UNIQUE CHECK (code ~ '^[a-z][a-z0-9-]*$'),
    name         varchar(200) NOT NULL,
    customer_id  bigint       NOT NULL REFERENCES customer,
    country      char(2)      NOT NULL,
    currency     char(3)      NOT NULL,
    time_zone    varchar(50)  NOT NULL,
    language     varchar(5)   NOT NULL CHECK (language IN ('en', 'vi')),
    state        varchar(20)  NOT NULL CHECK (state IN ('PREPARING', 'ACTIVE', 'SUSPENDED', 'CLOSED')),
    -- Why the last activation failed; empty after one that worked.
    state_reason varchar(500),
    version      int          NOT NULL DEFAULT 0,
    created_by   varchar(50)  NOT NULL,
    created_at   timestamptz  NOT NULL,
    updated_by   varchar(50)  NOT NULL,
    updated_at   timestamptz  NOT NULL
);
CREATE INDEX tenant_customer ON tenant (customer_id);

-- Users type the code to sign in, and it is inside tokens and events, so it never changes.
CREATE FUNCTION refuse_tenant_code_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'a tenant code never changes' USING ERRCODE = 'integrity_constraint_violation';
END $$;
CREATE TRIGGER tenant_code_is_fixed BEFORE UPDATE ON tenant
    FOR EACH ROW WHEN (NEW.code IS DISTINCT FROM OLD.code) EXECUTE FUNCTION refuse_tenant_code_change();

CREATE TABLE tenant_database (
    id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id          bigint        NOT NULL UNIQUE REFERENCES tenant,
    host               varchar(253)  NOT NULL,
    port               int           NOT NULL CHECK (port BETWEEN 1 AND 65535),
    database_name      varchar(63)   NOT NULL,
    username           varchar(63)   NOT NULL,
    -- RSA-OAEP, Base64. key_id names the key pair that encrypted it.
    encrypted_password varchar(1500) NOT NULL,
    key_id             varchar(50)   NOT NULL,
    pool_size          int           NOT NULL CHECK (pool_size BETWEEN 1 AND 50),
    version            int           NOT NULL DEFAULT 0,
    created_by         varchar(50)   NOT NULL,
    created_at         timestamptz   NOT NULL,
    updated_by         varchar(50)   NOT NULL,
    updated_at         timestamptz   NOT NULL,
    -- Two companies never share a database, nor the user that opens it.
    UNIQUE (host, port, database_name),
    UNIQUE (host, port, username)
);

CREATE TABLE program (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code       varchar(30)  NOT NULL UNIQUE,
    name       varchar(100) NOT NULL,
    version    int          NOT NULL DEFAULT 0,
    created_by varchar(50)  NOT NULL,
    created_at timestamptz  NOT NULL,
    updated_by varchar(50)  NOT NULL,
    updated_at timestamptz  NOT NULL
);

CREATE TABLE package (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code       varchar(30)  NOT NULL UNIQUE,
    name       varchar(100) NOT NULL,
    max_users  int          NOT NULL CHECK (max_users > 0),
    version    int          NOT NULL DEFAULT 0,
    created_by varchar(50)  NOT NULL,
    created_at timestamptz  NOT NULL,
    updated_by varchar(50)  NOT NULL,
    updated_at timestamptz  NOT NULL
);

-- A list inside package, not an object of its own.
CREATE TABLE package_program (
    package_id bigint NOT NULL REFERENCES package,
    program_id bigint NOT NULL REFERENCES program,
    PRIMARY KEY (package_id, program_id)
);

CREATE TABLE subscription (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id  bigint      NOT NULL REFERENCES tenant,
    package_id bigint      NOT NULL REFERENCES package,
    starts_on  date        NOT NULL,
    -- The last day it is in force; empty means until further notice.
    ends_on    date        CHECK (ends_on >= starts_on),
    version    int         NOT NULL DEFAULT 0,
    created_by varchar(50) NOT NULL,
    created_at timestamptz NOT NULL,
    updated_by varchar(50) NOT NULL,
    updated_at timestamptz NOT NULL,
    CONSTRAINT one_subscription_in_force
        EXCLUDE USING gist (tenant_id WITH =, daterange(starts_on, ends_on, '[]') WITH &&)
);

-- System administrators. They are not users of any company. Their sign-in is not built yet.
CREATE TABLE system_account (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    login_id      varchar(50)  NOT NULL UNIQUE,
    password_hash varchar(100) NOT NULL,
    display_name  varchar(100) NOT NULL,
    active        boolean      NOT NULL DEFAULT true,
    failed_logins int          NOT NULL DEFAULT 0,
    locked_until  timestamptz,
    version       int          NOT NULL DEFAULT 0,
    created_by    varchar(50)  NOT NULL,
    created_at    timestamptz  NOT NULL,
    updated_by    varchar(50)  NOT NULL,
    updated_at    timestamptz  NOT NULL
);

-- created_by and created_at say who and when. Rows are only added.
CREATE TABLE audit_log (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    action       varchar(40) NOT NULL CHECK (action IN ('REGISTER', 'ACTIVATE', 'ACTIVATION_FAILED', 'SUSPEND', 'CHANGE_CONNECTION')),
    tenant_code  varchar(30) NOT NULL,
    before_value text,
    after_value  text,
    version      int         NOT NULL DEFAULT 0,
    created_by   varchar(50) NOT NULL,
    created_at   timestamptz NOT NULL,
    updated_by   varchar(50) NOT NULL,
    updated_at   timestamptz NOT NULL
);
CREATE INDEX audit_log_tenant ON audit_log (tenant_code, created_at);

INSERT INTO program (code, name, created_by, created_at, updated_by, updated_at)
VALUES ('PARTNER', 'Trade partners', 'system', now(), 'system', now());
