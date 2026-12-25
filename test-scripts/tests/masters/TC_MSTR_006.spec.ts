// TC_MSTR_006: Tax Category pre-filled on a new Create Item form
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-04b (KB onedrive_processed_data.csv#a24e37ef)
//   - Group: J08 Item master CRUD
// Expected:
//   - Without a Rate wise GST tax setting for the item (or its company/category/salt), Tax Category on Create Item is NOT pre-filled: it shows 'Select Tax Category' and offers the normal GST rate list (e.g. GST Sale - 12%)
//   - It is pre-filled with 'Rate wise GST tax rates' only when Rate wise GST tax is set for the item or a list it belongs to
// spec-hash: e3bfd9106a008a33
import { test, expect } from '../../lib/fixtures';

test('Tax Category Not Pre-Filled On New Item → QA GST Computer Hardware → Item List → Create/F2 → Tax Category Empty, Placeholder Select Tax Category → Type GST Sale → GST Sale - 12% Offered', { tag: ['@TC_MSTR_006', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_006', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Tax Category* field on Create Item
  await app.assertVisible('#taxxCategory');
  // No Rate wise GST tax is set in this company: the field is NOT pre-filled
  await app.assertValue('#taxxCategory', '');
  // It shows the placeholder 'Select Tax Category'
  await app.assertVisible('xpath=//input[@id="taxxCategory"][@placeholder="Select Tax Category"]', { note: 'It shows the placeholder \'Select Tax Category\'' });
  await app.assertNotVisible('xpath=//input[@id="taxxCategory"][contains(@value,"Rate wise")]');
  // Type GST Sale in Tax Category
  await app.fill('#taxxCategory', 'GST Sale');
  await app.sleep(2);
  // The normal GST rate list (Sale master) is offered
  await app.assertVisible('xpath=//*[@role="option"][contains(normalize-space(.),"GST Sale - 12%")]');
  await app.screenshot('TC_MSTR_006');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    // Esc Close the form (nothing saved)
    await app.click('xpath=//button[contains(normalize-space(.),"Close")][contains(normalize-space(.),"Esc")]', { optional: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
