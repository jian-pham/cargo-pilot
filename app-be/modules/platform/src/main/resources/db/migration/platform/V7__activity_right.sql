-- The history of actions (ADR 0019). Its screen comes with the frontend: a row in program would show an entry that opens nothing.
INSERT INTO role_permission SELECT code, 'activity:read' FROM role WHERE code = 'ADMIN';
