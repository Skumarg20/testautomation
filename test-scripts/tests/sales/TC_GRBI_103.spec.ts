// TC_GRBI_103: Weighing barcode with separator '@': '000001@0.2' adds item 000001 with quantity 0.2
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Barcode Required = Master wise; Weighing Scale Configuration Separator = '@', Barcode width blank
//   - Data: loose item with barcode 000001, Unit in Decimal = Y, rate 250 per kg, stock 10
//   - Manual steps: Sale > Bill > Create -> party -> scan/type '000001@0.2' + Enter in the barcode cell
//   - KB: 09-inventory-barcode-batch-serial.md CALC-INV-01 (DefQty = numeric tail after separator; DefQty > 0 wins); processout.transaction.component.ts:8111-8139 scanBarcode (split(separator)[0] = barcode, [1] = qty); jira:MBC-16751 (barcode format nnnnnn@0.2)
// Expected:
//   - Item with barcode 000001 is added; Qty = 0.2
//   - Amount = 0.2 x 250 = 50.00
// Sources: CALC-INV-01, processout.transaction.component.ts:8111-8139 (from the case); TC_GRBI_129 (barcode cell, passed)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Weighing barcode with \'@\' → Barcode Required = Master wise, separator @ → scan 000001@0.2 → item 000001 Qty 0.2 → Qty 0.2, Amount 0.2 x 250 = 50.00', { tag: ['@TC_GRBI_103', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'no QA item has barcode 000001/000003 with Unit in Decimal, and the Weighing Scale Configuration (separator, barcode width, divide quantity) was never recorded');
  app.meta({ id: 'TC_GRBI_103', createsData: false });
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
  //   Qty 0.2, Amount 0.2 x 250 = 50.00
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
