# Appliance electricity estimates

The power consumption calculator uses three independent estimation methods.

- **Average power:** annual kWh = watts × hours/day × 365 / 1,000. Day and 30-day totals preserve the original calculator.
- **Measured cycle:** annual kWh = measured kWh per completed cycle × actual annual cycles + separately measured annual standby energy (optional). Do not add standby that was already captured. A plug meter may omit energy used by an external water heater.
- **Annual label:** take the printed kWh/year directly. If adapting to a different frequency, use the actual label's reference cycles. With known fixed annual standby S, estimate S + (annual label kWh − S) × actual cycles / reference cycles. When S is unknown, proportional scaling of the entire annual rating is explicitly an approximation. It can understate standby consumption at low usage. Do not add standby to the annual label.
- Divide annual values by 365 for the daily average and multiply by 30 for the 30-day average. The 30-day estimate intentionally is not one-twelfth of a year.
- Energy cost = estimated kWh × user-entered tariff. No automatic currency conversion, tiered rates, taxes, service charges or water tariffs.
- Water = actual cycles × water per cycle; 1 US gallon = 3.785411784 liters. Capacity is independent metadata and is never used to multiply or divide energy.
- Comparing appliances is most useful when the same test programme, usage, tariff and measurement boundary are used. Confirm exact model, suffix, region and label standard; physical loading capacity and certified test capacity can differ.

## Primary-source verification (31 December 2026)

The submitted model-specific claim was independently checked rather than relying on an external outreach link:

| Source | Model/family | Capacity | Annual energy |
|---|---|---:|---:|
| [EPA ENERGY STAR certificate](https://www.energystar.gov/productfinder/product/certified-residential-dishwashers/details/2453143/export/pdf) | FFBD2420US | 8 place settings | 240 kWh |
| [Frigidaire Use & Care manual, p. 3](https://frigidaire.bynder.com/asset/53ead591-34b3-40ea-bef1-1f1c090342dc/16176000A79959-6710024753_FFBD2420-FRIGIDAIRE-ELECTROLUX24E5_04W2026-8-3PFAS-pdf.pdf#page=3) | FFBD2420 family | 10 place settings | — |
| [Frigidaire Canadian product specification](https://www.frigidaire.ca/Kitchen/Dishwashers/Dishwasher/FFBD2420US/) | FFBD2420US | 12 place settings | 240 kWh |
| [EPA ENERGY STAR certificate](https://www.energystar.gov/productfinder/product/certified-residential-dishwashers/details/2503048/export/pdf/download) | FFCD2413 family | 12 place settings | 240 kWh |

The [manufacturer-linked US EnergyGuide](https://frigidaire.bynder.com/asset/dc6f4c85-c11f-4bfb-a372-ee3f5c8d71d1/FFBD2420U_EG-pdf.pdf) reports 240 kWh/yr and $34/year at $0.14 per kWh, rounded from $33.60. [Current ENERGY STAR dishwasher methodology](https://www.energystar.gov/products/dishwashers/key_product_criteria) says 215 annual cycles, including standby, water heating and machine energy within the standardized estimate. Not all regions/appliances use this reference count (e.g. the [DOE test procedure](https://www.energy.gov/sites/default/files/2022-12/dishwashers%20TP%20FR.pdf) provides a different count for Appendix C2). The calculator keeps the reference editable and does not assert which capacity figure is the universal physical maximum.

Energy labels themselves are test estimates, not guarantees of household bills. These examples are for explaining the methodology, not recommendations to purchase either appliance.

## Verification

Run the existing CI gates (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`). The calculator tests include 304 cross-product formula scenarios, validation and comparison cases. The optional real-browser smoke test is `scripts/appliance-energy-browser.py`; with Python Playwright and Chromium installed, start the Next app and run `YUITILITY_URL=http://localhost:3000 python scripts/appliance-energy-browser.py`. It drives the public tool and embed in 390px and 1280px viewports (all calculation modes, validation, copy, compare, and overflow). Set `YUITILITY_BROWSER_EXECUTABLE` for an alternative Chromium binary and `YUITILITY_ARTIFACTS` for an optional screenshot directory.
