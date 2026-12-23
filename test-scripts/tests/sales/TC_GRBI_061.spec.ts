// TC_GRBI_061: Grocery default inclusive sale: Rate 105 at GST 5% gives taxable 100.00 and tax 5.00
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, gst, calculation, passed
// Preconditions:
//   - Settings: Calculation Type in Sale = Inclusive (grocery default, CR 2354 = 1)
//   - Data: local Cash party; item GST 5%, Rate 105
//   - Manual steps: Sale > Bill -> item -> Qty 1 -> save
//   - KB: registry 2354; Sale_Bill_1.0.0.xls#4 (Invoice Value inclusive = ((Rate*Qty)-Discounts)+Additional Amount); 17-purchase-sale-entry-reference.md part 13 (inclusive taxable = amount x 100 / (100 + tax%))
//   - Settings: Ask Party in Retail Billing (#1) changed Don't Ask -> Ask in this company so a ledger party can be chosen; left as Ask
// Expected:
//   - Taxable 100.00, CGST 2.50, SGST 2.50, Invoice Value 105.00
// spec-hash: b6cfabc5787aae80
import { test, expect } from '../../lib/fixtures';

test('Grocery default inclusive sale: Rate 105 at GST 5% gives taxable 100.00 and tax… → in QA GST Grocery → Taxable 100.00, CGST 2.50, SGST 2.50, Invoice Value 105.00', { tag: ['@TC_GRBI_061', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_061', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['Calculation Type in Sale = Inclusive', 'CR 2354 = 1)'] });
  // Precondition: Calculation Type in Sale = Inclusive
  await app.ensureSetting('Calculation Type in Sale = Inclusive', { optionalEnv: true });
  // Precondition: CR 2354 = 1)
  await app.ensureSetting('CR 2354 = 1)', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Grocery default: Inclusive
  await app.assertSetting('Calculation Type in Sale #1 = Inclusive');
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
  // Type QA_Item_GST5 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST5 (opens the item list)' });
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
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  // Take the M.R.P lot
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Rate: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Rate 105.00 (M.R.P)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"][contains(.,"105.00")]');
  // CGST 2.5% of taxable 100.00 (105 x 100 / 105)
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="2.50"]');
  // Tax Info: SGST 2.50
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="2.50"]');
  // Invoice Value 105.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 105.00"]');
  await app.screenshot('TC_GRBI_061');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.waitText('Getting Started');
});
