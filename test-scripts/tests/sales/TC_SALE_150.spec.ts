// TC_SALE_150: GST + round-off
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-179 (Ajay row 179)
//   - Group: GST and tax
//   - Manual steps: Create taxable bill → enable round-off
//   - Needs: changes tenant settings, xdist group
// Expected:
//   - Tax, round-off and grand total should be correct
// Destructive: yes
// spec-hash: 692e6e6d6fab2371
import { test, expect } from '../../lib/fixtures';

test('GST + round-off → in QA GST Billing General → save → Tax, round-off and grand total should be correct', { tag: ['@TC_SALE_150', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_150', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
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
  // Type QA_Item_GST12 (the item list opens and filters)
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
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Rate 99.99
  await app.press('9');
  await app.press('9');
  await app.press('.');
  await app.press('9');
  await app.press('9');
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // CGST 6.00
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"6.00")][1]');
  // SGST 6.00
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"6.00")][1]');
  // Before save: 99.99 + 6.00 + 6.00 = 111.99
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"111.99")]');
  // Save (first F10 goes to the customer field)
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // Print window = bill saved
  await app.waitText('Select Format');
  // Round Off line added on save
  await app.assertText('Round Off');
  // Round off +0.01
  await app.assertVisible('xpath=//*[normalize-space()="Round Off"]/following::*[contains(normalize-space(.),"0.01")][1]');
  // Grand total rounded to 112.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"112.00")]');
  await app.screenshot('TC_SALE_150');
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
});
