-- An order to try options on that change screens and saves together (ADR 0038). It goes with its schema.
CREATE SEQUENCE demo_order_number;

CREATE TABLE demo_order (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    choices     jsonb         NOT NULL,
    number      varchar(20)   NOT NULL UNIQUE,
    customer    varchar(100)  NOT NULL,
    city        varchar(100),
    port        varchar(100),
    tax_number  varchar(30),
    currency    char(3)       NOT NULL,
    rate        numeric(19,8) NOT NULL CHECK (rate > 0),
    note        varchar(200),
    lines       jsonb         NOT NULL,
    net         numeric(19,4) NOT NULL,
    tax         numeric(19,4) NOT NULL,
    withheld    numeric(19,4) NOT NULL,
    total       numeric(19,4) NOT NULL,
    local_total numeric(19,4) NOT NULL,
    version     int           NOT NULL DEFAULT 0,
    created_by  varchar(50)   NOT NULL,
    created_at  timestamptz   NOT NULL,
    updated_by  varchar(50)   NOT NULL,
    updated_at  timestamptz   NOT NULL
);
COMMENT ON COLUMN demo_order.choices IS 'The choices it was made with, by the name of the option. They stay when the company chooses otherwise.';

CREATE TABLE demo_task (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id     bigint      NOT NULL REFERENCES demo_order (id),
    order_number varchar(20) NOT NULL,
    version      int         NOT NULL DEFAULT 0,
    created_by   varchar(50) NOT NULL,
    created_at   timestamptz NOT NULL,
    updated_by   varchar(50) NOT NULL,
    updated_at   timestamptz NOT NULL
);
CREATE INDEX demo_task_order ON demo_task (order_id);
