// TC_GRBI_105: Fixed-width weighing barcode: width 6, scan '0000011250' -> barcode 000001, qty 1250
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Weighing Scale Configuration Separator blank, Barcode width = 6, Divide barcode quantity = 0 or 1
//   - Data: item barcode 000001 (Unit in Decimal = N), rate 2 per gram-unit, stock 5000
//   - Manual steps: Sale > Bill -> scan '0000011250'
//   - KB: processout.transaction.component.ts:8131-8135 (barcode = substring(0, barcodewidth), DefQty = rest); CALC-INV-01
// Expected:
//   - Item 000001 is added with Qty = 1250
//   - Amount = 1250 x 2 = 2500.00
// Sources: CALC-INV-01, processout.transaction.component.ts:8111-8139 (from the case); TC_GRBI_129 (barcode cell, passed)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Fixed-width weighing barcode → barcode width 6 → scan 0000011250 → item 000001 Qty 1250 → Qty 1250, Amount 1250 x 2 = 2500.00', { tag: ['@TC_GRBI_105', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'no QA item has barcode 000001/000003 with Unit in Decimal, and the Weighing Scale Configuration (separator, barcode width, divide quantity) was never recorded');
  app.meta({ id: 'TC_GRBI_105', createsData: false });
  // Open the QA test company QA Billing General (the library puts it back to its baseline first)
  await app.useCompany('QA Billing General');
  // Control Room: Barcode Required = Master wise for this test (barcode cell in the sale grid; put back after it)
  await app.ensureSetting('Barcode Required = Master wise');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(2);
  // Not established (see the fixme reason):
  //   type the weighing barcode in the barcode cell + Enter (TC_GRBI_129 pattern)
  //   Qty 1250, Amount 1250 x 2 = 2500.00
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
