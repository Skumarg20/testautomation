// TC_MSTR_009: Pick HSN/SAC by SpaceBar from the HSN List, or type a new HSN code
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-06 (KB careportal_enriched_v5.csv#f1ae949c, vimeo_transcripts_hinglish_english.csv#d9bbfe84, #59824a8e)
//   - Group: J08 Item master CRUD
// Expected:
//   - HSN List opens on SpaceBar and a selected HSN fills the field; a new HSN can be typed and created (name optional); an HSN reused by a second item shows in the list
// Destructive: yes
// spec-hash: de1eaa9b30cc6d74
import { test, expect } from '../../lib/fixtures';

test('Pick HSN/SAC by SpaceBar from the HSN List, or type a new HSN code → in QA GST Chemist → pick QA_HSNPICK_TMP → save → HSN List opens on SpaceBar and a selected HSN fills the field; a new…', { tag: ['@TC_MSTR_009', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_009', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product (the item is not saved)
  await app.fill('#txtProduct', 'QA_HSNPICK_TMP');
  // Unit 1st
  await app.click('#unit');
  await app.sleep(1);
  // Type PCS
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  // Take PCS
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  // Unit-2
  await app.press('Enter');
  await app.sleep(1);
  // Unit in Decimal
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on HSN/SAC
  await app.assertVisible('#hsn:focus');
  // SpaceBar opens the HSN list
  await app.press('Space');
  await app.sleep(2);
  // Existing HSN 12345678 (used by the QA items) is offered
  await app.assertVisible('xpath=//*[normalize-space()="12345678"][not(self::input)]');
  await app.assertVisible('xpath=//*[normalize-space()="F2 - Create New"]');
  // Pick it
  await app.press('Enter', { note: 'Pick it' });
  await app.sleep(1.5);
  // Selected HSN fills the field
  await app.assertValue('#hsn', '12345678');
  await app.click('#hsn');
  await app.press('Control+a');
  // Type a new HSN code
  await app.press('9');
  await app.press('9');
  await app.press('8');
  await app.press('8');
  await app.press('7');
  await app.press('7');
  await app.press('5');
  await app.press('5');
  await app.sleep(2);
  // Unknown code: F2 - Create New is offered
  await app.assertVisible('xpath=//*[normalize-space()="F2 - Create New"]');
  await app.press('F2');
  await app.waitText('Create HSN/SAC');
  // Code carried into Create HSN/SAC; HSN/SAC Name left empty (optional)
  await app.assertValue('#inphsncode', '99887755');
  // F10 Save
  await app.click('#btn-Save', { insideModal: true });
  await app.sleep(3);
  // New HSN created and filled in
  await app.assertValue('#hsn', '99887755');
  await app.screenshot('TC_MSTR_009');
  // Esc Close the item form without saving
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { insideModal: true });
  // Discard? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(3);
    // Mouse over the side menu
    await app.hover('#lft-dropdown');
    await app.sleep(1);
    // Menu search: HSN
    await app.fill('input[placeholder="Type to search"]', 'HSN', { insideModal: true });
    await app.sleep(2);
    // Open Master / Inventory Master / HSN/SAC
    await app.click('xpath=//p[normalize-space()="Master / Inventory Master / HSN/SAC"]', { insideModal: true });
    await app.waitText('HSN/SAC List');
    await app.sleep(2);
    // HSN 99887755 is listed
    await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="99887755"]]');
    // Delete on the 99887755 row (clean-up so the case can run again)
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="99887755"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    // 99887755 removed
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="99887755"]]');
  });
});
