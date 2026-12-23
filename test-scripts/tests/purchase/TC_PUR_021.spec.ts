// TC_PUR_021: Return only part of a bill: lower the qty of one loaded line (e.g. return 1 of 5)
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-02 (KB careportal_enriched_v5.csv#863287e1 (qty editable); stock rule from EXISTING test_return.py)
//   - Group: J14a Purchase return (Purchase > Return)
//   - Data: QA_Supplier (created for purchase cases); the steps make their own purchase bill and return
// Expected:
//   - Only the edited qty is returned; stock falls by exactly that qty (EXISTING PR-001 covers whole-bill only)
// Destructive: yes
// spec-hash: ec95e28b273891f8
import { test, expect } from '../../lib/fixtures';

test('Return only part of a bill: lower the qty of one loaded line (e.g. return 1 of… → in QA Computer Hardware → save → Only the edited qty is returned; stock falls by exactly that qty (EXI…', { tag: ['@TC_PUR_021', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_021', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Supplier QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (only when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', '{{batch_no}}');
  // Remember the supplier invoice no.
  await app.readValue('[formcontrolname="entryNo"]', 'pinv');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Store: Main Store
  await app.press('Enter', { target: 'input[id^="txtStore"]' });
  await app.sleep(2);
  // Cursor on the first Item cell
  await app.assertVisible('#txt-itemLinkID-0:focus');
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 5
  await app.fill('#txt-quantity-0', '5', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '5');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Cursor in Free
  await app.assertVisible('#txt-free-0:focus');
  // Free 0
  await app.fill('#txt-free-0', '0', { insideModal: true });
  await app.assertValue('#txt-free-0', '0');
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  // Rate 80
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Save the purchase
  await app.press('F10');
  await app.sleep(3);
  // Confirm Bill Value
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Bill Adjustment: Save
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Amount to New Ref -> Proceed (when asked)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(3);
  // Bill Adjustment (New Ref): Save
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(4);
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
  // Item list
  await app.press('Alt+i');
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Stock of QA_Item_GST12
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stk', { note: 'Stock of QA_Item_GST12' });
  await app.press('Alt+H');
  await app.sleep(3);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(4);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Return
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
  await app.sleep(5);
  // Create/F2: Purchase Return Debit Note
  await app.press('F2');
  await app.sleep(4);
  // Enter manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.waitText('Select Party');
  await app.sleep(1);
  // Supplier QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  // Store: Main Store
  await app.press('Enter', { target: 'input[formcontrolname="tmp_StoreName"]' });
  // Bill Details: Returns of Bills = Single, last bill of the party
  await app.waitText('Bill Details');
  await app.sleep(1);
  // Bill No. = the purchase made by these steps
  await app.assertValue('#txtbillNo', '{ctx.pinv}');
  // Ok
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.waitText('Loading Bills');
  await app.sleep(1);
  // Ok: load the bill's items
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(4);
  // Bill line loaded into the return
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Qty cell of the loaded line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Return qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free cell is editable on the return line
  await app.assertVisible('#txt-free-0:focus');
  await app.press('Control+a', { target: '#txt-free-0' });
  // Free 0
  await app.fill('#txt-free-0', '0', { insideModal: true });
  await app.assertValue('#txt-free-0', '0');
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Save the return
  await app.press('F10');
  await app.sleep(3);
  // Confirm Bill Value
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Bill Adjustment: Save
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Amount to New Ref -> Proceed
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(3);
  // Bill Adjustment (New Ref): Save
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(4);
  // Saved: a new return opens
  await app.waitText('Select Party');
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
  // Item list
  await app.press('Alt+i');
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Expected: stock falls by exactly the returned 1 (not the whole bill)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening" and normalize-space()="{ctx.stk-1}"]', { note: 'Expected: stock falls by exactly the returned 1 (not the whole bill)' });
  await app.press('Alt+H');
  await app.sleep(3);
  await app.screenshot('TC_PUR_021');
});
