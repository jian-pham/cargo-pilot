-- What the fields of a company offer to choose from (02-design/choice-lists.md). Which lists there are is in the source.
CREATE TABLE choice (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    list_code  varchar(50)  NOT NULL,
    code       varchar(20)  NOT NULL CHECK (code ~ '^[A-Z0-9-]+$'),
    name       varchar(100) NOT NULL,
    names      jsonb        NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(names) = 'object'),
    sort_order int          NOT NULL CHECK (sort_order >= 0),
    active     boolean      NOT NULL DEFAULT true,
    product    boolean      NOT NULL DEFAULT false,
    remark     varchar(200),
    version    int          NOT NULL DEFAULT 0,
    created_by varchar(50)  NOT NULL,
    created_at timestamptz  NOT NULL,
    updated_by varchar(50)  NOT NULL,
    updated_at timestamptz  NOT NULL,
    UNIQUE (list_code, code)
);
COMMENT ON COLUMN choice.product IS 'It came with a release, so it is never deleted.';
COMMENT ON COLUMN choice.remark IS 'For people only. No code reads it.';

-- One screen instead of two. ADMIN has its permissions at once, as it has every control.
UPDATE program SET name = 'Choice lists', names = '{"vi": "Danh sách lựa chọn"}', permission = 'choice-list:read' WHERE code = 'ADM_SYS_MCD';
DELETE FROM program WHERE code = 'ADM_SYS_SCD';

INSERT INTO program_control (program_code, code, name, names, sort_order) VALUES
    ('ADM_SYS_MCD', 'choice-list:read', 'See choice lists', '{"vi": "Xem danh sách lựa chọn"}', 10),
    ('ADM_SYS_MCD', 'choice-list:write', 'Change choice lists', '{"vi": "Sửa danh sách lựa chọn"}', 20);
