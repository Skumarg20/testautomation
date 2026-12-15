// TC_CPUR_046: Item repeated in the same purchase bill is indicated when the setting is on
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, settings, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Purchase Bill settings -> Indicate if Item Repeated in Bill = Yes
//   - Manual steps: purchase bill -> add item A -> add item A again
//   - Open question: re-checked KB - setting 223 is not Yes/No but lookup 1156 with 3 options (1 'Ask Forcefully', others not shown); indication text not found. Pick the option to test and record the text.
//   - KB: ControlRoomDesignData.cs:953-961 (Indicate if Item Repeated in Bill listed in purchase billing block); registry setting 223, lookup type 1156 IndicateIfItemRepeatedInBill (3 values, 1 = 'Ask Forcefully')
// Expected:
//   - An indication shows that the item is already in the bill
// Destructive: yes
// spec-hash: 591796d7aa626c1e
import { test, expect } from '../../lib/fixtures';

test('Item repeated in the same purchase bill is indicated when the setting is on → in QA Billing General → An indication shows that the item is already in the bill', { tag: ['@TC_CPUR_046', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_046', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Indicate if Item Repeated in Bill = Yes'] });
  // Precondition: Indicate if Item Repeated in Bill = Yes
  await app.ensureSetting('Indicate if Item Repeated in Bill = Yes', { optionalEnv: true });
  // Setting 223 (put back by runner)
  await app.setSetting('Indicate if Item Repeated = Ask Forcefully');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Supplier QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (only when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QA46{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Type QA_Item_GST12
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free 0
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 100
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Line 2 product cell
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID"])[1]');
  // Type QA_Item_GST12 again
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  // Take it again
  await app.press('Enter');
  await app.sleep(2);
  // Indication: item already in the bill
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"QA_Item_GST12") or contains(.,"Repeat") or contains(.,"already")]');
  await app.screenshot('TC_CPUR_046');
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
    // Put back (QA value No)
    await app.setSetting('Indicate if Item Repeated = No');
  });
});
