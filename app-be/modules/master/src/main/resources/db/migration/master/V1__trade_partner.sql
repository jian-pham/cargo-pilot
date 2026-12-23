CREATE TABLE trade_partner (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code       varchar(20)  NOT NULL UNIQUE,
    name       varchar(200) NOT NULL,
    tax_id     varchar(30),
    address    varchar(500),
    email      varchar(200),
    active     boolean      NOT NULL DEFAULT true,
    version    int          NOT NULL DEFAULT 0,
    created_by varchar(50)  NOT NULL,
    created_at timestamptz  NOT NULL,
    updated_by varchar(50)  NOT NULL,
    updated_at timestamptz  NOT NULL
);
