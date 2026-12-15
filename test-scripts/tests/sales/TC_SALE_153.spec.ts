// TC_SALE_153: Check tax information CGST and SGST And Central Case IGST, CESS it's calculation is correct or not,
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-022 (Sale checklist row 22)
//   - Group: GST and tax
//   - Needs: any trade
// Expected:
//   - Local party: CGST and SGST are equal halves of the GST; inter-state party: IGST only; amounts match the rate on the taxable value (cess not covered)
// spec-hash: 68381d5efb6a513b
import { test, expect } from '../../lib/fixtures';

test('Check tax information CGST and SGST And Central Case IGST, CESS it\'s calculatio… → in QA GST Grocery → Local party: CGST and SGST are equal halves of the GST; inter-state p…', { tag: ['@TC_SALE_153', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_153', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery');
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
  // Type QA_Item_GST12 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST12 (opens the item list)' });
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
  await app.press('2');
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  // Take the M.R.P lot
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Rate: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Local: CGST 6% of 107.14 (120 incl.)
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.43"]');
  // SGST equal to CGST
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.43"]');
  // No IGST locally
  await app.assertNotVisible('xpath=//div[normalize-space()="IGST"]');
  // Invoice Value 120.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 120.00"]');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.waitText('Getting Started');
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true, note: 'Pick QA_Party_Interstate' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Interstate');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_GST12 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST12 (opens the item list)' });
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
  await app.press('2');
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  // Take the M.R.P lot
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Rate: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Inter-state: IGST 12% of 107.14
  await app.assertVisible('xpath=//div[normalize-space()="IGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="12.86"]');
  // No CGST/SGST inter-state
  await app.assertNotVisible('xpath=//div[normalize-space()="CGST"]');
  // Invoice Value 120.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 120.00"]');
  await app.screenshot('TC_SALE_153');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.waitText('Getting Started');
});
