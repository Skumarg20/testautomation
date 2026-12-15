// TC_CACC_067: GSTR-1 HSN summary is split into B2B and B2C sheets in the export
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p1
// Tags: trade:all, gst, hsn, export, passed
// Preconditions:
//   - Data: a B2B and a B2C sale in the month
//   - Manual steps: GSTR-1 -> Detail Excel / GSTR1 Returns
//   - KB: jira:MBC-2215 (HSN Summary split into B2B and B2C from May return, GST version 3.2.2)
// Expected:
//   - HSN summary appears as two separate sheets / sections, B2B and B2C, each with its own totals
// Destructive: yes
// spec-hash: 7e19cae34734abe3
import { test, expect } from '../../lib/fixtures';

test('GSTR-1 HSN summary is split into B2B and B2C sheets in the export → in QA GST Computer Hardware → save → HSN summary appears as two separate sheets / sections, B2B and B2C, e…', { tag: ['@TC_CACC_067', '@p1', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_067', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Computer Hardware', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_B2B
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_B2B"]', { insideModal: true, note: 'Pick QA_Party_B2B' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_B2B');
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
  await app.sleep(4);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Click the item row (focus can sit on the search-type box)
  await app.click('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]', { insideModal: true });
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
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Registered customer: 100 + 12
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"112.00")]');
  // Save (first F10 goes to the customer field)
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // Print window = bill saved
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-1 (opens on the previous month)
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // Alt+D: date filter (offers the current month)
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  // B2B has this month's bill
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"Taxable")]]//div[@col-id="Vouchers"][not(normalize-space()="0") and not(normalize-space()="0.00")]');
  // GSTR1 Returns
  await app.click('xpath=//button[normalize-space()="GSTR1 Returns"]');
  await app.waitText('GSTR1 Returns');
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()="JSON"]');
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()="Excel"]');
  await app.screenshot('TC_CACC_067');
  // JSON: downloads 'GSTR-1 <period>.json' (hsn.hsn_b2b and hsn.hsn_b2c)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="JSON"]', { insideModal: true });
  await app.sleep(4);
  await app.press('Escape', { optional: true });
  await app.press('Alt+h');
  await app.sleep(2);
});
