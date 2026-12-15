// TC_SALE_240: Decimal allowed
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-047 (Ajay row 47)
//   - Group: General
//   - Manual steps: add item with decimal not allowed
//   - Needs: any trade
//   - Item QA_Item_GST5 has Unit in Decimal = No (default)
// Expected:
//   - For an item without Unit in Decimal the Qty cell does not accept a decimal point: the . key is ignored (typing 1.5 gives 15) and no warning is shown
// spec-hash: f728572c63e59a9c
import { test, expect } from '../../lib/fixtures';

test('Decimal allowed → in QA Computer Hardware → pick QA_Party_Debtor → pick QA_Item_GST5 → For an item without Unit in Decimal the Qty cell does not accept a de…', { tag: ['@TC_SALE_240', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_240', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Computer Hardware');
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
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
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Type QA_Item_GST5 (the item list opens and filters as you type)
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
  // Click QA_Item_GST5 in the item list
  await app.clickText('QA_Item_GST5', { insideModal: true });
  // Pick QA_Item_GST5
  await app.press('Enter', { note: 'Pick QA_Item_GST5' });
  // QA_Item_GST5 is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Type Qty 1.5
  await app.press('1');
  await app.sleep(0.5);
  await app.press('.');
  await app.sleep(0.5);
  await app.press('5');
  await app.sleep(0.5);
  // The '.' is not accepted (item not Unit in Decimal): the field shows 15
  await app.assertValue('#txt-quantity-0', '15');
  await app.press('Enter');
  await app.sleep(2);
  // No warning popup: cursor moves on to Rate
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(normalize-space(.),"15.000")]');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(normalize-space(.),"750.000")]');
  await app.screenshot('TC_SALE_240');
  await app.press('Enter');
  await app.sleep(1);
  // Leave the line
  await app.press('Enter');
  await app.sleep(2);
  // Close the bill without saving
  await app.press('Escape');
  await app.waitText('exit this voucher without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty new bill
  await app.press('Escape');
  await app.sleep(2);
});
