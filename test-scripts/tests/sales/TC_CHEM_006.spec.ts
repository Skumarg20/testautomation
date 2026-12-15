// TC_CHEM_006: Chemist company: automatic free scheme is not applied on the sale bill even when Free Qty in Sale = Yes
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > Sale > Free Quantity Required in Sale (CR 188) = Yes
//   - Data: an item with a batch-level scheme 5+1
//   - Manual steps: Sale > Bill -> Create -> party -> add the item -> qty 5
//   - KB: transaction-flow.md 7y gate 2 (!this.isChemist, isChemist = bustype == 5, processout.transaction.component.ts:818, 13565); transaction-flow.md 7ac section 6
// Expected:
//   - No free quantity is filled automatically for business type 5 (gate isChemist fails); the user may still type free qty manually
//   - Same bill in a Pharma (type 13) company with the same settings fills free qty 1 automatically
// Sources: backend/knowledge/control_room.yaml business_type_notes (Chemist: no automatic free scheme); TC_040 (chemist bill), TC_032 (item entry)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Chemist sale bill without automatic free scheme → QA GST Chemist → Free Quantity Required in Sale = Yes → party + patient → item with batch scheme 5+1, Qty 5 → no free quantity is filled automatically', { tag: ['@TC_CHEM_006', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'No QA item has a batch-level scheme 5+1 (QA GST Chemist and QA GST Pharma Distribution data); the Free cell id of the sale grid is not recorded, so the "no free qty" check cannot be written');
  app.meta({ id: 'TC_CHEM_006', createsData: false });
  // Open the QA test company QA GST Chemist (the library puts it back to its baseline first)
  await app.useCompany('QA GST Chemist');
  // Control Room: Free Quantity Required in Sale = Yes for this test (the Free column; automatic free scheme needs it; put back after it)
  await app.ensureSetting('Free Quantity Required in Sale = Yes');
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
  // Product cell, row 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Take QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  await app.press('Enter', { note: 'Take the batch' });
  await app.sleep(1.5);
  // Near-expiry confirmation, if shown: Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  // Qty 5
  await app.fill('#txt-unitToEnteredValue-0', '5');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.2);
  // Keep the rate
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.2);
  // 'Update Change Rate', if shown: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  // Not established (see the fixme reason):
  //   replace QA_Item_GST12 by an item whose batch has scheme 5+1
  //   assert the Free cell of row 1 stays 0 (isChemist gate, processout.transaction.component.ts:818)
  //   repeat in QA GST Pharma Distribution: Free 1 is filled automatically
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
