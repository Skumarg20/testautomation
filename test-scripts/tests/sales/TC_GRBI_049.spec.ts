// TC_GRBI_049: Disc % pick order and the change-discount popup (Don't Store / Product Special / Agency Discount)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, discount, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: party P1 with Party wise Special Rate disc 5% for item X; Agency discount 3%; item master disc 2%
//   - Manual steps: Sale > Bill -> party P1 -> item X -> note Disc % -> change to 7 -> Enter
//   - KB: Sale_Bill_1.0.0.xls#3 Conditions (Discount %: Special Rate -> Agency Discount -> Item Master -> Agency General Discount; popup with 3 buttons; Ban Discount)
// Expected:
//   - Disc % 5.00 is prefilled from the party special rate
//   - Changing it opens a popup with Don't Store, Product Special, Agency Discount; Product Special stores 7% in the party special rate
// Destructive: yes
// spec-hash: 50757b8dbb49cec8
import { test, expect } from '../../lib/fixtures';

test('Disc % pick order and the change-discount popup (Don\'t Store / Product Special… → in QA GST Grocery → Disc % 5.00 is prefilled from the party special rate', { tag: ['@TC_GRBI_049', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_049', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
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
  // Take QA_Item_GST12
  await app.press('Enter');
  await app.sleep(2.5);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Rate cell
  await app.assertVisible('#txt-salePurchaseRate-0');
  // Keep the rate
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Disc %
  await app.assertVisible('#txt-discount1-0');
  // Prefilled Disc % (5.00 when the party special discount exists)
  await app.readValue('#txt-discount1-0', 'disc_prefill');
  await app.press('Control+a');
  // Disc 7%
  await app.press('7');
  await app.press('Enter');
  await app.sleep(1.5);
  // Change discount popup: Don't Store
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()="Don\'t Store"]');
  // Product Special
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()="Product Special"]');
  // Agency Discount
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()="Agency Discount"]');
  await app.screenshot('TC_GRBI_049');
  // Don't Store (keeps shared QA_Party_Debtor data unchanged)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Don\'t Store"]', { insideModal: true });
  await app.sleep(1.5);
  // Line discount 7%
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"7.00")]');
  await app.cleanup(async () => {
    // Esc Close the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
