// TC_CSAL_069: Editing MOP amount after a sale return is adjusted recalculates the balance correctly (MBC-18968)
// Source YAML: test-cases/trades/common_sale.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: sale bill 10000 with MOP 5000; sale return 1000 adjusted against the bill
//   - Manual steps: edit sale bill -> MOP 5000 -> 6000 -> Save -> check balance
//   - KB: jira:MBC-18968 (open bug, To Do)
// Expected:
//   - Balance = 10000 - 6000 - 1000 = 3000.00
// Sources: jira:MBC-18968 (from the case); TC_CSAL_068 (part payment)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('MOP edit after an adjusted sale return (MBC-18968) → sale bill 10000 with MOP 5000 → sale return 1000 adjusted → edit bill MOP 5000 -> 6000 → save → balance 3000.00', { tag: ['@TC_CSAL_069', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Open bug MBC-18968 (To Do); the data chain (bill of 10000 paid 5000, a sale return of 1000 adjusted against it) and the Mode of Payment edit of a saved bill / its balance field were never recorded');
  app.meta({ id: 'TC_CSAL_069', createsData: false });
  // Open the QA test company QA Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA Grocery');
  // Control Room: Allow Modifications and Deletion in Sale = Yes for this test (the saved bill is edited; put back after it)
  await app.ensureSetting('Allow Modifications and Deletion in Sale = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(2);
  // Not established (see the fixme reason):
  //   bill 10000.00, Mode of Payment Cash 5000, save
  //   Sale Return 1000 against the bill, adjusted
  //   edit the bill: Mode of Payment 6000, save; balance = 10000 - 6000 - 1000 = 3000.00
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
