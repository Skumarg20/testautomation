// TC_SALE_144: Additional charge tax
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-129 (Ajay row 129)
//   - Group: GST and tax
//   - Manual steps: Add taxable additional charge
//   - Needs: any trade
//   - Master (created once in QA GST Garment): ledger QA_Freight_GST18, group Indirect Incomes, GST Applicable, HSN 12345678, Sale Type GST Sale - 18%
// Expected:
//   - A GST-applicable additional charge (QA_Freight_GST18, 50.00) is taxed at its ledger's sale-type rate: 18% = 9.00 added to CGST/SGST Output (6.00 + 4.50 = 10.50 each); invoice 100 + 12 + 50 + 9 = 171.00
// spec-hash: daf3f56362ae45d0
import { test, expect } from '../../lib/fixtures';

test('Additional charge tax → in QA GST Garment → pick QA_Freight → A GST-applicable additional charge (QA_Freight_GST18, 50.00) is taxed…', { tag: ['@TC_SALE_144', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_144', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA GST Garment', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(3);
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
  // Item 100 + 12% = 112.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")][contains(normalize-space(.),"112.00")] | //div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(normalize-space(.),"112.00")]');
  // Empty line in Additional Details
  await app.click('xpath=(//div[contains(@class,"ag-row")]//div[@col-id="ledgerLinkID"][normalize-space()=""])[1]');
  await app.sleep(1);
  // Space: Select Expense list
  await app.press('Space', { note: 'Space: Select Expense list' });
  await app.waitText('Select Expense');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Freight', { insideModal: true });
  await app.sleep(2);
  // QA_Freight_GST18 (Indirect Incomes, GST Applicable, HSN 12345678, Sale Type GST Sale - 18%)
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Freight_GST18"]');
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on %
  await app.assertVisible('xpath=//input[starts-with(@id,\'txt-percentage-\')]');
  // No %: go to Amount
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  await app.press('5');
  // Charge 50.00
  await app.press('0');
  await app.press('Enter');
  await app.sleep(3);
  // Charge row 50.00
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="ledgerLinkID"][normalize-space()="QA_Freight_GST18"]]//div[@col-id="amount"][contains(.,"50.00")]');
  // SGST Output = 6.00 (item) + 9% of 50 (4.50) = 10.50
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="ledgerLinkID"][normalize-space()="SGST Output"]]//div[@col-id="amount"][contains(.,"10.50")]');
  // CGST Output 10.50
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="ledgerLinkID"][normalize-space()="CGST Output"]]//div[@col-id="amount"][contains(.,"10.50")]');
  // Tax Info panel keeps the item tax (6.00)
  await app.assertVisible('xpath=//div[normalize-space(text())="CGST"]/following-sibling::div[1][contains(normalize-space(.),"6.00")]');
  // 100 + 12 + 50 + 9 (18% GST on the charge) = 171.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")][contains(normalize-space(.),"171.00")] | //div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(normalize-space(.),"171.00")]');
  await app.screenshot('TC_SALE_144');
  await app.cleanup(async () => {
    // Esc Close the unsaved bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(2);
    // Yes: exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc Close again if the first click only moved focus
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(2);
    // Yes: exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of the next bill
    await app.press('Escape', { optional: true });
    await app.sleep(2);
    // Esc Close the empty bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
