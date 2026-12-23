CREATE TABLE role (
    code varchar(30) PRIMARY KEY,
    name varchar(100) NOT NULL
);

CREATE TABLE role_permission (
    role_code  varchar(30) NOT NULL REFERENCES role,
    permission varchar(60) NOT NULL,
    PRIMARY KEY (role_code, permission)
);

CREATE TABLE app_user (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    login_id      varchar(50)  NOT NULL UNIQUE,
    password_hash varchar(100) NOT NULL,
    display_name  varchar(100) NOT NULL,
    role_code     varchar(30)  NOT NULL REFERENCES role,
    active        boolean      NOT NULL DEFAULT true,
    failed_logins int          NOT NULL DEFAULT 0,
    locked_until  timestamptz
);

-- Opaque refresh tokens, stored hashed. Spending one twice revokes its whole family.
CREATE TABLE refresh_token (
    token_hash char(64)    PRIMARY KEY,
    family_id  uuid        NOT NULL,
    user_id    bigint      NOT NULL REFERENCES app_user,
    expires_at timestamptz NOT NULL,
    spent_at   timestamptz,
    revoked    boolean     NOT NULL DEFAULT false
);
CREATE INDEX refresh_token_family ON refresh_token (family_id);

-- The screens. The backend owns their names; a user sees one when the role holds its permission.
CREATE TABLE program (
    code       varchar(30)  PRIMARY KEY,
    path       varchar(100) NOT NULL UNIQUE,
    permission varchar(60)  NOT NULL,
    name_en    varchar(100) NOT NULL,
    name_vi    varchar(100) NOT NULL,
    sort_order int          NOT NULL
);


INSERT INTO role VALUES
    ('ADMIN', 'Administrator'), ('OPERATOR', 'Operation'),
    ('ACCOUNTANT', 'Accounting'), ('VIEWER', 'Read only');


INSERT INTO program VALUES
    ('PARTNER', '/partners', 'partner:read', 'Trade partners', 'Đối tác', 10);

INSERT INTO role_permission VALUES
    ('ADMIN', 'partner:read'), ('ADMIN', 'partner:write'),
    ('OPERATOR', 'partner:read'), ('OPERATOR', 'partner:write'),
    ('ACCOUNTANT', 'partner:read'), ('VIEWER', 'partner:read');
