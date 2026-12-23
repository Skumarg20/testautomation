// TC_MSTR_097: Save an item without HSN/SAC when "HSN / SAC Required?" is Yes in the Control Room
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md IM-02 (KB careportal_enriched_v5.csv#6576a008)
//   - Group: Item master (supporting master data)
// Expected:
//   - HSN is mandatory in Item Master when the setting is on; save refused. Wording UNVERIFIED
// Destructive: yes
// spec-hash: 8b1a804b6ad2baca
import { test, expect } from '../../lib/fixtures';

test('Save an item without HSN/SAC when "HSN / SAC Required?" is Yes in the Control R… → in QA GST Garment → pick QA_NoHSN_TMP → save → HSN is mandatory in Item Master when the setting is on; save refused…', { tag: ['@TC_MSTR_097', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_097', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Garment');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product (must not be saved)
  await app.fill('#txtProduct', 'QA_NoHSN_TMP');
  await app.click('#unit');
  await app.sleep(1);
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  // HSN/SAC left empty
  await app.assertValue('#hsn', '');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.sleep(1);
  // Message under HSN/SAC: Hsn required !
  await app.waitText('Hsn required');
  // Save refused: still on Create Item
  await app.assertVisible('#txtProduct');
  await app.screenshot('TC_MSTR_097');
  // Leave the form without saving
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search QA_NoHSN
  await app.fill('input[placeholder="Search here.."]', 'QA_NoHSN');
  await app.sleep(3);
  // The item was not created
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id][normalize-space()="QA_NoHSN_TMP"]');
  await app.press('Alt+h');
  await app.sleep(2);
});
