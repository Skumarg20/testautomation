// TC_SALE_355: Calculation type Inclusive and Tax-on-MRP (Ctrl+R "change calculation")
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-25 (UNVERIFIED; needs the settings change (not done, read-only))
// Expected:
//   - Price includes tax: base = rate x 100/(100+slab)
// spec-hash: 51a3af818bdabada
import { test, expect } from '../../lib/fixtures';

test('Calculation type Inclusive and Tax-on-MRP (Ctrl+R "change calculation") → in QA GST Garment → Price includes tax: base = rate x 100/(100+slab)', { tag: ['@TC_SALE_355', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_355', verifiedOn: '2026-11-19', createsData: false });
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
  // A Last Deal box may show the party's earlier rates
  await app.sleep(2);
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
  await app.press('Control+a');
  // Rate 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-tmp_barcode-1');
  await app.sleep(1);
  // Exclusive (company default): 100 + 12 = 112.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"112.00")]');
  // Ctrl+R: change calculation to Inclusive
  await app.press('Control+r');
  await app.sleep(3);
  // Taxable 89.28 (= 100 x 100/112, rounded so the bill stays 100.00)
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Total : 1 Product")]/following::*[contains(normalize-space(.),"89.28")][1]');
  // CGST 5.36
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"5.36")][1]');
  // SGST 5.36
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"5.36")][1]');
  // Inclusive: rate 100 includes the tax -> invoice 100.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"100.00")]');
  await app.screenshot('TC_SALE_355');
  // Ctrl+R again: back to Exclusive
  await app.press('Control+r');
  await app.sleep(3);
  // Exclusive again
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"112.00")]');
  await app.sleep(2);
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { insideModal: true });
  await app.sleep(2);
  // Confirmation (exit without saving / data will be lost)
  await app.assertVisible('xpath=//ngb-modal-window//button[@id="btnYes"]');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
});
