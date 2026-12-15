// TC_GRBI_085: Thermal invoice prints Total MRP and Savings = Total MRP - Net amount
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: SUPPORTING
// Preconditions:
//   - Data: sale bill: item A Qty 2 M.R.P 50 Rate 45; item B Qty 1 M.R.P 100 Rate 90
//   - Manual steps: Print with the Thermal invoice template -> Preview
//   - KB: jira:MBC-17681 (saving = MRP minus total amount; Total MRP must be correct), jira:MBC-14292 and MBC-16539 (Total MRP and Savings variables on Thermal template), jira:MBC-16823 (check saving amount printing)
// Expected:
//   - Total MRP = 2 x 50 + 100 = 200.00; Net = 180.00; Savings ('You saved') = 20.00
// Sources: jira:MBC-17681/14292/16539 (from the case); TC_GRBI_086 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Thermal print Savings → bill item A 2 x (MRP 50, rate 45) + item B 1 x (MRP 100, rate 90) → print preview with the Thermal template → Total MRP 200.00, Net 180.00, You saved 20.00', { tag: ['@TC_GRBI_085', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'No QA items with MRP 50/rate 45 and MRP 100/rate 90, and the Thermal template selection / print preview text was never recorded (preview is a PDF/iframe)');
  app.meta({ id: 'TC_GRBI_085', createsData: false });
  // Open the QA test company QA GST Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(2);
  // Not established (see the fixme reason):
  //   bill the two items, save, Select Format = Thermal, Preview
  //   Total MRP 200.00 = 2 x 50 + 100; Net 180.00; Savings 20.00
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
