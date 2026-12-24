-- The code of ADR 0025, as in the database of each tenant. Only built screens are here, because a package sells nothing else.
UPDATE program SET code = 'MDM_CMP_PTN' WHERE code = 'PARTNER';
