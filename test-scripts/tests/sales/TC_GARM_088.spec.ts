// TC_GARM_088: Repeat scan with merge off creates a new variant entry
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, barcode, settings, passed
// Preconditions:
//   - Settings: the batch-merge setting = No (backup/restore)
//   - Manual steps: scan B1 twice
//   - KB: 09 K5 (otherwise a new saleParameterizeDetails[0] is created)
//   - Setting: Merge Batch Required? = No (checked by the steps; the batch-merge setting the case means)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
// Expected:
//   - Two entries of S/Black qty 1 each (two lines or two rows)
// spec-hash: d736e1a5e31b36c6
import { test, expect } from '../../lib/fixtures';

test('Repeat scan with merge off creates a new variant entry → in QA Garment → open Sale Bill → Two entries of S/Black qty 1 each (two lines or two rows)', { tag: ['@TC_GARM_088', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_088', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['the batch-merge setting = No', 'Merge Batch Required? = No'] });
  // Precondition: the batch-merge setting = No
  await app.ensureSetting('the batch-merge setting = No', { optionalEnv: true, note: 'Precondition: the batch-merge setting = No' });
  // Precondition: Merge Batch Required? = No
  await app.ensureSetting('Merge Batch Required? = No', { optionalEnv: true, note: 'Precondition: Merge Batch Required? = No' });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.assertSetting('Merge Batch Required? = No');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Barcode cell row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Scan 11110003
  await app.fill('#txt-tmp_barcode-0', '11110003');
  await app.press('Enter');
  await app.sleep(3);
  // Barcode cell row 2
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="tmp_barcode"]');
  // Scan 11110003
  await app.fill('#txt-tmp_barcode-1', '11110003');
  await app.press('Enter');
  await app.sleep(3);
  // Row 1: 11110003 QA_Shirt qty 1.00 at 400.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="tmp_barcode" and contains(.,"11110003")]][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"1.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"400.00")]]');
  // Row 2: 11110003 QA_Shirt qty 1.00 at 400.00
  await app.assertVisible('xpath=//div[@row-index="1"][.//div[@col-id="tmp_barcode" and contains(.,"11110003")]][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"1.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"400.00")]]');
  // Invoice Value 800.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"800.00")]');
  await app.screenshot('TC_GARM_088');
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
});
