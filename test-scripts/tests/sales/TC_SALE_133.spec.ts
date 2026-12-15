// TC_SALE_133: Taxable + exempt items
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-075 (Ajay row 75)
//   - Group: GST and tax
//   - Manual steps: Add taxable and exempt items
//   - Needs: any trade
//   - Data: QA_ items/parties of QA GST Garment; Stock Negative Allowed = Yes
// Expected:
//   - Tax should calculate only for applicable items
// spec-hash: 076878b567c038db
import { test, expect } from '../../lib/fixtures';

test('Taxable + exempt items → in QA GST Garment → Tax should calculate only for applicable items', { tag: ['@TC_SALE_133', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_133', verifiedOn: '2026-11-18', createsData: false });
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
  // Type QA_Item_GST12 in the item search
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
  await app.sleep(2);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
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
  // Cursor on the Barcode cell
  await app.assertVisible('#txt-tmp_barcode-1');
  // Enter on the empty Barcode cell opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Type QA_Item_Exempt in the item search
  await app.press('Q');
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
  await app.sleep(2);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_Exempt"]');
  // Take QA_Item_Exempt
  await app.press('Enter');
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-1');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Free qty: none
  await app.assertVisible('#txt-free-1');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-1');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-1');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-tmp_barcode-2');
  await app.sleep(1);
  // CGST 6.00
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"6.00")][1]');
  // SGST 6.00
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"6.00")][1]');
  // 100 + 12 tax + exempt 50 (no tax) = 162.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"162.00")]');
  await app.screenshot('TC_SALE_133');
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
