// TC_SALE_146: Exclusive + discount
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-175 (Ajay row 175)
//   - Group: GST and tax
//   - Manual steps: Exclusive GST → apply item discount
//   - Needs: any trade
// Expected:
//   - Tax and net amount should calculate correctly
// spec-hash: 4d870716c335c778
import { test, expect } from '../../lib/fixtures';

test('Exclusive + discount → in QA GST Computer Hardware → Tax and net amount should calculate correctly', { tag: ['@TC_SALE_146', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_146', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Computer Hardware', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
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
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Disc 10
  await app.press('1');
  await app.press('0');
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Total Item Disc. 10.00
  await app.assertVisible('xpath=//*[normalize-space()="Total Item Disc."]/following::*[contains(normalize-space(.),"10.00")][1]');
  // CGST 5.40
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"5.40")][1]');
  // SGST 5.40
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"5.40")][1]');
  // Exclusive, 10% discount: taxable 90.00 + GST 10.80 = 100.80
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"100.80")]');
  await app.screenshot('TC_SALE_146');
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
