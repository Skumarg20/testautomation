// TC_CHEM_030: MFG date later than expiry date is rejected in the purchase batch window
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (written by hand from the draft case; this spec is the source)
// Module: purchase   Priority: p1   Category: CORE
// Tags: trade:chemist, trade:pharma, mfg-date, expiry, purchase, negative
// Preconditions:
//   - Settings: MFG Date and Expiry Date required = Yes (registry 165 isMfgDateRequired, 166 Expiry Date)
//   - Data: Mfg 05/2027, Expiry 04/2027 on a new batch of QA_BATCH_ITEM (QA Pharma Distribution)
//   - KB: opening-balance-and-ecommerce.md 2.4 (mfg date after expiry -> Global.MfgDateError / Global.ExpiryDateError); TransactionInBatchComponent onMfrDateBlur
// Expected:
//   - MFG/expiry date error is shown and the batch row is not accepted until fixed
// Destructive: yes (nothing is saved: the bill is closed without saving)
// Sources: backend/knowledge/trades.yaml (batch window fields 'Mfg Date' setting 165, 'Exp Date' 166/176), backend/knowledge/purchase.yaml
//   (Purchase Bill settings 'Configure (Expiry & MFG)'); steps copied from test-scripts/tests/purchase/TC_CHEM_027.spec.ts and
//   TC_CHEM_145.spec.ts (new batch, expiry typed MMYY in the batch cell flow).
import { test, expect } from '../../lib/fixtures';

test('MFG date after expiry is rejected → QA Pharma Distribution → New Purchase Bill → QA_Supplier → QA_BATCH_ITEM new batch → Expiry 04/2027 → MFG 05/2027 → MFG/expiry date error, row not accepted', { tag: ['@TC_CHEM_030', '@p1', '@purchase'] }, async ({ app }) => {
  test.fixme(true, 'Not established: the Control Room label of setting 165 (MFG date required), the id of the MFG Date cell in the purchase batch flow and the text of Global.MfgDateError / Global.ExpiryDateError (KB gives only the keys). Record the MFG step once, then remove this line.');
  app.meta({ id: 'TC_CHEM_030', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  await app.ensureSetting('Expiry Date Required = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-C030-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice date today
  await app.press('Enter');
  await app.sleep(2);
  // Item QA_BATCH_ITEM
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_BATCH_ITEM', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Batch cell: new batch QA_B_M30
  await app.assertVisible('#txt-batchLinkID-0', { note: 'Batch cell' });
  await app.fill('#txt-batchLinkID-0', 'QA_B_M30', { insideModal: true });
  await app.press('Enter', { target: '#txt-batchLinkID-0' });
  await app.sleep(2);
  // Expiry 04/2027
  await app.press('Control+a', { target: 'input[id^="txt-expiryDate"]', optional: true });
  await app.fill('input[id^="txt-expiryDate"]', '04/27', { optional: true, insideModal: true });
  await app.press('Enter', { optional: true });
  await app.sleep(1);
  // MFG 05/2027 (later than the expiry) - cell id not recorded yet
  await app.press('Control+a', { target: 'input[id^="txt-mfgDate"]', optional: true });
  await app.fill('input[id^="txt-mfgDate"]', '05/27', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.screenshot('TC_CHEM_030_bad');
  // The row is not accepted: the cursor does not move on to Qty
  await app.assertNotVisible('#txt-quantity-0:focus');
  // Fix the MFG date to 03/2027 (before the expiry): now accepted
  await app.press('Control+a', { target: 'input[id^="txt-mfgDate"]' });
  await app.fill('input[id^="txt-mfgDate"]', '03/27', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-quantity-0');
  await app.screenshot('TC_CHEM_030_ok');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
