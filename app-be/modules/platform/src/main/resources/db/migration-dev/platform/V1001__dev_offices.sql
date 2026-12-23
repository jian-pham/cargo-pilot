INSERT INTO office (code, name, time_zone) VALUES
    ('SGN', 'Ho Chi Minh City', 'Asia/Ho_Chi_Minh'), ('YYZ', 'Toronto', 'America/Toronto');

UPDATE app_user SET office_code = CASE login_id WHEN 'ops' THEN 'YYZ' ELSE 'SGN' END WHERE login_id IN ('admin', 'ops', 'acc', 'viewer');
