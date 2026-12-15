// TC_MSTR_035: Billing prohibited = No/Yes on an item
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-19b (KB careportal_enriched_v5.csv#6dffb56b)
//   - Group: J08 Item master CRUD
// Expected:
//   - A prohibited item cannot be billed (field label text partly cut in KB, UNVERIFIED)
// Destructive: yes
// spec-hash: c2e5169cfe7fd1be
import { test, expect } from '../../lib/fixtures';

test('Billing prohibited = No/Yes on an item → in QA Garment → open Sale Bill → pick QA_Item_Hid → pick QA_Item_GST1 → A prohibited item cannot be billed (field label text partly cut in KB…', { tag: ['@TC_MSTR_035', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_035', createsData: false });
  await app.useCompany('QA Garment');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // QA_Item_Hidden exists (Prohibited = Yes)
  await app.waitText('QA_Item_Hidden');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.openScreen('sale_bill');
  // Close the preferences popup, first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('QA_Item_GST12');
  await app.fill('input#searchItems', 'QA_Item_Hid', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_Hidden"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Prohibited = Yes: not taken
  await app.assertVisible('input#searchItems');
  await app.press('Control+a', { target: 'input#searchItems' });
  await app.fill('input#searchItems', 'QA_Item_GST1', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Prohibited = No item is added normally
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  await app.assertNoText('QA_Item_Hidden');
  await app.screenshot('TC_MSTR_035');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
