// TC_MSTR_163: New code offered in the item master HSN/SAC lookup
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/unit-uqc-hsn-rate-masters.md HS-10 (KB #7e11d1c2)
//   - Group: HSN / SAC master
// Expected:
//   - Selectable
// Destructive: yes
// spec-hash: bfe0e070bf128ba7
import { test, expect } from '../../lib/fixtures';

test('New code offered in the item master HSN/SAC lookup → in QA GST Billing General → pick QA_HSN_163 → save → pick QA_HSNPICK_TMP → Selectable', { tag: ['@TC_MSTR_163', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_163', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Billing General');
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
  // Create/F2
  await app.press('F2');
  await app.waitText('Create HSN/SAC');
  // HSN/SAC Code
  await app.fill('#inphsncode', '99887744', { insideModal: true });
  // HSN/SAC Name
  await app.fill('#inphsnname', 'QA_HSN_163', { insideModal: true });
  // F10 Save
  await app.click('#btn-Save', { insideModal: true });
  await app.sleep(3);
  // Code created and listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_HSN_163"]][.//div[normalize-space()="99887744"]]');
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
  // The new code 99887744 is offered in the item HSN/SAC list
  await app.assertVisible('xpath=//*[normalize-space()="99887744"][not(self::input)]');
  // Click it in the list
  await app.click('xpath=//*[normalize-space()="99887744"][not(self::input)]', { insideModal: true });
  await app.sleep(1.5);
  // Selectable: fills the item's HSN/SAC
  await app.assertValue('#hsn', '99887744');
  await app.screenshot('TC_MSTR_163');
  // Leave the unsaved item form
  await app.press('Escape');
  await app.sleep(2);
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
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
    // HSN 99887744 is listed
    await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="99887744"]]');
    // Delete on the 99887744 row (clean-up so the case can run again)
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="99887744"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    // 99887744 removed
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="99887744"]]');
  });
});
