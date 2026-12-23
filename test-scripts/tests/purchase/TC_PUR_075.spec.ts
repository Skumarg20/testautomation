// TC_PUR_075: Unregistered supplier (Mayur Sharma)
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, negative, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-11 (LIVE-C for toast; ITC behaviour UNVERIFIED (RCM, GetAllRoundValue CODE))
//   - Data: QA_Supplier (Unregistered, no GSTIN)
// Expected:
//   - Toast "Supplier In Un-Registered"; ITC NOT claimable (no GST credit, or reverse-charge flow)
// spec-hash: b38601a95723471f
import { test, expect } from '../../lib/fixtures';

test('Unregistered supplier (Mayur Sharma) → in QA GST Mobile Trade → Toast "Supplier In Un-Registered"; ITC NOT claimable (no GST credit…', { tag: ['@TC_PUR_075', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_075', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Mobile Trade');
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  // Supplier list opens
  await app.waitText('Select Party');
  // Pick QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier' });
  await app.press('Enter');
  // Toast: supplier is un-registered
  await app.waitText('Un-Registered');
  await app.screenshot('TC_PUR_075_toast');
  await app.sleep(2);
  // Choose manual entry
  await app.clickText('Start Manual Entry', { insideModal: true, note: 'Choose manual entry' });
  // Invoice No.
  await app.click('xpath=//input[starts-with(@id,"txtentryNo")]');
  await app.press('Q');
  await app.press('A');
  await app.press('M');
  await app.press('7');
  await app.press('5');
  // Invoice date
  await app.press('Enter');
  // To the first product cell
  await app.press('Enter');
  await app.sleep(1);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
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
  // Take the item
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  // Rate 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Tax Info: CGST 0.00% - no input tax from an unregistered supplier
  await app.assertVisible('xpath=//div[normalize-space()="CGST 0.00%"]/following-sibling::div[1][normalize-space(translate(.," "," "))="0.00"]');
  // Tax Info: SGST 0.00% 0.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST 0.00%"]/following-sibling::div[1][normalize-space(translate(.," "," "))="0.00"]');
  // Bill value 100.00 (no input tax)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"100.00")]');
  await app.screenshot('TC_PUR_075');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.sleep(3);
});
