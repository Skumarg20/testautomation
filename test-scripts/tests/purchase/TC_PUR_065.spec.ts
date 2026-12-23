// TC_PUR_065: Intra-state registered supplier, Sample Item (5%) qty 10 x purchase rate 100, exclusive
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-01 (table (independent); screen UNVERIFIED for purchase)
//   - Data: QA_Supplier registered (GSTIN 09AAACQ1234A1Z2, Uttar Pradesh)
// Expected:
//   - Taxable 1000.00, CGST 25.00 + SGST 25.00 (table 5% on 1000 = 50 total), bill value 1050.00 (round-off per D5)
// spec-hash: 09c295d5001f6626
import { test, expect } from '../../lib/fixtures';

test('Intra-state registered supplier, Sample Item (5%) qty 10 x purchase rate 100, e… → in QA GST Computer Hardware → Taxable 1000.00, CGST 25.00 + SGST 25.00 (table 5% on 1000 = 50 total…', { tag: ['@TC_PUR_065', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_065', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(3);
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier (registered, GSTIN)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier (registered, GSTIN)' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QA-T065');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-itemLinkID-0');
  // Type QA_Item_GST5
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
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  await app.press('Enter');
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 10
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Free: none
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Purchase rate 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Disc: none
  await app.press('Enter');
  await app.sleep(2);
  // CGST 25.00
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"25.00")][1]');
  // SGST 25.00
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"25.00")][1]');
  // Taxable 1,000 + CGST 25 + SGST 25 = 1,050.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"1,050.00")]');
  await app.screenshot('TC_PUR_065');
  // Esc Close the unsaved purchase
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
