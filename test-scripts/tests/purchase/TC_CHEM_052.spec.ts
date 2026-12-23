// TC_CHEM_052: Brk/Exp Issue to supplier: saved with "Breakage Expiry Issue Saved successfully!"
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "11-12-2026" (same rows as "Ten Points Test Cases.xlsx" of 11-Dec-2026, re-checked 14-Dec), reviewer columns: Review verdict "Review – usable";
//   the steps below are the reviewer's "Validated Manual Test Steps", one block per step. This spec is the source.
// Module: purchase   Priority: p1   Trade: chemist, pharma
// Preconditions (sheet):
//   1. Company QA Chemist (also valid for QA Pharma Distribution); user with add / modify / delete rights
//   2. Control Room 'BRK/EXP Issue' (CR 4054) = Yes
//   3. Supplier QA_SUPPLIER (Sundry Creditors)
//   4. Item QA_BATCH_ITEM with batch QA_B_EXP (expired), at least 2 in stock
//   5. Note QA_B_EXP stock and QA_SUPPLIER balance before the start
// Expected (sheet):
//   1. Message 'Breakage Expiry Issue Saved successfully!'
//   2. The entry is listed in the Purchase > Brk/Exp Issue list for today
//   3. Stock of batch QA_B_EXP is 2 less than before
//   4. QA_SUPPLIER ledger shows a debit equal to the entry total
//   5. No expiry block / error stops the expired batch
// How 3 and 4 are checked: the Closing Qty. of batch QA_B_EXP in the batch window is read before the issue and must
//   be 2 less in the batch window of a new (unsaved) issue; the supplier balance shown in the party list is read
//   before and after and must have changed. The Item List stock is only written to the log (it is per store).
// Destructive: yes. The issue is deleted again in clean-up so that QA_B_EXP keeps its stock for the next run.
// Sources: test-scripts/lib/purchaseSteps.ts; brkexp.issue.factory.ts (heading, message); purchase/TC_CPUR_075 (party balance column)
import { test } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const expRow = '//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]';
const supplierBalance = `xpath=(//ngb-modal-window//div[@role="row"][.//div[@col-id="LedgerName" and ${pur.sameText('QA_SUPPLIER')}]]//div[@col-id="0"])[1]`;

// The sheet names QA Chemist and QA Pharma Distribution (the case covers both trades): one test per company.
for (const company of ['QA Chemist', 'QA Pharma Distribution']) test(`Brk/Exp Issue to supplier saves → ${company} → BRK/EXP Issue = Yes → note QA_BATCH_ITEM stock and QA_SUPPLIER balance → Purchase > Brk/Exp Issue → Create (+) → Entry Date today → QA_SUPPLIER → Bill Details: Manual, OK → QA_BATCH_ITEM → batch QA_B_EXP → Qty 2 → Save (F10 / End) → "Breakage Expiry Issue Saved successfully!" → listed today → stock down by 2 → supplier balance changed`, { tag: ['@TC_CHEM_052', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_052', createsData: true });
  await app.useCompany(company);
  // Test data (missing in QA Chemist, 15-Dec-2026): QA_BATCH_ITEM with expired batch QA_B_EXP is created when absent
  await td.ensureBatchItem(app);
  // Precondition 2
  await app.ensureSetting('BRK/EXP Issue = Yes');
  // Precondition 5: stock before
  await pur.readItemStock(app, 'QA_BATCH_ITEM', 's');
  await pur.home(app);

  // Step 1: Open Purchase > Brk/Exp Issue and click Create (+); the page heading is 'Brk/Exp Issue'
  await app.openScreen('purchase_brk_exp');
  await app.sleep(2);
  await app.assertText('Brk/Exp Issue');
  // Step 2: in Entry Date keep today's date and press Enter
  await app.assertValue('input[id^="txtbillDate"]', '{today}', { note: 'Entry Date is today' });
  await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
  // Step 3: in the 'Select Party' window pick QA_SUPPLIER and press Enter
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_SUPPLIER', { insideModal: true });
  await app.sleep(2.5);
  // Precondition 5: supplier balance before
  await app.readValue(supplierBalance, 'bal0', { optional: true, note: 'QA_SUPPLIER balance before' });
  await app.click(`xpath=(//ngb-modal-window//div[@col-id][${pur.sameText('QA_SUPPLIER')}])[1]`, { insideModal: true, note: 'Party QA_SUPPLIER' });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Step 4: if the 'Bill Details' window appears choose Return of Bills = Manual and click OK
  await app.select('xpath=//ngb-modal-window[contains(.,"Bill Details")]//select', 'Manual', { optional: true, insideModal: true, ifText: 'Bill Details', note: 'Return of Bills = Manual' });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Details")]//button[translate(normalize-space(),"ok","OK")="OK"]', { optional: true, insideModal: true, ifText: 'Bill Details', note: 'Bill Details: OK' });
  await app.sleep(1.5);
  // The entry no. of this issue (for the list check and the clean-up)
  await app.readValue('[formcontrolname="entryNo"]', 'eno', { note: 'Entry no. of this issue' });
  // Step 5: in the item grid type QA_BATCH_ITEM and press Enter
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_BATCH_ITEM', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  // Step 6: in the batch list pick QA_B_EXP and press Enter
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1.5);
  await app.assertVisible(`xpath=${expRow}`, { note: 'Expired batch QA_B_EXP listed' });
  // Precondition 5: stock of batch QA_B_EXP before (Closing Qty., the column after Batch)
  await app.readValue(`xpath=(${expRow}//div[@col-id])[2]`, 'q0', { note: 'Closing Qty. of QA_B_EXP before' });
  await app.click('xpath=(//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QA_B_EXP"])[1]', { insideModal: true, note: 'Pick batch QA_B_EXP' });
  await app.sleep(1);
  await app.press('Enter', { note: 'Enter on QA_B_EXP' });
  await app.sleep(2);
  // Expected 5: the expired batch is accepted on the line
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QA_B_EXP")])[1]', { note: 'QA_B_EXP is on the line (no expiry block)' });
  // Step 7: type Qty 2 and press Enter
  await pur.cell(app, 'quantity', 2);
  await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Keep free' });
  await app.sleep(1.2);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Keep rate' });
  await app.sleep(1.2);
  await app.press('Enter');
  await app.sleep(2);
  await app.screenshot('TC_CHEM_052_entry');
  // Step 8: click Save (F10 / End)
  // (the Save button walks Bill Discount -> Bill Value -> save, as on a purchase bill)
  await pur.savePurchaseBill(app);
  // Expected 1
  await app.assertText('Breakage Expiry Issue Saved successfully!');
  await app.screenshot('TC_CHEM_052_saved');
  await pur.leaveBill(app);
  // Expected 2: the entry is in the Purchase > Brk/Exp Issue list (the list opens on today's entries)
  await pur.purchaseMenu(app, 'Brk/Exp Issue');
  await app.assertVisible(`xpath=${pur.listRow('{ctx.eno}')}`, { note: 'The issue is in the Brk/Exp Issue list' });
  await app.screenshot('TC_CHEM_052_list');
  // Step 9: check the stock of batch QA_B_EXP and the QA_SUPPLIER ledger (in a new issue that is not saved)
  await pur.readItemStock(app, 'QA_BATCH_ITEM', 's1');
  await pur.home(app);
  await app.openScreen('purchase_brk_exp');
  await app.sleep(2);
  await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party' });
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_SUPPLIER', { insideModal: true });
  await app.sleep(2.5);
  // Expected 4: the supplier balance moved (debit of the entry total)
  await app.assertVisible(supplierBalance, { note: 'QA_SUPPLIER balance is shown' });
  await app.assertNotVisible(`${supplierBalance}[normalize-space(.)="{ctx.bal0}"]`, { note: 'QA_SUPPLIER balance is no longer the value before the issue' });
  await app.screenshot('TC_CHEM_052_balance');
  await app.click(`xpath=(//ngb-modal-window//div[@col-id][${pur.sameText('QA_SUPPLIER')}])[1]`, { insideModal: true, note: 'Party QA_SUPPLIER' });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.select('xpath=//ngb-modal-window[contains(.,"Bill Details")]//select', 'Manual', { optional: true, insideModal: true, ifText: 'Bill Details' });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Details")]//button[translate(normalize-space(),"ok","OK")="OK"]', { optional: true, insideModal: true, ifText: 'Bill Details' });
  await app.sleep(1.5);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_BATCH_ITEM', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1.5);
  // Expected 3: stock of batch QA_B_EXP is 2 less than before
  await app.assertVisible(`xpath=(${expRow}//div[@col-id])[2][normalize-space(.)="{ctx.q0-2}"]`, { note: 'Closing Qty. of QA_B_EXP is 2 less than before' });
  await app.screenshot('TC_CHEM_052');
  await app.cleanup(async () => {
    await pur.leaveBill(app);
    // Delete this run's issue so that QA_B_EXP keeps its stock for the next run
    await pur.purchaseMenu(app, 'Brk/Exp Issue');
    await pur.deleteListRow(app, '{ctx.eno}');
    await pur.home(app);
  });
});
