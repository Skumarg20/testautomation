// TC_GRBI_026: Additional Details ledger list, percentage-amount linkage and predefined ledger protection
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:grocery, trade:billing, calculation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Purchase > Bill with Goods Value 2000 -> Additional Details -> Space on Ledger Name -> pick an expense ledger -> enter 5 in % -> then clear and enter Amount 50
//   - KB: Purchase_Bill_1.0.0.xls#2 Conditions (Additional Details: list shows Direct/Indirect Income/Expenses, Duties & Tax; % auto calculated from amount; amount calculated on total bill amount from %; predefined ledger can not be modified/deleted); #1 (Percentage max 100.00, Amount max 9999999.99)
// Expected:
//   - Only ledgers under Direct Income, Direct Expenses, Indirect Income, Indirect Expenses, Duties & Tax are listed
//   - 5% gives Amount 100.00; Amount 50 gives 2.50%
//   - Percentage above 100.00 is not accepted; predefined ledgers cannot be modified or deleted from the list
// Destructive: yes
// spec-hash: dbcb6f4a74ed6569
import { test, expect } from '../../lib/fixtures';

test('Additional Details ledger list, percentage-amount linkage and predefined ledger… → in QA GST Grocery → pick QA_Exp_Txn → Only ledgers under Direct Income, Direct Expenses, Indirect Income, I…', { tag: ['@TC_GRBI_026', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_026', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  await app.waitText('Select Party');
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { insideModal: true });
  // Invoice No.
  await app.click('xpath=//input[starts-with(@id,"txtentryNo")]');
  await app.press('Q');
  await app.press('A');
  await app.press('G');
  await app.press('2');
  await app.press('6');
  // Invoice date
  await app.press('Enter');
  // To the first product cell
  await app.press('Enter');
  await app.sleep(1);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_Item_GST12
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
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // M.R.P as offered
  await app.press('Enter');
  await app.sleep(1.2);
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 20
  await app.press('2');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  // Rate 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.2);
  await app.press('Control+A');
  // Disc 0%
  await app.press('0');
  await app.press('Enter');
  await app.waitText('M.R.P Details');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(1.5);
  // Additional Details: empty line
  await app.click('xpath=(//div[@row-index="2"]//div[@col-id="ledgerLinkID"])[1]');
  // Spacebar: expense ledgers
  await app.press('Space', { target: '#txt-ledgerLinkID-2' });
  await app.waitText('Select Expense');
  await app.sleep(1.5);
  // Party groups not listed
  await app.assertNoText('Sundry Debtors');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Exp_Txn', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Exp_Txn"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-percentage-2' });
  await app.press('5', { target: '#txt-percentage-2' });
  await app.press('Enter', { target: '#txt-percentage-2' });
  await app.sleep(1.5);
  // 5% of 2,000 = 100
  await app.assertValue('#txt-amount-2', '100');
  await app.click('xpath=(//div[@row-index="2"]//div[@col-id="percentage"])[1]');
  await app.press('Control+A', { target: '#txt-percentage-2' });
  await app.press('Backspace', { target: '#txt-percentage-2' });
  await app.press('Enter', { target: '#txt-percentage-2' });
  await app.press('Control+A', { target: '#txt-amount-2' });
  await app.press('5', { target: '#txt-amount-2' });
  await app.press('0', { target: '#txt-amount-2' });
  await app.press('Enter', { target: '#txt-amount-2' });
  await app.sleep(1.5);
  // Amount 50 gives 2.50%
  await app.assertVisible('xpath=//div[@row-index="2"]//div[@col-id="percentage" and contains(.,"2.5")]');
  await app.click('xpath=(//div[@row-index="2"]//div[@col-id="percentage"])[1]');
  await app.press('Control+A', { target: '#txt-percentage-2' });
  await app.press('1', { target: '#txt-percentage-2' });
  await app.press('0', { target: '#txt-percentage-2' });
  await app.press('1', { target: '#txt-percentage-2' });
  await app.press('Enter', { target: '#txt-percentage-2' });
  await app.sleep(1.5);
  // % above 100 not accepted
  await app.assertNotVisible('xpath=//div[@row-index="2"]//div[@col-id="percentage" and contains(.,"101")]');
  await app.screenshot('TC_GRBI_026');
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await app.cleanup(async () => {
    // Leave any unsaved bill
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
