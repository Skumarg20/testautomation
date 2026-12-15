// TC_MSTR_166: Control Room renames the "HSN / SAC" field
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/unit-uqc-hsn-rate-masters.md HS-13 (KB #d56d2fcd)
//   - Group: HSN / SAC master
// Expected:
//   - Field label may differ per tenant
// spec-hash: 9428e6cf1b81fc78
import { test, expect } from '../../lib/fixtures';

test('Control Room renames the "HSN / SAC" field → in QA GST Mobile Trade → Field label may differ per tenant', { tag: ['@TC_MSTR_166', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_166', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Mobile Trade');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.assertSetting('HSN/SAC Required? = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // Settings
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  // Control Room > Configure
  await app.click('xpath=//*[normalize-space()="Control Room"]/ancestor::*[.//button[contains(normalize-space(),"Configure")]][1]//button[contains(normalize-space(),"Configure")]');
  await app.waitText('All Options');
  await app.sleep(2);
  // Search 'HSN'
  await app.fill('xpath=//input[@placeholder="Search"]', 'HSN');
  await app.sleep(2);
  // Row 'HSN/SAC Field Name (Rename)'
  await app.assertVisible('#txt1027');
  await app.click('#txt1027');
  await app.press('Control+a', { target: '#txt1027' });
  await app.press('Delete', { target: '#txt1027' });
  // Rename to 'QA HSN Code'
  await app.fill('#txt1027', 'QA HSN Code');
  await app.press('Tab', { target: '#txt1027' });
  await app.assertValue('#txt1027', 'QA HSN Code');
  await app.sleep(1);
  // Esc: save changes?
  await app.press('Escape');
  await app.sleep(1.5);
  // Save
  await app.click('xpath=//div[contains(@class,\'modal\')]//button[@id=\'btnYes\']', { insideModal: true });
  await app.sleep(4);
  await app.reload();
  await app.sleep(6);
  await app.press('Alt+H');
  await app.sleep(2);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Create Item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // HSN field label is 'QA HSN Code'
  await app.assertVisible('xpath=//label[starts-with(normalize-space(),"QA HSN Code")]');
  // No 'HSN/SAC' label
  await app.assertNotVisible('xpath=//label[starts-with(normalize-space(),"HSN/SAC")]');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.screenshot('TC_MSTR_166');
  await app.press('Alt+H');
  await app.sleep(2);
  // Settings
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  // Control Room > Configure
  await app.click('xpath=//*[normalize-space()="Control Room"]/ancestor::*[.//button[contains(normalize-space(),"Configure")]][1]//button[contains(normalize-space(),"Configure")]');
  await app.waitText('All Options');
  await app.sleep(2);
  // Search 'HSN'
  await app.fill('xpath=//input[@placeholder="Search"]', 'HSN');
  await app.sleep(2);
  // Row 'HSN/SAC Field Name (Rename)'
  await app.assertVisible('#txt1027');
  await app.click('#txt1027');
  await app.press('Control+a', { target: '#txt1027' });
  await app.press('Delete', { target: '#txt1027' });
  // Rename to 'HSN/SAC'
  await app.fill('#txt1027', 'HSN/SAC');
  await app.press('Tab', { target: '#txt1027' });
  await app.assertValue('#txt1027', 'HSN/SAC');
  await app.sleep(1);
  // Esc: save changes?
  await app.press('Escape');
  await app.sleep(1.5);
  // Save
  await app.click('xpath=//div[contains(@class,\'modal\')]//button[@id=\'btnYes\']', { insideModal: true });
  await app.sleep(4);
  await app.reload();
  await app.sleep(6);
  await app.press('Alt+H');
  await app.sleep(2);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Create Item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // HSN field label is 'HSN/SAC'
  await app.assertVisible('xpath=//label[starts-with(normalize-space(),"HSN/SAC")]');
  // No 'QA HSN Code' label
  await app.assertNotVisible('xpath=//label[starts-with(normalize-space(),"QA HSN Code")]');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.screenshot('TC_MSTR_166_default');
  await app.cleanup(async () => {
    // Esc Close an open bill (if any)
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    // Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    // Settings
    await app.click('#aControlRoomSetting');
    await app.sleep(2);
    // Control Room > Configure
    await app.click('xpath=//*[normalize-space()="Control Room"]/ancestor::*[.//button[contains(normalize-space(),"Configure")]][1]//button[contains(normalize-space(),"Configure")]');
    await app.waitText('All Options');
    await app.sleep(2);
    // Search 'HSN'
    await app.fill('xpath=//input[@placeholder="Search"]', 'HSN');
    await app.sleep(2);
    await app.click('#txt1027');
    await app.press('Control+a', { target: '#txt1027' });
    await app.press('Delete', { target: '#txt1027' });
    // Rename to 'HSN/SAC'
    await app.fill('#txt1027', 'HSN/SAC');
    await app.press('Tab', { target: '#txt1027' });
    await app.sleep(1);
    // Esc: save changes?
    await app.press('Escape');
    await app.sleep(1.5);
    // Save
    await app.click('xpath=//div[contains(@class,\'modal\')]//button[@id=\'btnYes\']', { optional: true, insideModal: true });
    await app.sleep(4);
    await app.reload();
    await app.sleep(6);
  });
});
