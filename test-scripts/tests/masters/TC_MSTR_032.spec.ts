// TC_MSTR_032: Control: "HSN/SAC Required?" = Yes/No in Create Item > Settings (and Rename of the label)
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-17 (KB careportal_enriched_v5.csv#1df2ebf5)
//   - Group: J08 Item master CRUD
// Expected:
//   - Yes enables the HSN/SAC field and allows renaming its label; No disables it. Changes saved with ESC. Tenant-wide setting; restore after test
// spec-hash: e96371ac017694ac
import { test, expect } from '../../lib/fixtures';

test('Control: "HSN/SAC Required?" = Yes/No in Create Item > Settings (and Rename of… → in QA GST Garment → Yes enables the HSN/SAC field and allows renaming its label; No disab…', { tag: ['@TC_MSTR_032', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_032', verifiedOn: '2026-11-19', createsData: false });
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
  // Settings (Item Setting panel)
  await app.click('#aControlRoomSetting');
  await app.waitText('Item Setting');
  await app.sleep(1);
  // HSN/SAC Requried? = No
  await app.select('#Hsn', 'No');
  // Esc closes the panel and keeps the change
  await app.press('Escape');
  await app.sleep(3);
  // No: the HSN/SAC field is gone from Create Item
  await app.assertNotVisible('#hsn');
  await app.assertNotVisible('xpath=//label[normalize-space()="HSN/SAC*"]');
  await app.screenshot('TC_MSTR_032_no');
  // Settings (Item Setting panel)
  await app.click('#aControlRoomSetting');
  await app.waitText('Item Setting');
  await app.sleep(1);
  // HSN/SAC Requried? = Yes
  await app.select('#Hsn', 'Yes');
  // Rename
  await app.click('#hsnRename', { insideModal: true });
  await app.press('Control+a');
  // Rename to QAHSN
  await app.press('Q');
  await app.press('A');
  await app.press('H');
  await app.press('S');
  await app.press('N');
  await app.press('Tab');
  await app.sleep(1);
  // Esc closes the panel and keeps the change
  await app.press('Escape');
  await app.sleep(3);
  // Yes: the field is back
  await app.assertVisible('#hsn');
  // Renamed label QAHSN*
  await app.assertVisible('xpath=//label[normalize-space()="QAHSN*"]');
  await app.screenshot('TC_MSTR_032_yes');
  await app.cleanup(async () => {
    // Settings (Item Setting panel)
    await app.click('#aControlRoomSetting');
    await app.waitText('Item Setting');
    await app.sleep(1);
    await app.select('#Hsn', 'Yes');
    // Rename
    await app.click('#hsnRename', { insideModal: true });
    await app.press('Control+a');
    // Rename to HSN/SAC
    await app.press('H');
    await app.press('S');
    await app.press('N');
    await app.press('/');
    await app.press('S');
    await app.press('A');
    await app.press('C');
    await app.press('Tab');
    await app.sleep(1);
    // Esc closes the panel and keeps the change
    await app.press('Escape');
    await app.sleep(3);
    // Label back to HSN/SAC*
    await app.assertVisible('xpath=//label[normalize-space()="HSN/SAC*"]');
    // Leave the empty Create Item
    await app.press('Escape');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
