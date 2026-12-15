// TC_GRBI_393: Bill discount is asked in grocery sale bill by default (saleBillDiscount = Yes)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, settings, positive, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Control Room > Sale Bill > Ask Bill Discount & Item Discount on Billing > Bill Discount ticked (207 grocery default T)
//   - Manual steps: Sale > Bill -> Create -> add an item -> move to the footer
//   - KB: registry setting 207 saleBillDiscount (migrationXml businesstype 17 raw T^^^^^^); careportal:308988
// Expected:
//   - The Bill Disc. % / amount field is available in the bill footer and the discount reduces the invoice value
// Destructive: yes
// spec-hash: d53e9f1a09643b55
import { test, expect } from '../../lib/fixtures';

test('Bill discount is asked in grocery sale bill by default (saleBillDiscount = Yes) → in QA GST Grocery → The Bill Disc. % / amount field is available in the bill footer and t…', { tag: ['@TC_GRBI_393', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_393', createsData: false });
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+H');
  await app.sleep(2);
  // Exclusive so 10% is easy to check
  await app.setSetting('Calculation Type in Sale #1 = Exclusive');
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
  // List filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  // Take the M.R.P lot
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A', { target: '#txt-quantity-0' });
  // Qty 2
  await app.press('2', { target: '#txt-quantity-0' });
  await app.assertValue('#txt-quantity-0', '2');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Free 0 (column shown with Sales Promotions)
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  // Rate 100
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // 'Update Change Rate' popup: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Disc: next line
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  await app.sleep(1.5);
  // Before discount: 200 + 12% = 224.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(translate(.,",",""),"224.00")]');
  // Editable Bill Disc. % field in the footer (Bill Discount ticked by default)
  await app.assertVisible('xpath=//input[starts-with(@id,"txtbillDiscountPercentage")]');
  await app.assertEnabled('xpath=//input[starts-with(@id,"txtbillDiscountPercentage")]');
  // Bill Discount %
  await app.click('xpath=//input[starts-with(@id,"txtbillDiscountPercentage")]');
  await app.press('Control+A');
  // Bill discount 10%
  await app.press('1');
  await app.press('0');
  await app.press('Tab');
  await app.sleep(2.5);
  // Discount 10% of 200 = 20.00
  await app.assertVisible('xpath=//span[contains(.,"Total Disc.") and contains(.,"20.00")]');
  // Net: 180 taxable + 21.60 GST = 201.60
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(translate(.,",",""),"201.60")]');
  await app.screenshot('TC_GRBI_393');
  await app.cleanup(async () => {
    // Leave the unsaved bill
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Back to the grocery default
    await app.setSetting('Calculation Type in Sale #1 = Inclusive');
  });
});
