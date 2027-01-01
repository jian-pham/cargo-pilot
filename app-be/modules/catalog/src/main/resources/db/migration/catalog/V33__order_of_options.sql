-- In which order the logic options of a record run for a company (ADR 0041). Only what was set; anything else has the order of the product.
ALTER TABLE tenant ADD COLUMN step_orders jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(step_orders) = 'object');
COMMENT ON COLUMN tenant.step_orders IS 'By the name of the record, the names of its options, such as {"demo order": ["demo.currency", "demo.tax"]}. A release that renames a record or an option changes these too.';
