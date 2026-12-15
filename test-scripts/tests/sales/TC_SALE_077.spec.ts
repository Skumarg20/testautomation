// TC_SALE_077: If sale rate is more than M.R.P make sure user should not able sell stock
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-026 (Sale checklist row 26)
//   - Group: Stock effect
//   - Needs: any trade
//   - Setting: Billing rate greater then M.R.P = No (default)
//   - Data: QA_Item_GST12 (MRP 120, sale rate 100) with stock
// Expected:
//   - Typing a sale rate above the item MRP is refused: the app shows "All Sale Rates Should Not Be More Than From M.R.P. And Should Not Be Less Than From Cost Per Unit" and the cursor stays in the Rate cell
// spec-hash: e6ebebe8bdefcf0a
import { test, expect } from '../../lib/fixtures';

test('If sale rate is more than M.R.P make sure user should not able sell stock → in QA Computer Hardware → open Sale Bill → Typing a sale rate above the item MRP is refused: the app shows "All…', { tag: ['@TC_SALE_077', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_077', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Computer Hardware', { preconds: ['Billing rate greater then M.R.P = No'] });
  // Precondition: Billing rate greater then M.R.P = No
  await app.ensureSetting('Billing rate greater then M.R.P = No', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Type QA_Item_GST12 (the item list opens and filters as you type)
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
  // Pick QA_Item_GST12
  await app.press('Enter', { note: 'Pick QA_Item_GST12' });
  // QA_Item_GST12 is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // Rate 130 (MRP of QA_Item_GST12 is 120)
  await app.press('1');
  await app.press('3');
  await app.press('0');
  await app.press('Enter');
  // App refuses a sale rate above MRP
  await app.waitText('All Sale Rates Should Not Be More Than From M.R.P');
  // Cursor stays in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-0');
  // Line amount is not 130
  await app.assertNoText('130.00');
  await app.screenshot('TC_SALE_077');
});
