// TC_GRBI_169: Counter Sale uses MRP divided by conversion: MRP 120 per box of 12 bills 10 per piece
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Multi unit on, 2 units, 2353 = 1
//   - Data: item PCS / BOX 12, MRP 120, sale rate 100
//   - Manual steps: Sale > Counter Sale -> add item -> 6 pieces
//   - KB: item-master-flow.md salerate (countersale.component.ts:2558-2566 returns MRP, divided by conversion with 2 units and rateInUnit 1)
// Expected:
//   - Rate = 120 / 12 = 10.00 (MRP based, not sale rate); Amount = 60.00
// Sources: countersale.component.ts:2558 (from the case); TC_CSAL_114 (Counter Sale, passed)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Counter Sale MRP per piece → Counter Sale, multi unit 2 units, Rate in Unit = Unit2 → PCS/BOX 12 MRP 120 → 6 pieces → Rate 10.00, Amount 60.00', { tag: ['@TC_GRBI_169', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'no QA item has two units (PCS / BOX with conversion 12 or 15); Multi Unit Required In Sale is one-way, and the unit-2 quantity cell of the sale grid was never recorded; the Counter Sale grid cells were never recorded');
  app.meta({ id: 'TC_GRBI_169', createsData: false });
  // Open the QA test company QA Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA Grocery');
  // Control Room: Counter Sale = Yes for this test (Alt+A; put back after it)
  await app.ensureSetting('Counter Sale = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  // Not established (see the fixme reason):
  //   customer 1, item PCS/BOX 12 MRP 120, 6 pieces
  //   Rate 120 / 12 = 10.00, Amount 60.00
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
});
