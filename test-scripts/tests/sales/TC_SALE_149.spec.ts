// TC_SALE_149: GST + additional charges
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-178 (Ajay row 178)
//   - Group: GST and tax
//   - Manual steps: Add taxable item → add additional charge
//   - Needs: any trade
// Expected:
//   - Charge added in Additional Details is added to the invoice value; GST follows the charge ledger configuration (default Freight - Inward: no GST, so tax unchanged)
// spec-hash: fb39591e2016ddae
import { test, expect } from '../../lib/fixtures';

test('GST + additional charges → in QA GST Pharma Distribution → Charge added in Additional Details is added to the invoice value; GST…', { tag: ['@TC_SALE_149', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_149', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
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
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QAB1"]');
  // Take batch QAB1
  await app.press('Enter', { note: 'Take batch QAB1' });
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Quantity 1
  await app.press('1');
  await app.press('Enter');
  // Go to the next empty line
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Tax Info: CGST 6.00
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.00"]');
  // Tax Info: SGST 6.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.00"]');
  // Before the charge: 100 + 12% = 112.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 112.00"]');
  // Tab: cursor to Additional Details
  await app.press('Tab');
  await app.sleep(1.5);
  // First free Additional Details line
  await app.assertVisible('#txt-ledgerLinkID-2');
  // Space: ledger list
  await app.press('Space');
  await app.waitText('Select Expense');
  // Freight ledger
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Freight - Inward"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  // % blank
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  // Amount 50
  await app.press('5');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(2);
  // Freight line added
  await app.assertVisible('xpath=//div[@col-id="ledgerLinkID"][normalize-space()="Freight - Inward"]');
  // Tax unchanged: the freight ledger carries no GST (GST not applicable on it)
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.00"]');
  // Tax Info: SGST 6.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.00"]');
  // Invoice Value = 100 + 12 + 50 = 162.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 162.00"]');
  await app.screenshot('TC_SALE_149');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.waitText('Getting Started');
});
