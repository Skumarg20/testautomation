// TC_GARM_087: Scanning the same variant barcode twice increases qty on the same row when merge is on
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:garment, sales, barcode, app_defect
// Preconditions:
//   - Settings: batch merge in sale on (client key batchmergedsale = T; Control Room label 'Merge Batch Required?' / 'Item merge in sale' - confirm)
//   - Manual steps: scan B1, scan B1 again
//   - KB: 09 K5 (batchmergedsale == 'T' merges a repeat scan of the same parameter into the existing row by adding DefaultQty, Common.service.ts:2930-3009)
//   - Settings: Merge Batch Required? = Yes and Item merge in sale = Yes are set by the steps (QA Garment has No for both; put back at the end, always)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - One row S/Black qty 2
// Known issue: yes
// Destructive: yes
// spec-hash: 98827271910f0614
import { test, expect } from '../../lib/fixtures';

test('Scanning the same variant barcode twice increases qty on the same row when merg… → in QA Garment → set Merge Batch Required? = Yes → set Item merge in sale = Yes → One row S/Black qty 2', { tag: ['@TC_GARM_087', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_087', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['batch merge in sale on (client key batchmergedsale = T', 'Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: batch merge in sale on (client key batchmergedsale = T
  await app.ensureSetting('batch merge in sale on (client key batchmergedsale = T', { optionalEnv: true, note: 'Precondition: batch merge in sale on (client key batchmergedsale = T' });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // batch merge in sale on (QA Garment had No; put back at the end)
  await app.setSetting('Merge Batch Required? = Yes', { note: 'batch merge in sale on (QA Garment had No; put back at the end)' });
  await app.press('Alt+h');
  await app.sleep(2);
  // merge setting the client key batchmergedsale follows (KB: setting 4342); QA Garment had No; put back at the end
  await app.setSetting('Item merge in sale = Yes');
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
  // Scan 11110005
  await app.fill('#txt-tmp_barcode-0', '11110005');
  await app.press('Enter');
  await app.sleep(3);
  // Barcode cell row 2
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="tmp_barcode"]');
  // Scan 11110005
  await app.fill('#txt-tmp_barcode-1', '11110005');
  await app.press('Enter');
  await app.sleep(3);
  // One row: 11110005 Black/S qty 2
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="tmp_barcode" and contains(.,"11110005")]][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"2.00")]]');
  // no second row
  await app.assertNotVisible('xpath=//div[@row-index="1"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]]');
  // Invoice Value 600.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"600.00")]');
  await app.screenshot('TC_GARM_087');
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
    await app.setSetting('Item merge in sale = No');
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Put the setting back
    await app.setSetting('Merge Batch Required? = No');
  });
});
