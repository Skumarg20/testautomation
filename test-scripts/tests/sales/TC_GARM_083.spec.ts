// TC_GARM_083: Fast scanning list converted to a bill keeps each scanned variant
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, barcode, unverified, passed
// Preconditions:
//   - Manual steps: Fast Scanning -> party -> scan S/Black twice and M/Red once -> convert to bill -> Save
//   - Open question: conversion of parameter rows is not described step-by-step in KB. Re-check 2026-11-17: no KB source found (only generic convert subtasks jira:MBC-3081, MBC-1254)
//   - KB: barcode-components-analysis.md section 1; Item/getParameterConfig called by BarcodeScanningListComponent.ConvertToBill
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
// Expected:
//   - Each scanned variant goes straight into the bill as its own line keeping its variant (Black/S, Black/S, Red/M), no list to convert
// spec-hash: a624aaa75cc27714
import { test, expect } from '../../lib/fixtures';

test('Fast scanning list converted to a bill keeps each scanned variant → in QA Garment → open Sale Bill → Each scanned variant goes straight into the bill as its own line keep…', { tag: ['@TC_GARM_083', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_083', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Garment');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Fast Scanning (Ctrl+B) button on the bill
  await app.assertVisible('xpath=//button[contains(normalize-space(.),"Fast Scanning")]');
  // Ctrl+B
  await app.press('Control+b');
  await app.sleep(2);
  // Search BarCode box opens with the cursor in it
  await app.assertVisible('#txtBarcode:focus');
  await app.assertText('Search BarCode');
  // Esc Stop Scanning button
  await app.assertVisible('xpath=//button[contains(normalize-space(.),"Stop Scanning")]');
  // Scan 11110005
  await app.fill('#txtBarcode', '11110005');
  await app.press('Enter');
  await app.sleep(2.5);
  // Scan 11110005
  await app.fill('#txtBarcode', '11110005');
  await app.press('Enter');
  await app.sleep(2.5);
  // Scan 11110006
  await app.fill('#txtBarcode', '11110006');
  await app.press('Enter');
  await app.sleep(2.5);
  // Line 1: 11110005 QA_Shirt 1.00 x 300.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="tmp_barcode" and contains(.,"11110005")]][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"1.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"300.00")]]');
  // Line 2: 11110005 QA_Shirt 1.00 x 300.00
  await app.assertVisible('xpath=//div[@row-index="1"][.//div[@col-id="tmp_barcode" and contains(.,"11110005")]][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"1.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"300.00")]]');
  // Line 3: 11110006 QA_Shirt 1.00 x 360.00
  await app.assertVisible('xpath=//div[@row-index="2"][.//div[@col-id="tmp_barcode" and contains(.,"11110006")]][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"1.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"360.00")]]');
  // Select line 3
  await app.click('xpath=//div[@row-index="2"]//div[@col-id="itemLinkID"]', { note: 'Select line 3' });
  await app.sleep(1.5);
  // Line 3 keeps variant Red/M 11110006
  await app.assertVisible('xpath=//side-screen[.//p[normalize-space()="Red"]][.//p[normalize-space()="M"]][.//p[normalize-space()="11110006"]]', { note: 'Line 3 keeps variant Red/M 11110006' });
  // Invoice Value 960.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"960.00")]');
  await app.screenshot('TC_GARM_083');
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
