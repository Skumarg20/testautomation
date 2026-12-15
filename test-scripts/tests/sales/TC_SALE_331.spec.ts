// TC_SALE_331: Intra-state bill, party Ajay, Sample Item (5%) qty 3 x 100, exclusive
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, positive, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-01 (LIVE 2026-10-05 (and table))
//   - Data: QA_Item_GST5 (GST Sale - 5%, sale rate 100), QA_Party_Debtor (Uttar Pradesh); Stock Negative Allowed = Yes (set in the sale preferences; no stock in this company)
// Expected:
//   - Grid row qty 3.000, rate 100.000, amount 300.000; CGST 7.500, SGST 7.500; footer rows CGST Output / SGST Output 7.500 each; Invoice Value 315.000
// spec-hash: 5c3f3e47e550dc17
import { test, expect } from '../../lib/fixtures';

test('Intra-state bill, party Ajay, Sample Item (5%) qty 3 x 100, exclusive → in QA GST Garment → Grid row qty 3.000, rate 100.000, amount 300.000; CGST 7.500, SGST 7…', { tag: ['@TC_SALE_331', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_331', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Garment', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor on the first Product cell
  await app.sleep(3);
  // Click the first Barcode cell (closes the item list if it opened by itself)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1);
  // Enter on the empty Barcode cell opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Type QA_Item_GST5 in the item search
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
  await app.press('5');
  await app.sleep(2);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  // Take QA_Item_GST5
  await app.press('Enter');
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 3
  await app.press('3');
  await app.press('Enter');
  // Free qty: none
  await app.assertVisible('#txt-free-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-tmp_barcode-1');
  await app.sleep(1);
  // Line amount 300.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="totalAmount" or @col-id="amount"][contains(.,"300")] | //div[@row-index="0"][contains(.,"300.00")]');
  // CGST 7.50
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"7.50")][1]');
  // SGST 7.50
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"7.50")][1]');
  // CGST Output 7.50
  await app.assertVisible('xpath=//*[normalize-space()="CGST Output"]/following::*[contains(normalize-space(.),"7.50")][1]');
  // SGST Output 7.50
  await app.assertVisible('xpath=//*[normalize-space()="SGST Output"]/following::*[contains(normalize-space(.),"7.50")][1]');
  // Invoice Value 315.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"315.00")]');
  await app.screenshot('TC_SALE_331');
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
});
