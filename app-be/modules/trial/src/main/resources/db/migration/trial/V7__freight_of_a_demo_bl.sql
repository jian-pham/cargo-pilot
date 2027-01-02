-- The freight of a demo bill of lading gets a third table and lines with a rate, a quantity and a currency.
ALTER TABLE demo_bl
    ADD COLUMN agent_charges jsonb         NOT NULL DEFAULT '[]',
    ADD COLUMN agent_balance numeric(19,4) NOT NULL DEFAULT 0;
ALTER TABLE demo_bl
    ALTER COLUMN agent_charges DROP DEFAULT,
    ALTER COLUMN agent_balance DROP DEFAULT;

-- A line from before is one of its amount. This script cannot know the currency of the company, so the line has none, which means that one, until the bill is saved again. A cost has no percentage.
CREATE FUNCTION freight_from_before(lines jsonb) RETURNS jsonb LANGUAGE sql AS $$
    SELECT coalesce(jsonb_agg(jsonb_build_object('code', 'OTH', 'name', line.sent -> 'description', 'unit', 'BILL', 'rate', line.sent -> 'amount', 'quantity', 1, 'exchangeRate', 1,
        'vatPercent', line.sent -> 'vatPercent', 'amount', line.sent -> 'amount', 'localAmount', line.sent -> 'amount') ORDER BY line.at), '[]')
    FROM jsonb_array_elements(lines) WITH ORDINALITY AS line (sent, at)
$$;
UPDATE demo_bl SET charges = freight_from_before(charges), costs = freight_from_before(costs);
DROP FUNCTION freight_from_before(jsonb);
