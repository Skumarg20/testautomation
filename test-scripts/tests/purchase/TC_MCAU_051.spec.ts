// TC_MCAU_051: Purchase Bill: serial already in stock for the same item is refused with 'Duplicate Serial'
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:mobile, trade:computer, purchase, negative, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: serial 'IMEI-0001' already purchased for item A (manual numbering group)
//   - Manual steps: new Purchase Bill -> item A -> Qty 1 -> serial 'IMEI-0001' -> Enter / OK
//   - KB: shared-child-components.md section 3 (when SerialNumberStructureLinkid == 0 it calls the duplicate-serial check and refuses with 'Duplicate Serial' or 'Error In Application'; BillPurchase/CheckDplicateParaSerialNumberItemwise :1403, CheckDplicateParaMultiSerialNumberItemwise :1410)
// Expected:
//   - Alert 'Duplicate Serial'; the row is not accepted
// Destructive: yes
// spec-hash: 848969417c42a456
import { test, expect } from '../../lib/fixtures';

test('Purchase Bill: serial already in stock for the same item is refused with \'Dupli… → in QA Computer Hardware → pick QA_Item_Serial → save → Alert \'Duplicate Serial\'; the row is not accepted', { tag: ['@TC_MCAU_051', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_051', createsData: true });
  await app.useCompany('QA Computer Hardware');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QAS51A-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Store: Main Store
  await app.press('Enter', { target: 'input[id^="txtStore"]', optional: true });
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_Serial', { insideModal: true });
  await app.waitText('QA_Item_Serial');
  await app.sleep(2);
  // Pick QA_Item_Serial (serial item)
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_Serial (serial item)' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Serial entry window opens
  await app.waitText('Generate Auto Items Serial Numbers');
  await app.sleep(1.5);
  // Serial 1: D{now}
  await app.fill('#paramPredefineConfigLinkid1text-0', 'D{now}', { insideModal: true });
  await app.sleep(0.4);
  await app.press('Enter');
  await app.sleep(0.8);
  // Save the serials
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(3);
  // Qty 1
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"1.0")]');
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
  // Amount to New Ref -> Proceed
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(3);
  // Bill Adjustment (New Ref): Save
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(4);
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QAS51B-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Store: Main Store
  await app.press('Enter', { target: 'input[id^="txtStore"]', optional: true });
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_Serial', { insideModal: true });
  await app.waitText('QA_Item_Serial');
  await app.sleep(2);
  // Pick QA_Item_Serial (serial item)
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_Serial (serial item)' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Serial entry window opens
  await app.waitText('Generate Auto Items Serial Numbers');
  await app.sleep(1.5);
  // Serial 1: D{now}
  await app.fill('#paramPredefineConfigLinkid1text-0', 'D{now}', { insideModal: true });
  await app.sleep(0.4);
  await app.press('Enter');
  await app.sleep(0.8);
  // Save the serials
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(2);
  // Same serial already in stock for this item
  await app.waitText('Duplicate Serial', { note: 'Same serial already in stock for this item' });
  await app.screenshot('TC_MCAU_051');
  // Close alert
  await app.press('Enter', { optional: true });
  await app.sleep(1);
  // No bill row added with this serial
  await app.assertNotVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"1.0")]');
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
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
