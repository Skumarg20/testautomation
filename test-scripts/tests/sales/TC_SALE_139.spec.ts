// TC_SALE_139: GST exemption
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-095 (Ajay row 95)
//   - Group: GST and tax
//   - Manual steps: Add GST-exempt item
//   - Needs: any trade
// Expected:
//   - GST should be zero
// spec-hash: 6cb77ce01ae7dbd5
import { test, expect } from '../../lib/fixtures';

test('GST exemption → in QA GST Grocery → GST should be zero', { tag: ['@TC_SALE_139', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_139', verifiedOn: '2026-11-18', createsData: false });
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
  // Type QA_Item_Exempt (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_Exempt (opens the item list)' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('E');
  await app.press('x');
  await app.press('e');
  await app.press('m');
  await app.press('p');
  await app.press('t');
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_Exempt"]');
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
  // Also a 12% item for contrast
  await app.press('Q');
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
  await app.assertVisible('#txt-quantity-1');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Rate: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Back on the exempt line: Tax Info shows that line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1.5);
  // Exempt line: CGST 0.00
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="0.00"]');
  // Exempt line: SGST 0.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="0.00"]');
  // Blank line: Tax Info shows the bill totals
  await app.click('xpath=//div[@row-index="2"]//div[@col-id="itemLinkID"]');
  await app.sleep(1.5);
  // Bill tax comes only from the 12% item (120 incl.: 12.86 / 2)
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.43"]');
  // Invoice 100 (exempt, no tax) + 120
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 220.00"]');
  await app.screenshot('TC_SALE_139');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.waitText('Getting Started');
});
