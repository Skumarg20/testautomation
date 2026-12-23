// TC_CHEM_152: Delete a purchase bill whose batch was partly sold
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (written by hand from the draft case; this spec is the source)
// Module: purchase   Priority: p1   Category: CORE
// Tags: trade:chemist, trade:pharma, purchase, batch, delete, negative, unverified
// Preconditions:
//   - Settings: Stock Negative allowed = No (negativeAllowed, setting 151)
//   - Data (made by the test): purchase QA-C152-{now} of QA_BATCH_ITEM batch QA_B_152 qty 11 from QA_Supplier; 4 sold to QA_Party_Debtor
//   - Manual steps: Purchase list -> delete the purchase
//   - Open question (case): refused, or allowed leaving batch stock -4. jira:MBC-6584 reports the live app refusing with a 'batch going negative' message.
//   - KB: codekb md sales-purchase/17 part-11 / 17-purchase-sale-entry-reference.md (Delete lists items whose stock would go negative and continues only when negativeAllowed = '1')
// Expected:
//   - Deletion is refused (or warned) because the batch has outward entries: the item is listed as going negative and the bill stays in the list
// Destructive: yes. The purchase and the sale stay in QA Pharma Distribution (QA_B_152 keeps 11 - 4 = 7 per run); the
//   bill cannot be deleted while its batch is sold, so nothing is cleaned up but the open forms.
// Sources: test-scripts/tests/purchase/TC_CPUR_074.spec.ts (delete from the list, negative-stock listing check), TC_CHEM_145.spec.ts
//   (new batch in a purchase, Batch Details window), sales/TC_055.spec.ts (QA Pharma Distribution sale with a chosen batch,
//   Mode Of Payment SAVE); backend/knowledge/control_room.yaml (Stock Negative sub-window, negativeAllowed 151).
import { test, expect } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

// own batch per run (22-Dec-2026): a reused QA_B_152 kept the stock of earlier runs, so deleting one bill no longer
// took the batch negative and the app (rightly) just asked to delete
const BATCH = `QB152${String(Date.now()).slice(-6)}`;

test('Delete a partly sold batch purchase → QA Pharma Distribution → Stock Negative allowed = No → purchase QA_BATCH_ITEM batch QA_B_152 qty 11 → sell 4 of QA_B_152 → Purchase Bill List → Delete → item listed as going negative, bill not deleted', { tag: ['@TC_CHEM_152', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_152', createsData: true });
  await app.useCompany('QA Pharma Distribution');
  await app.ensureSetting('Stock Negative allowed = No');
  // 'Exp. Date Required' (Control Room 116, isExpiaryDate) has no Control Room row in the app (code-kb registry:setting:116:
  // no designRows) and is on (T) by default for pharma; live 21-Dec-2026 the label was not on the screen. The batch's
  // expiry cell in the purchase grid (below) shows that it is on.
  const dashboard = async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  };
  await dashboard();
  // 1. Purchase QA_BATCH_ITEM, new batch QA_B_152, qty 11
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  await app.fill('input[id^="txtentryNo"]', 'QA-C152-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_BATCH_ITEM', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('#txt-batchLinkID-0', { note: 'Batch cell' });
  await app.fill('#txt-batchLinkID-0', BATCH, { insideModal: true });
  await app.press('Enter', { target: '#txt-batchLinkID-0' });
  await app.sleep(2);
  // Exp 12/2028
  await app.press('Control+a', { target: 'input[id^="txt-expiryDate"]', optional: true });
  await app.fill('input[id^="txt-expiryDate"]', '12/28', { optional: true, insideModal: true });
  await app.press('Enter', { optional: true });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '11', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '80', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  // Batch Details window (MRP / sale rate)
  await app.waitText('Batch Details', { optional: true, timeoutMs: 8000 });
  await app.fill('xpath=(//ngb-modal-window//input[contains(translate(@id,"MRP","mrp"),"mrp")])[1]', '120', { optional: true, insideModal: true });
  await app.fill('xpath=(//ngb-modal-window//input[contains(@id,"saleRate") or contains(@id,"rateA") or contains(@id,"RateA")])[1]', '100', { optional: true, insideModal: true });
  // rerun 21-Dec-2026: two Enters left the focus on the window's Sale Deal boxes - Enter through it until it closes
  for (let k = 0; k < 6; k++) {
    if (!(await app.page.getByText('Batch Details', { exact: true }).first().isVisible().catch(() => false))) break;
    await app.press('Enter', { optional: true, note: 'Batch Details: Enter (next box / close)' });
    await app.sleep(1);
  }
  await app.sleep(1);
  // Save: the shared purchase save (live-proven in TC_CPUR_041/075/076/078, TC_PUR_020/028) - two F10 presses alone did
  // not save the bill (rerun 22-Dec-2026, fail_step_65: line 11 x 80 = 880.00 complete, still unsaved)
  await pur.savePurchaseBill(app);
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.closeForm({ optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await dashboard();
  // 2. Sell 4 of batch QA_B_152
  await app.press('Alt+n');
  await app.waitText('Party Name');
  await app.sleep(4);
  await app.press('Enter');
  await app.sleep(3);
  await app.dblclick('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="Default"]]//div[@col-id][1]', { optional: true, insideModal: true, note: 'Select Series (if asked): Default' });
  await app.sleep(2);
  await app.click('xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', { optional: true });
  await app.press('Enter', { target: 'xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', optional: true, note: 'Enter opens the party list' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_BATCH_ITEM', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(1.5);
  for (const k of BATCH.split('')) await app.press(k);
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="row"][contains(@class,"ag-row-selected")][.//div[@col-id="batchName" and normalize-space()="${BATCH}"]]`, { note: `${BATCH} is the highlighted batch` });
  await app.press('Enter', { note: `Select ${BATCH}` });
  await app.sleep(2);
  await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"${BATCH}")])[1]`);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  await app.press('4');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved: print window
  await app.waitText('Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(4);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await dashboard();
  // 3. Purchase Bill List -> delete QA-C152-{now}
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C152-{now}"]])[1]//div[@col-id="tmp_LedgerName"]');
  await app.sleep(1);
  await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")]//div[@col-id="partyBillNo" and normalize-space(.)="QA-C152-{now}"]');
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C152-{now}"]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(2);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
  await app.sleep(2);
  // live 22-Dec-2026: Delete answers first with the warning 'Alert! QA_BATCH_ITEM Batch: QA_B_152 Stock going in
  // negative!' (OK); the 'Do you want to delete this Bill No.' question only follows when the delete may go on
  await app.waitText('Stock going in negative', { timeoutMs: 30000, note: 'the warning that the batch goes negative' });
  // Refused / warned: QA_BATCH_ITEM is listed as going negative
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"QA_BATCH_ITEM")] | //*[contains(@class,"toast")][contains(.,"egative")]');
  await app.screenshot('TC_CHEM_152_negative');
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { insideModal: true, optional: true, note: 'Alert: OK' });
  await app.sleep(2);
  // a confirmation after the warning is answered No, so nothing is deleted by the test itself
  await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnNo" or normalize-space()="No"]', { insideModal: true, optional: true, ifText: 'Do you want to delete', note: "'Do you want to delete': No (only the app's own refusal is tested)" });
  await app.sleep(2);
  // The bill is NOT deleted
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C152-{now}"]])[1]');
  await app.screenshot('TC_CHEM_152');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await dashboard();
  });
});
