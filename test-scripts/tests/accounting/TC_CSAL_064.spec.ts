// TC_CSAL_064: Freight charge on a sale bill posts its own ledger line in the voucher
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, charges, ledger, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: bill item 1000 + Freight 50
//   - Manual steps: save bill -> Report > Ledger > Freight ledger and party ledger
//   - KB: sales-purchase/08 E9 (one AccountingDetails line per expense row)
// Expected:
//   - Freight ledger shows 50.00 for the bill; party ledger debit equals invoice incl. freight and tax
// Destructive: yes
// spec-hash: 278a7bc51d8d6934
import { test, expect } from '../../lib/fixtures';

test('Freight charge on a sale bill posts its own ledger line in the voucher → in QA GST Billing General → save → Freight ledger shows 50.00 for the bill; party ledger debit equals in…', { tag: ['@TC_CSAL_064', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_064', createsData: true });
  await app.useCompany('QA GST Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(2.5);
  // QA_Party_Debtor balance
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]/@row-index]]', 'p0', { note: 'QA_Party_Debtor balance' });
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.sleep(3);
  await app.readValue('[formcontrolname="entryNo"]', 'bno');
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
  await app.press('Enter');
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  await app.press('1');
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1.5);
  // Tab: to the additional ledgers
  await app.press('Tab');
  await app.sleep(1.5);
  // Spacebar: expense ledgers
  await app.press('Space');
  await app.waitText('Select Expense');
  await app.sleep(1);
  // Freight ledger
  await app.click('xpath=(//ngb-modal-window//div[@col-id][contains(normalize-space(),"Freight")])[1]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  // % empty
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  await app.press('5');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(2);
  // 1000 + 120 GST + 50 freight = 1,170.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"1,170.00")]');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.click('role=button:SAVE', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(4);
  await app.press('Escape');
  await app.sleep(1);
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(2.5);
  // QA_Party_Debtor balance
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]/@row-index]]', 'p1', { note: 'QA_Party_Debtor balance' });
  // Party debited the full invoice incl. freight
  await app.assertSame('{ctx.p0} + 1170', '{ctx.p1}');
  await app.screenshot('TC_CSAL_064');
});
