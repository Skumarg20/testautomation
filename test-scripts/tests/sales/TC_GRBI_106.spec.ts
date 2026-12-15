// TC_GRBI_106: Divide barcode quantity 1000 on a decimal item: '0000011250' gives 1.25 kg
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Barcode width = 6, Divide barcode quantity = 1000
//   - Data: item barcode 000001, Unit in Decimal = Y, rate 80 per kg
//   - Manual steps: Sale > Bill -> scan '0000011250'
//   - KB: CALC-INV-01 (for decimal items with dividebarcodequnatity > 1: DefQty = DefQty / dividebarcodequnatity)
// Expected:
//   - Qty = 1250 / 1000 = 1.25
//   - Amount = 1.25 x 80 = 100.00
// Sources: CALC-INV-01, processout.transaction.component.ts:8111-8139 (from the case); TC_GRBI_129 (barcode cell, passed)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Divide barcode quantity 1000 → width 6 → scan 0000011250 on a decimal item → Qty 1.25 → Qty 1.25, Amount 1.25 x 80 = 100.00', { tag: ['@TC_GRBI_106', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'no QA item has barcode 000001/000003 with Unit in Decimal, and the Weighing Scale Configuration (separator, barcode width, divide quantity) was never recorded');
  app.meta({ id: 'TC_GRBI_106', createsData: false });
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
  //   Qty 1.25, Amount 1.25 x 80 = 100.00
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
