// TC_MSTR_005: Create an item with a tax category of each rate slab (e.g. 5%, 18%, 28%)
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-04 (KB onedrive_processed_data.csv#a24e37ef, vimeo_transcripts_hinglish_english.csv#59824a8e)
//   - Group: J08 Item master CRUD
// Expected:
//   - Item saves; the chosen category is shown on the item. The list of available category names is UNVERIFIED (default text seen: "Rate wise GST tax rates"). Slabs 5/18/28 are named as common in the transcript
// Destructive: yes
// spec-hash: 8e6a7701bc7f3f27
import { test, expect } from '../../lib/fixtures';

test('Create an item with a tax category of each rate slab (e.g. 5%, 18%, 28%) → in QA GST Mobile Trade → pick QA_Slab5_ → save → Item saves; the chosen category is shown on the item. The list of ava…', { tag: ['@TC_MSTR_005', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_005', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Mobile Trade');
  await app.press('Alt+H');
  await app.sleep(2);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Create Item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(4);
  await app.click('#txtProduct');
  // Product QA_Slab5_{now}
  await app.fill('#txtProduct', 'QA_Slab5_{now}');
  await app.sleep(1);
  await app.click('#unit');
  // Unit PCS
  await app.fill('#unit', 'PCS');
  await app.sleep(2.5);
  // Pick PCS
  await app.click('xpath=//button[@role="option"][normalize-space()="PCS"]', { note: 'Pick PCS' });
  await app.sleep(1);
  await app.click('#hsn');
  // HSN 8517
  await app.fill('#hsn', '8517');
  await app.sleep(3);
  // Pick HSN 8517
  await app.click('xpath=//button[@role="option"][normalize-space()="8517"]', { note: 'Pick HSN 8517' });
  await app.sleep(1);
  await app.click('#taxxCategory');
  // Tax category
  await app.fill('#taxxCategory', 'GST Sale - 5');
  await app.sleep(3);
  // Pick 'GST Sale - 5%'
  await app.click('xpath=//button[@role="option"][normalize-space()="GST Sale - 5%"]', { note: 'Pick \'GST Sale - 5%\'' });
  await app.sleep(1);
  await app.click('#txtcompName');
  // Company
  await app.fill('#txtcompName', 'Others');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  // Others
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true });
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_Slab5_{now}');
  // Tax category GST Sale - 5%
  await app.assertValue('#taxxCategory', 'GST Sale - 5%');
  // Save
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  // No opening stock
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { optional: true, insideModal: true, note: 'No opening stock' });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', 'QA_Slab5_{now}');
  await app.sleep(3);
  // Row of the new item
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="QA_Slab5_{now}"]');
  await app.sleep(1);
  // Modify (F3)
  await app.press('F3');
  await app.sleep(4);
  // Item opened
  await app.assertValue('#txtProduct', 'QA_Slab5_{now}');
  // Saved item shows tax category GST Sale - 5%
  await app.assertValue('#taxxCategory', 'GST Sale - 5%');
  await app.screenshot('TC_MSTR_005_5');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.sleep(2);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Create Item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(4);
  await app.click('#txtProduct');
  // Product QA_Slab18_{now}
  await app.fill('#txtProduct', 'QA_Slab18_{now}');
  await app.sleep(1);
  await app.click('#unit');
  // Unit PCS
  await app.fill('#unit', 'PCS');
  await app.sleep(2.5);
  // Pick PCS
  await app.click('xpath=//button[@role="option"][normalize-space()="PCS"]', { note: 'Pick PCS' });
  await app.sleep(1);
  await app.click('#hsn');
  // HSN 8517
  await app.fill('#hsn', '8517');
  await app.sleep(3);
  // Pick HSN 8517
  await app.click('xpath=//button[@role="option"][normalize-space()="8517"]', { note: 'Pick HSN 8517' });
  await app.sleep(1);
  await app.click('#taxxCategory');
  // Tax category
  await app.fill('#taxxCategory', 'GST Sale - 18');
  await app.sleep(3);
  // Pick 'GST Sale - 18%'
  await app.click('xpath=//button[@role="option"][normalize-space()="GST Sale - 18%"]', { note: 'Pick \'GST Sale - 18%\'' });
  await app.sleep(1);
  await app.click('#txtcompName');
  // Company
  await app.fill('#txtcompName', 'Others');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  // Others
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true });
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_Slab18_{now}');
  // Tax category GST Sale - 18%
  await app.assertValue('#taxxCategory', 'GST Sale - 18%');
  // Save
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  // No opening stock
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { optional: true, insideModal: true, note: 'No opening stock' });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', 'QA_Slab18_{now}');
  await app.sleep(3);
  // Row of the new item
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="QA_Slab18_{now}"]');
  await app.sleep(1);
  // Modify (F3)
  await app.press('F3');
  await app.sleep(4);
  // Item opened
  await app.assertValue('#txtProduct', 'QA_Slab18_{now}');
  // Saved item shows tax category GST Sale - 18%
  await app.assertValue('#taxxCategory', 'GST Sale - 18%');
  await app.screenshot('TC_MSTR_005_18');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.sleep(2);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Create Item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(4);
  await app.click('#txtProduct');
  // Product QA_Slab28_{now}
  await app.fill('#txtProduct', 'QA_Slab28_{now}');
  await app.sleep(1);
  await app.click('#unit');
  // Unit PCS
  await app.fill('#unit', 'PCS');
  await app.sleep(2.5);
  // Pick PCS
  await app.click('xpath=//button[@role="option"][normalize-space()="PCS"]', { note: 'Pick PCS' });
  await app.sleep(1);
  await app.click('#hsn');
  // HSN 8517
  await app.fill('#hsn', '8517');
  await app.sleep(3);
  // Pick HSN 8517
  await app.click('xpath=//button[@role="option"][normalize-space()="8517"]', { note: 'Pick HSN 8517' });
  await app.sleep(1);
  await app.click('#taxxCategory');
  // Tax category
  await app.fill('#taxxCategory', 'GST Sale - 28');
  await app.sleep(3);
  // Pick 'GST Sale - 28%'
  await app.click('xpath=//button[@role="option"][normalize-space()="GST Sale - 28%"]', { note: 'Pick \'GST Sale - 28%\'' });
  await app.sleep(1);
  await app.click('#txtcompName');
  // Company
  await app.fill('#txtcompName', 'Others');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  // Others
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true });
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_Slab28_{now}');
  // Tax category GST Sale - 28%
  await app.assertValue('#taxxCategory', 'GST Sale - 28%');
  // Save
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  // No opening stock
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { optional: true, insideModal: true, note: 'No opening stock' });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', 'QA_Slab28_{now}');
  await app.sleep(3);
  // Row of the new item
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="QA_Slab28_{now}"]');
  await app.sleep(1);
  // Modify (F3)
  await app.press('F3');
  await app.sleep(4);
  // Item opened
  await app.assertValue('#txtProduct', 'QA_Slab28_{now}');
  // Saved item shows tax category GST Sale - 28%
  await app.assertValue('#taxxCategory', 'GST Sale - 28%');
  await app.screenshot('TC_MSTR_005_28');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.cleanup(async () => {
    // Esc Close an open bill (if any)
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    // Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
