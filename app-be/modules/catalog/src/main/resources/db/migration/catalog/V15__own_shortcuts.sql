-- The shortcuts that a system administrator set differently from the product (02-design/shortcuts-of-users.md).
ALTER TABLE system_account ADD COLUMN shortcuts jsonb;
COMMENT ON COLUMN system_account.shortcuts IS 'Keys by the name of the action, such as {"list.new": "alt+a"}. Null when nothing was changed.';
