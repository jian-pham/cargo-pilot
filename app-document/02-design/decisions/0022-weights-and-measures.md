# 0022. Weights and volumes are stored in kilograms and cubic metres

- **Date:** 2026-12-23
- **Status:** Proposed, waiting for the owner. Nothing here is built.

## Context

Offices in Canada and Mexico meet customers and carriers who write pounds and cubic feet. A number without its unit cannot be
compared, and converting back and forth changes it: 1000 lb becomes 453.592 kg and must not come back as 999.99 lb.

## Decision

1. **What the user typed is kept, with its unit.** Beside it stands the value in the base unit: kilogram or cubic metre.
   Sums, comparisons and freight use the base value only.
2. Columns: `gross_weight numeric(14,3)`, `gross_weight_unit`, `gross_weight_kg numeric(14,3)`; the same for the volume with `_cbm`.
3. The units are an enum: `KG`, `LB`, `CBM`, `CFT`. An unknown unit is refused.
4. **The backend converts, in one place in `common`**, with exact factors: 1 lb = 0.45359237 kg, 1 ft³ = 0.028316846592 m³.
   Always from the typed value, never from a converted one. Three decimals, `HALF_UP`.
5. API: `{ "value": "1000", "unit": "LB", "base": "453.592" }`. The numbers are text, as in [ADR 0020](0020-money-and-exchange-rates.md). A
   request has no `base`; the backend works it out.
6. A document prints what was typed. A total over mixed units is in the base unit.

## Rejected alternatives

- **Only the base unit.** The user types 1000 lb and may later read another number.
- **Only the typed value and unit.** Each sum and filter in SQL would have to convert.

## Open questions

1. Which unit does a new form propose? **Recommended: a setting of the office**, kg and CBM unless changed.
2. Is weight or volume part of the first shipment? The [shipment file](../../01-business/shipment.md) has neither. **Recommended: add gross
   weight, volume and number of packages**, because freight is charged by them.
