-- The menu has three levels: area, group, screen. Two tables, so the keys alone keep it at exactly three.
CREATE TABLE menu_area (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code       varchar(30)  NOT NULL UNIQUE,
    name_en    varchar(100) NOT NULL,
    name_vi    varchar(100) NOT NULL,
    sort_order int          NOT NULL,
    version    int          NOT NULL DEFAULT 0,
    created_by varchar(50)  NOT NULL DEFAULT 'system',
    created_at timestamptz  NOT NULL DEFAULT now(),
    updated_by varchar(50)  NOT NULL DEFAULT 'system',
    updated_at timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE menu_group (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    menu_area_id bigint       NOT NULL REFERENCES menu_area,
    code         varchar(30)  NOT NULL UNIQUE,
    name_en      varchar(100) NOT NULL,
    name_vi      varchar(100) NOT NULL,
    sort_order   int          NOT NULL,
    version      int          NOT NULL DEFAULT 0,
    created_by   varchar(50)  NOT NULL DEFAULT 'system',
    created_at   timestamptz  NOT NULL DEFAULT now(),
    updated_by   varchar(50)  NOT NULL DEFAULT 'system',
    updated_at   timestamptz  NOT NULL DEFAULT now()
);

INSERT INTO menu_area (code, name_en, name_vi, sort_order) VALUES ('MASTER', 'Master data', 'Dữ liệu gốc', 10);
INSERT INTO menu_group (menu_area_id, code, name_en, name_vi, sort_order)
SELECT id, 'COMPANIES', 'Companies', 'Doanh nghiệp', 10 FROM menu_area WHERE code = 'MASTER';

ALTER TABLE program ADD COLUMN menu_group_id bigint REFERENCES menu_group;
UPDATE program SET menu_group_id = (SELECT id FROM menu_group WHERE code = 'COMPANIES');
ALTER TABLE program ALTER COLUMN menu_group_id SET NOT NULL;
