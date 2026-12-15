// TC_CMAS_029: Party wise Item Discount from the ledger Others tab is applied in billing
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p1
// Tags: trade:all, calculation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Ledger -> QA_Disc_Party -> Edit -> Others -> Discount -> Add Details -> Item Discount 10% -> Save -> Update; then a sale bill for that party
//   - KB: careportal:307116 ('Record Updated Successfully'); 07-discount-hierarchy.md#2-5
// Expected:
//   - 'Record Updated Successfully'; the sale bill line shows 10% discount
// Destructive: yes
// spec-hash: 226ba159b164b7ee
import { test, expect } from '../../lib/fixtures';

test('Party wise Item Discount from the ledger Others tab is applied in billing → in QA GST Billing General → pick QA_Disc029_ → save → \'Record Updated Successfully\'; the sale bill line shows 10% discount', { tag: ['@TC_CMAS_029', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_029', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+L: Ledger list
  await app.press('Alt+l');
  await app.sleep(5);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Ledger Name
  await app.fill('#txtlegername', 'QA_Disc029_{now}');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}');
  // Others tab
  await app.click('xpath=//a[normalize-space()="Others"]');
  await app.sleep(2);
  // Discount: + Add Details
  await app.click('xpath=//label[normalize-space()="Discount"]/following::button[1]');
  await app.sleep(2);
  // Item Discount 10
  await app.fill('xpath=//ngb-modal-window//label[contains(normalize-space(),"Item Discount")]/following::input[1]', '10', { insideModal: true });
  // Save the discount popup
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save" or contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Save the party
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Leave the ledger form
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Space opens Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Space opens Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Disc029_{now}', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Disc029_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Disc029_{now}');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Space opens the item list
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Space opens the item list' });
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(2);
  // MRP/batch window (only when shown)
  await app.waitText('Closing Qty.', { optional: true, timeoutMs: 3000, note: 'MRP/batch window (only when shown)' });
  // Take the first MRP/batch line (if the window is shown)
  await app.press('Enter', { optional: true, note: 'Take the first MRP/batch line (if the window is shown)' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0', optional: true });
  await app.press('1', { target: '#txt-unitToEnteredValue-0', optional: true });
  // Qty 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0', optional: true });
  await app.sleep(1);
  // Keep the rate
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  // Line discount
  await app.readValue('#txt-discount1-0', 'd029');
  // Party Item Discount 10% on the line
  await app.assertSame('{ctx.d029}', '10');
  await app.screenshot('TC_CMAS_029');
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
