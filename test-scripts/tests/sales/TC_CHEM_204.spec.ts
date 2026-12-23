// TC_CHEM_204: Prescription load drops expired items before they reach the bill grid
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: prescription with QA_BATCH_ITEM (only batch expired) and QA_OK_ITEM (valid batch)
//   - Manual steps: Sale > Bill -> patient -> Prescription List -> pick the prescription
//   - KB: system-kb/modules/chemist.md 'Load a prescription in a sale' (BillSales/Loadprecription returns batch-allocated items; expired items are dropped, processout.transaction.component.ts:2854-2900)
// Expected:
//   - Only QA_OK_ITEM is loaded; the expired item is not added
// Sources: system-kb/modules/chemist.md (from the case); TC_040
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Prescription load drops expired items → QA GST Chemist bill → patient → Prescription List → prescription with an expired-only item and a valid item → only the valid item is loaded', { tag: ['@TC_CHEM_204', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'No prescription with QA_BATCH_ITEM (only batch expired) and QA_OK_ITEM exists, and the Prescription List picker in the sale bill was never recorded in a passing spec');
  app.meta({ id: 'TC_CHEM_204', createsData: false });
  // Open the QA test company QA GST Chemist (the library puts it back to its baseline first)
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Close the item list if it opened by itself
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  // Patient Name (Patient & Doctor Name Must = Yes in QA GST Chemist)
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(2);
  await app.clickText('Sample Patient', { insideModal: true });
  await app.sleep(2);
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Not established (see the fixme reason):
  //   open Prescription List from the bill, pick the prescription
  //   row 1 = QA_OK_ITEM; QA_BATCH_ITEM not added (processout.transaction.component.ts:2854-2900)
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
