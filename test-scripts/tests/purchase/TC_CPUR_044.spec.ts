// TC_CPUR_044: Purchase rate equal to zero is indicated on the item (Indicate if Billing Rate is Zero)
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, settings, validation, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Purchase Bill settings -> Indicate if Billing Rate is Zero = Indicate On Item (setting 233: 0 item and bill, 1 item, 2 No)
//   - Manual steps: purchase bill item qty 5 rate 0 -> Save
//   - Open question: re-checked KB - code shows purchase counts the zero-rate rows and asks a Confirmation carrying the count, but the purchase prompt text and any doc are missing.
//   - KB: registry setting 233, codekb md sales-purchase/02 F-37 (AlertMsg.ZeroRate); transaction-flow.md 7h (purchase raises a Confirmation dialog with the count of zero-rate rows, :9305-9311); lookup 1092 AllowRateZeroRateOrIndicateForExpiredItems
// Expected:
//   - Zero-rate row is highlighted; with 'Indicate On Item and Bill' a prompt '<n> items has rate value 0. Accept?' appears at save; with No nothing is shown
// Destructive: yes
// spec-hash: bb831ec6a50f8376
import { test, expect } from '../../lib/fixtures';

test('Purchase rate equal to zero is indicated on the item (Indicate if Billing Rate… → in QA GST Billing General → save → Zero-rate row is highlighted; with \'Indicate On Item and Bill\' a prom…', { tag: ['@TC_CPUR_044', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_044', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Indicate if Billing Rate is Zero = Indicate On Item'] });
  // Precondition: Indicate if Billing Rate is Zero = Indicate On Item
  await app.ensureSetting('Indicate if Billing Rate is Zero = Indicate On Item', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier_Reg
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-CPUR-044-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice Date: today
  await app.press('Enter');
  await app.sleep(2);
  // Purchase Bill Setting > Advance Setting
  await app.formSetting('Indicate if Billing Rate is Zero = Indicate On Item');
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2.5);
  // Line 1 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 5
  await app.fill('#txt-quantity-0', '5', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free: none
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 0
  await app.fill('#txt-salePurchaseRate-0', '0', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  // Indicated at the item
  await app.waitText('Are you sure you want to go with 0 rate?');
  await app.screenshot('TC_CPUR_044_item');
  // Keep rate 0
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(1.5);
  // Disc %
  await app.press('Enter');
  await app.sleep(1.5);
  await app.formSetting('Indicate if Billing Rate is Zero = Indicate On Item and Bill');
  // Save
  await app.press('F10');
  // Indicated again at save
  await app.waitText('items has rate value 0. Accept?');
  await app.screenshot('TC_CPUR_044_save');
  // No - not saved
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(1.5);
  await app.formSetting('Indicate if Billing Rate is Zero = No');
  // Save again
  await app.press('F10');
  await app.sleep(2);
  // No indication with No
  await app.assertNoText('items has rate value 0. Accept?');
  await app.screenshot('TC_CPUR_044_no');
  // Leave the save flow without saving
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnNo', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.cleanup(async () => {
    // Put back (as found)
    await app.formSetting('Indicate if Billing Rate is Zero = Indicate On Item');
    await app.press('Escape');
    await app.sleep(1.5);
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
