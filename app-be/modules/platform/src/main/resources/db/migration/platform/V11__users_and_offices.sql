-- What a user and an office need before administrators manage them (users-and-offices.md). Everybody who exists reads English until
-- somebody says otherwise: the language of the screens is in the address and was never stored.
ALTER TABLE app_user ADD COLUMN language varchar(5) NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'vi'));

-- Never deleted, because records name it. No call changes this yet.
ALTER TABLE office ADD COLUMN active boolean NOT NULL DEFAULT true;
