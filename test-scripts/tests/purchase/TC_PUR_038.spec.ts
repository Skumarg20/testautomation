// TC_PUR_038: Print a saved purchase return: Purchase > Return, Enter on a bill, Print, pick format, Print
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-19 (KB careportal_enriched_v5.csv#b3d15b6d)
//   - Group: J14a Purchase return (Purchase > Return)
// Expected:
//   - Print window opens and the print is produced (browser print not assertable; assert the Print dialog and format list)
// Destructive: yes
// spec-hash: ca7745d4995892f4
import { test, expect } from '../../lib/fixtures';

test('Print a saved purchase return: Purchase > Return, Enter on a bill, Print, pick… → in QA Mobile Trade → go to /dashboard → Print window opens and the print is produced (browser print not asser…', { tag: ['@TC_PUR_038', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_038', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Purchase > Return > Create
  await app.openScreen('purchase_return');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Entry date
  await app.press('Enter');
  await app.sleep(2);
  // Close Bill Details opened for the default party
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  // Bill Details step
  await app.waitText('Returns of Bills');
  await app.sleep(1);
  // Returns of Bills: Manual
  await app.select('#returnOfBill', 'Manual');
  await app.sleep(1);
  // Ok
  await app.click('xpath=//ngb-modal-window//button[@id="ok"]', { insideModal: true });
  await app.sleep(2.5);
  // Cursor on line 1 product
  await app.assertVisible('#txt-itemLinkID-0:focus');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST5');
  // QA_Item_GST5
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST5"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.press('1', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Free
  await app.press('Enter');
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Remember this return's number
  await app.readValue('[formcontrolname="entryNo"]', 'r');
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10');
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Confirm New Ref (shown sometimes)
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Save in Bill Adjustment if it is still open
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Proceed (if asked again)
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Saved: a new return opens
  await app.waitText('Select Party');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Side menu: Sale group
  await app.click('xpath=//li[contains(@class,"grandParent")][.//a[@title="Return" and starts-with(@id,"menu-2-")]]/a[contains(@class,"dropdown-toggle")]');
  await app.sleep(1);
  // Side menu: Purchase group
  await app.click('xpath=//li[contains(@class,"grandParent")][.//a[@title="Return" and starts-with(@id,"menu-3-")]]/a[contains(@class,"dropdown-toggle")]');
  await app.sleep(1);
  // Purchase > Return list
  await app.click('xpath=//a[@title="Return" and starts-with(@id,"menu-3-")]');
  await app.waitText('Purchase Return');
  await app.sleep(2);
  // Click this run's return row ({ctx.r})
  await app.click('xpath=//div[@role="row" and @row-index and .//div[normalize-space(.)="{ctx.r}"]]');
  await app.sleep(1);
  // The focused row is return {ctx.r}
  await app.assertVisible('xpath=//div[@role="row" and @row-index and .//div[normalize-space(.)="{ctx.r}"]][contains(@class,"ag-row-focus") or contains(@class,"ag-row-selected") or .//*[contains(@class,"ag-cell-focus")]]');
  // Open the return
  await app.press('Enter');
  await app.waitText('Modify');
  await app.sleep(2);
  // Return {ctx.r} is open
  await app.assertValue('[formcontrolname="entryNo"]', '{ctx.r}');
  // P Print
  await app.click('xpath=//button[starts-with(@id,"print") and contains(normalize-space(),"Print")]');
  // Print window opens
  await app.waitText('Select Format');
  // Format list
  await app.assertOptions('xpath=//ngb-modal-window//select[@id="format"]', 'Para-Serial-Page');
  // Preview button
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(normalize-space(),"Preview")]');
  // Print button
  await app.assertVisible('xpath=//ngb-modal-window//button[@id="btn-Print"]');
  await app.screenshot('TC_PUR_038');
  // Esc Close the print window (browser print is not run)
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Close"]', { insideModal: true });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    // Clean-up: close popup
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close the return view
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
