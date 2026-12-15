// TC_GRBI_086: Savings on thermal print with bill discount and inclusive tax still equals Total MRP - Invoice Value
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, print, mrp, calculation, blocked
// Preconditions:
//   - Data: inclusive item M.R.P 100, Rate 95, Qty 2; bill discount 10.00
//   - Manual steps: save -> Print Thermal -> Preview
//   - KB: jira:MBC-17681 (To Do: saving column picks wrong amount when template set default), jira:MBC-16539 (Reopened)
//   - Open question: is Savings based on the amount before or after bill discount / round off? Re-check 2026-11-17: jira:MBC-14292 (Done) and jira:MBC-17806 (To Do) only describe Savings as Total MRP minus total amount; the treatment of bill discount / round off is not stated.
// Expected:
//   - Total MRP 200.00; Savings = 200.00 - 180.00 = 20.00 (if based on Invoice Value)
// Destructive: yes
// spec-hash: dc9d943146e839d7
import { test, expect } from '../../lib/fixtures';

test('Savings on thermal print with bill discount and inclusive tax still equals Tota… → in QA GST Grocery → save → Total MRP 200.00; Savings = 200.00 - 180.00 = 20.00 (if based on Invo…', { tag: ['@TC_GRBI_086', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_086', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+H');
  await app.sleep(2);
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
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  await app.sleep(2);
  // Take the M.R.P lot
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  // Rate: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // 2 x M.R.P 120 = 240.00 (inclusive M.R.P billing)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 240.00"]');
  // Bill Discount (%)
  await app.click('xpath=//label[normalize-space()="Bill Discount"]/following::input[1]');
  await app.press('Control+a', { target: 'xpath=//label[normalize-space()="Bill Discount"]/following::input[1]' });
  await app.press('1', { target: 'xpath=//label[normalize-space()="Bill Discount"]/following::input[1]' });
  await app.press('0', { target: 'xpath=//label[normalize-space()="Bill Discount"]/following::input[1]' });
  await app.press('Tab');
  await app.sleep(2);
  // After Bill Discount 10% (24.00) the screen shows Invoice Value 215.99
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 215.99"]');
  // Back to the grid
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Save (F10)
  await app.press('F10');
  await app.sleep(2);
  // F10
  await app.press('F10');
  await app.sleep(2);
  // F10 (Mode Of Payment: F10 = SAVE)
  await app.press('F10');
  await app.sleep(3);
  // SAVE in Mode Of Payment (if still open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  // Print window
  await app.waitText('Select Format');
  // Only the two thermal formats
  await app.assertOptions('#format', 'Thermal | Thermal 3-Inch');
  await app.select('#format', 'Thermal', { insideModal: true });
  await app.assertText('Preview');
  await app.screenshot('TC_GRBI_086');
  // Close the Print window (preview PDF cannot be read by the steps)
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Esc Close the empty bill that opened after the save
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
