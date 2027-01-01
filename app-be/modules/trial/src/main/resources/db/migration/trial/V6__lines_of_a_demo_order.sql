-- The lines of an order get a table of their own (ADR 0043). V5 is the demo bill of lading, made at the same time: release both together.
CREATE TABLE demo_order_line (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id    bigint        NOT NULL REFERENCES demo_order (id),
    place       int           NOT NULL,
    description varchar(200)  NOT NULL,
    amount      numeric(19,4) NOT NULL,
    vat_percent numeric(5,2)  NOT NULL,
    version     int           NOT NULL DEFAULT 0,
    created_by  varchar(50)   NOT NULL,
    created_at  timestamptz   NOT NULL,
    updated_by  varchar(50)   NOT NULL,
    updated_at  timestamptz   NOT NULL
);
CREATE INDEX demo_order_line_order ON demo_order_line (order_id);

INSERT INTO demo_order_line (order_id, place, description, amount, vat_percent, created_by, created_at, updated_by, updated_at)
SELECT o.id, line.at - 1, line.sent ->> 'description', (line.sent ->> 'amount')::numeric, (line.sent ->> 'vatPercent')::numeric, o.created_by, o.created_at, o.updated_by, o.updated_at
FROM demo_order o CROSS JOIN LATERAL jsonb_array_elements(o.lines) WITH ORDINALITY AS line (sent, at)
ORDER BY o.id, line.at;

ALTER TABLE demo_order DROP COLUMN lines;
