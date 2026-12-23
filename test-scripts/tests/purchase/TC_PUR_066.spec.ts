// TC_PUR_066: Inter-state registered supplier, Barcdoe (28%) qty 3 x 50
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-02 (table; supplier data gap)
//   - Data: QA_Supplier_Interstate (Delhi, registered), QA_Item_GST28
// Expected:
//   - Taxable 150.00, IGST 42.00, bill 192.00
// spec-hash: f9abb336607808ee
import { test, expect } from '../../lib/fixtures';

test('Inter-state registered supplier, Barcdoe (28%) qty 3 x 50 → in QA GST Automobile → Taxable 150.00, IGST 42.00, bill 192.00', { tag: ['@TC_PUR_066', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_066', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Automobile');
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  // Supplier list opens
  await app.waitText('Select Party');
  // Pick QA_Supplier_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Interstate"]', { insideModal: true, note: 'Pick QA_Supplier_Interstate' });
  await app.press('Enter');
  await app.sleep(2);
  // Choose manual entry
  await app.clickText('Start Manual Entry', { insideModal: true, note: 'Choose manual entry' });
  // Invoice No.
  await app.click('xpath=//input[starts-with(@id,"txtentryNo")]');
  await app.press('Q');
  await app.press('A');
  await app.press('A');
  await app.press('6');
  await app.press('6');
  // Invoice date
  await app.press('Enter');
  // To the first product cell
  await app.press('Enter');
  await app.sleep(1);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_Item_GST28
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
  await app.press('2');
  await app.press('8');
  await app.sleep(2);
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST28"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 3
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  // Rate 50
  await app.press('5');
  await app.press('0');
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // IGST 28% of 150
  await app.assertVisible('xpath=//div[normalize-space()="IGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="42.00"]');
  // No CGST/SGST
  await app.assertNotVisible('xpath=//div[normalize-space()="CGST"]');
  // Bill 150 + 42 = 192.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"192.00")]');
  await app.screenshot('TC_PUR_066');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.sleep(3);
});
