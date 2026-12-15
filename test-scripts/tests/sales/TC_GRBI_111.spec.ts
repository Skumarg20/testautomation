// TC_GRBI_111: POS: weighing barcode is found and quantity picked (regression MBC-16750 'Barcode Not Found')
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Weighing Scale Required = Yes; Separator '@'
//   - Data: loose item barcode 000003, Unit in Decimal = Y, rate 400
//   - Manual steps: Sale > POS -> scan '000003@0.35'
//   - KB: jira:MBC-16750 (Bug, To Do: weighing barcode in POS shows 'Barcode Not Found'); CALC-INV-01
// Expected:
//   - No 'Barcode Not Found' error; item added with Qty 0.35 and Amount 140.00
// Sources: jira:MBC-16750 (from the case)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('POS weighing barcode (MBC-16750) → Weighing Scale Required = Yes, separator @ → POS → scan 000003@0.35 → no \'Barcode Not Found\', Qty 0.35, Amount 140.00', { tag: ['@TC_GRBI_111', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'POS? = No in every QA company and it is one-way (the library never turns it on, the test would be skipped); the POS grid, Disc./rate cells and Mode of Payment rows were never recorded (siblings TC_GRBI_185/205 are not-run AI scripts); no QA item has barcode 000001/000003 with Unit in Decimal, and the Weighing Scale Configuration (separator, barcode width, divide quantity) was never recorded');
  app.meta({ id: 'TC_GRBI_111', createsData: false });
  // Open the QA test company QA Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA Grocery');
  // Control Room: POS? = Yes for this test (one-way: the library never turns it on, so the test is SKIPPED until a QA company with POS has been made; put back after it)
  await app.ensureSetting('POS? = Yes');
  // Control Room: Weighing Scale Required = Yes for this test (weighing barcode; put back after it)
  await app.ensureSetting('Weighing Scale Required = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.openScreen('sale_pos');
  await app.waitText('POS');
  // Not established (see the fixme reason):
  //   scan 000003@0.35
  //   Qty 0.35, Amount 0.35 x 400 = 140.00, no Barcode Not Found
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
