// TC_CPUR_048: 'Item merge in purchase' = No lets the same item be added twice without an error
// Source YAML: testcases/trades/common_purchase_stock.yaml (converted by tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, settings, regression, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Item merge in purchase = No
//   - Manual steps: purchase challan / bill -> same item twice -> Save
//   - KB: jira:MBC-1379 (same item exists error even after disabling merge)
// Expected:
//   - No 'same item exists' error; both rows are saved separately
// Destructive: yes
// spec-hash: e06666a00355f261
import { test, expect } from '../../lib/fixtures';

test('\'Item merge in purchase\' = No lets the same item be added twice without an error → in QA Computer Hardware → No \'same item exists\' error; both rows are saved separately', { tag: ['@TC_CPUR_048', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_048', createsData: true });
  await app.useCompany('QA Computer Hardware', { preconds: ['Item merge in purchase = No'] });
  // Precondition: Item merge in purchase = No
  await app.ensureSetting('Item merge in purchase = No', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Precondition (CR 4341)
  await app.setSetting('Item merge in purchase = No');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Supplier QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.fill('[formcontrolname="entryNo"]', 'QA-CPUR-048-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Store: Main Store
  await app.press('Enter', { target: 'input[id^="txtStore"]', optional: true });
  await app.sleep(2);
  // Cursor on Item cell of line 1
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
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 50
  await app.fill('#txt-salePurchaseRate-0', '50', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on Item cell of line 2
  await app.assertVisible('#txt-itemLinkID-1:focus');
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-1' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-1' });
  // Qty 3
  await app.fill('#txt-quantity-1', '3', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-1' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-1' });
  // Rate 50
  await app.fill('#txt-salePurchaseRate-1', '50', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // No 'same item exists' error on line 2
  await app.assertNoText('already exist');
  await app.assertVisible('xpath=//div[@row-index="0"][contains(.,"QA_Item_GST12")]');
  // Two separate rows
  await app.assertVisible('xpath=//div[@row-index="1"][contains(.,"QA_Item_GST12")]');
  await app.screenshot('TC_CPUR_048_lines');
  // Save the purchase
  await app.press('F10');
  await app.sleep(3);
  // Confirm Bill Value
  await app.press('Enter');
  await app.sleep(2);
  // Save window / Bill Adjustment: Save (when asked)
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(3);
  // Amount to New Ref -> Proceed (when asked)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.assertNoText('already exist');
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  await app.screenshot('TC_CPUR_048');
  await app.cleanup(async () => {
    // Esc Close on the unsaved bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // A new purchase bill may open with the supplier list
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
