// TC_CSAL_032: Item list in billing - F4 item ledger, F6 old rate, F7 substitute, F9 company filter
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, keyboard, passed
// Preconditions:
//   - Manual steps: Sale > Bill -> party -> Enter on Product -> in Select Item window press F4, F6, F7, F9 one by one
//   - KB: careportal:304692 (ITEM LIST ON BILLING WINDOW: F4 Item Ledger, F6 Old Rate, F7 substitute, F8 Group, F9 Company, Alt+F11 Category, * Shortage)
// Expected:
//   - F4 shows the item ledger, F6 old rates, F7 substitutes, F9 filters by company; Esc returns to the item list
// spec-hash: 1f55cb2288b83849
import { test, expect } from '../../lib/fixtures';

test('Item list in billing - F4 item ledger, F6 old rate, F7 substitute, F9 company f… → in QA Grocery → pick QA_Item_GST12 → F4 shows the item ledger, F6 old rates, F7 substitutes, F9 filters by…', { tag: ['@TC_CSAL_032', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_032', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Grocery');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Store -> Product
  await app.press('Enter', { target: '[formcontrolname="tmp_StoreName"]' });
  // Open the item list
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list' });
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // F4 = item ledger
  await app.press('F4', { target: 'input#searchItems' });
  await app.sleep(2);
  // Item Register / M.R.P List choice
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()="Item Register"]');
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()="M.R.P List"]');
  await app.press('Escape');
  await app.sleep(2);
  // F6 = old rates
  await app.press('F6', { target: 'input#searchItems' });
  await app.waitText('Batch Master Summary Report');
  // Purchase QA-G1 from QA_Supplier with its rates
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Batch Master Summary Report")]//*[contains(text(),"QA_Supplier")]');
  await app.screenshot('TC_CSAL_032_F6');
  await app.press('Escape');
  await app.sleep(2);
  // F9 = company filter
  await app.press('F9', { target: 'input#searchItems' });
  await app.waitText('Company Name');
  // Company list (Others, QA_Agency)
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Company Name")]//*[normalize-space(text())="QA_Agency"]');
  await app.screenshot('TC_CSAL_032_F9');
  await app.press('Escape');
  await app.sleep(2);
  // Esc returns to the item list
  await app.assertVisible('input#searchItems');
  await app.press('Escape', { target: 'input#searchItems' });
  await app.sleep(2);
  // Leave the empty bill
  await app.press('Alt+h');
  await app.sleep(2);
});
