// TC_COTH_175: Daily flow 4: the registered-customer sale lands in GSTR-1 B2B and an unregistered one in B2C
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p1
// Tags: trade:all, e2e, gst, passed
// Preconditions:
//   - Data: TC_COTH_174 bill; plus a cash sale of 1 qty to an unregistered party
//   - Manual steps: GSTR-1 for the month -> Enter on B2B and B2C rows
//   - KB: careportal:298302 (GSTR-1)
//   - Data: plus a cash sale of 1 qty to an unregistered party (QA_Party_Debtor, QA_Item_GST12 x1 = 100 + 12)
// Expected:
//   - B2B lists the GSTIN bill with taxable 600 and tax 72; B2C Small includes the cash sale taxable 150 and tax 18
// Destructive: yes
// spec-hash: 5347dc4f3b986a95
import { test, expect } from '../../lib/fixtures';

test('Daily flow 4: the registered-customer sale lands in GSTR-1 B2B and an unregiste… → in QA GST Billing General → save → B2B lists the GSTIN bill with taxable 600 and tax 72; B2C Small inclu…', { tag: ['@TC_COTH_175', '@p1', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_175', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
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
  // Remember this new bill's number
  await app.readValue('[formcontrolname="entryNo"]', 'b2bno');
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
  // Qty 6
  await app.press('6');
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
  // CGST 36.00
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"36.00")][1]');
  // Registered customer: taxable 600 + tax 72 = 672
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"672.00")]');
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
  // Remember this new bill's number
  await app.readValue('[formcontrolname="entryNo"]', 'b2cno');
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
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Unregistered customer: taxable 100 + tax 12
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
  // B2B > Taxable Sales
  await app.clickText('Taxable Sales');
  await app.press('Enter');
  await app.waitText('GSTIN/UIN of Recipient');
  await app.sleep(2);
  // This run's GSTIN bill {ctx.b2bno} (672.00) is in B2B
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Party_B2B"]][.//div[normalize-space()="09AAACB5678B1ZR"]][.//div[contains(normalize-space(.),"672.00")]][.//div[contains(normalize-space(.),"{ctx.b2bno}")]]');
  // The unregistered customer's bill is not in B2B
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Party_Debtor"]]');
  await app.screenshot('TC_COTH_175_b2b');
  await app.clickText('Back');
  await app.sleep(3);
  await app.clickText('B2C(Small)', { exact: false });
  await app.press('Enter');
  await app.sleep(4);
  // B2C(Small) lists this run's unregistered QA_Party_Debtor bill {ctx.b2cno} of 112.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Party_Debtor"]][.//div[contains(normalize-space(.),"112.00")]][.//div[contains(normalize-space(.),"{ctx.b2cno}")]]');
  await app.screenshot('TC_COTH_175_b2cs');
});
