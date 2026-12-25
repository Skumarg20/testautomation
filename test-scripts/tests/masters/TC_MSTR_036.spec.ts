// TC_MSTR_036: New item (with its tax category) is selectable in a sale bill and the GST rate applied equals the item's category
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-20 (KB careportal_enriched_v5.csv#7e11d1c2 ("apply the correct GST rate to the item"))
//   - Group: J08 Item master CRUD
//   - Data: QA_Item_GST18 created in this company with GST Sale - 18%
// Expected:
//   - Rate on the bill = category rate. Belongs to J05/J07 but is the downstream check for this journey
// spec-hash: fc08cda8ad18f06f
import { test, expect } from '../../lib/fixtures';

test('New Item Tax Category Applied In Sale Bill → QA GST Mobile Trade → New Sale Bill → QA_Party_Debtor → QA_Item_GST18 (GST Sale - 18%) Qty 1 → CGST 9.00, SGST 9.00 → Invoice Value 118.00', { tag: ['@TC_MSTR_036', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_036', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Mobile Trade');
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_GST18 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST18 (opens the item list)' });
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
  await app.press('8');
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST18"]');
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
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Item QA_Item_GST18 (category GST Sale - 18%): CGST 9% of 100
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="9.00"]');
  // Tax Info: SGST 9.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="9.00"]');
  // 100 + 18% = 118.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 118.00"]');
  await app.screenshot('TC_MSTR_036');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.sleep(3);
});
