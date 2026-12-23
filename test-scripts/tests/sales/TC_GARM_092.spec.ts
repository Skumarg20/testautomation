// TC_GARM_092: Pick rate from barcode = Yes takes the variant's rate on scan
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, barcode, rate, passed
// Preconditions:
//   - Settings: Control Room > Pick rate from barcode = Yes, then No (backup/restore)
//   - Data: variant S/Black sale rate 500, item master sale rate 450
//   - Answered from KB: Done bug 'Barcode Scan: Rate Should Fetch from Parameter Instead of Master' (jira:MBC-938) - a scanned parameter barcode takes the variant rate; live label 'Pick rate from barcode' select#ddl4096 No/Yes (crawl control-room.json). The No behaviour is not stated
//   - KB: jira:MBC-938; crawl control-room.json ddl4096
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Yes: the scanned variant takes its own sale rate (Black/S 11110005: 300.00, not the item-master 350.00)
//   - No: the scan also takes the variant rate 300.00 (the setting has no effect on a parameter barcode)
// Destructive: yes
// spec-hash: fc4572a6fe3de1d7
import { test, expect } from '../../lib/fixtures';

test('Pick rate from barcode = Yes takes the variant\'s rate on scan → in QA Garment → set Pick rate from barcode = Yes → Yes: the scanned variant takes its own sale rate (Black/S 11110005: 3…', { tag: ['@TC_GARM_092', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_092', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Pick rate from barcode = Yes', 'Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Pick rate from barcode = Yes
  await app.ensureSetting('Pick rate from barcode = Yes', { optionalEnv: true, note: 'Precondition: Pick rate from barcode = Yes' });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Precondition Yes (QA Garment default)
  await app.setSetting('Pick rate from barcode = Yes');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Close this first bill (it may still use the old setting)
  await app.clickText('Close');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Barcode cell row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1);
  // open the cell for typing
  await app.dblclick('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1);
  // Scan 11110005
  await app.fill('#txt-tmp_barcode-0', '11110005');
  await app.press('Enter');
  await app.sleep(3);
  // Line 11110005 QA_Shirt at 300.00 (variant Black/S rate; item master 350)
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="tmp_barcode" and contains(.,"11110005")]][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="salePurchaseRate" and contains(.,"300.00")]]', { note: 'Line 11110005 QA_Shirt at 300.00 (variant Black/S rate; item master 350)' });
  // Invoice Value 300.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"300.00")]');
  await app.screenshot('TC_GARM_092_yes');
  await app.cleanup(async () => {
    // Close any open popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the bill without saving
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  // No part (put back to Yes at the end)
  await app.setSetting('Pick rate from barcode = No');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // No is in force (read back after reload)
  await app.assertSetting('Pick rate from barcode = No');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Close this first bill (it may still use the old setting)
  await app.clickText('Close');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Barcode cell row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1);
  // open the cell for typing
  await app.dblclick('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1);
  // Scan 11110005
  await app.fill('#txt-tmp_barcode-0', '11110005');
  await app.press('Enter');
  await app.sleep(3);
  // Line 11110005 QA_Shirt at 300.00 (variant Black/S rate; item master 350)
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="tmp_barcode" and contains(.,"11110005")]][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="salePurchaseRate" and contains(.,"300.00")]]', { note: 'Line 11110005 QA_Shirt at 300.00 (variant Black/S rate; item master 350)' });
  // Invoice Value 300.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"300.00")]');
  await app.screenshot('TC_GARM_092_no');
  await app.cleanup(async () => {
    // Close any open popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the bill without saving
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Put the setting back
    await app.setSetting('Pick rate from barcode = Yes');
    // setting back to Yes
    await app.assertSetting('Pick rate from barcode = Yes');
  });
});
