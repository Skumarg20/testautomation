// TC_CPUR_019: 'Mode of Payment' = Yes opens the Mode of Payment window when the purchase bill is saved
// Source YAML: testcases/trades/common_purchase_stock.yaml (converted by tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, settings, payment, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Purchase Bill window -> Settings icon -> Mode of Payment = Yes -> ESC -> Save
//   - Manual steps: Create purchase bill -> add item -> Save
//   - KB: careportal:307562#0, crawl settings 'Mode of Payment required in Purchase = Yes'
// Expected:
//   - Mode of Payment window opens before the bill is finalised; with No the window does not appear
// Destructive: yes
// spec-hash: 8eb3664fe7d5ff22
import { test, expect } from '../../lib/fixtures';

test('\'Mode of Payment\' = Yes opens the Mode of Payment window when the purchase bill… → in QA GST Billing General → Mode of Payment window opens before the bill is finalised; with No th…', { tag: ['@TC_CPUR_019', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_019', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Mode of Payment = Yes'] });
  // Precondition: Mode of Payment = Yes
  await app.ensureSetting('Mode of Payment = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Precondition; put back at the end
  await app.setSetting('Mode of Payment required in Purchase = Yes');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+P');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No. QA-019-{now}
  await app.fill('input[id^="txtentryNo"]', 'QA-019-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // past Invoice Date
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
  await app.sleep(1);
  // Item list
  await app.press('Space');
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '10', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc: next line
  await app.press('Enter');
  await app.sleep(2);
  // Invoice Value 1,120.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"1,120.00")]');
  // Save: Mode Of Payment opens
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Mode Of Payment window opens before the bill is finished
  await app.assertVisible('#BalanceAdjusted');
  await app.waitText('Mode Of Payment');
  await app.screenshot('TC_CPUR_019_mop');
  // Close Mode Of Payment
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Mode Of Payment"]]//button[contains(@class,"close")]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    // Leave the bill unsaved
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Put back
    await app.setSetting('Mode of Payment required in Purchase = No');
    await app.assertSetting('Mode of Payment required in Purchase = No');
  });
});
