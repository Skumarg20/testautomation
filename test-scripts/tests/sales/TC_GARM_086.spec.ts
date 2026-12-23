// TC_GARM_086: Scanning a variant barcode loads that item and variant with Default Qty 1
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:garment, sales, barcode, positive, passed
// Preconditions:
//   - Settings: Barcode Required = Parameter wise; Default Qty = 1
//   - Data: S/Black barcode B1 with stock 3
//   - Manual steps: Barcode cell -> type B1 -> Enter
//   - KB: 09-inventory-barcode-batch-serial.md 2.3 K5 (getParamenterItemBarCode finds item through Itemparameteropeningstock.barcode; first row with balanceQty >= DefaultQty taken)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
// Expected:
//   - Line QA_Shirt with variant S/Black qty 1 at its sale rate; no item/variant window needed
// spec-hash: d119160efc25d337
import { test, expect } from '../../lib/fixtures';

test('Scanning a variant barcode loads that item and variant with Default Qty 1 → in QA Garment → open Sale Bill → Line QA_Shirt with variant S/Black qty 1 at its sale rate; no item/va…', { tag: ['@TC_GARM_086', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_086', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Barcode Required = Parameter wise', 'Default Qty = 1'] });
  // Precondition: Barcode Required = Parameter wise
  await app.ensureSetting('Barcode Required = Parameter wise', { optionalEnv: true });
  // Precondition: Default Qty = 1
  await app.ensureSetting('Default Qty = 1', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.assertSetting('Barcode Required = Parameter wise');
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
  // Row 1: 11110003 QA_Shirt qty 1.00 at 400.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="tmp_barcode" and contains(.,"11110003")]][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"1.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"400.00")]]');
  // Parameter Info: Blue / L / 11110003, Qty 1
  await app.assertVisible('xpath=//side-screen[.//p[normalize-space()="Blue"]][.//p[normalize-space()="L"]][.//p[normalize-space()="11110003"]][.//p[normalize-space()="1"]]');
  // no item/variant window needed
  await app.assertNotVisible('xpath=//ngb-modal-window', { note: 'no item/variant window needed' });
  // Invoice Value 400.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"400.00")]');
  await app.screenshot('TC_GARM_086');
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
