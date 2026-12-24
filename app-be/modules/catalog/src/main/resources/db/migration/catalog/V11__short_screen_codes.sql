-- The code of ADR 0025. The packages hold the number of a program, so they keep it.
UPDATE program SET code = 'MDM_CMP_PTN' WHERE code = 'PARTNER';
