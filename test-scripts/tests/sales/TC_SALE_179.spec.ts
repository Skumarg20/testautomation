// TC_SALE_179: Escape/cancel bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-146 (Ajay row 146)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Enter bill data → press cancel/escape
//   - Needs: any trade
// Expected:
//   - Escape on a bill with data asks: Are you sure you want to exit this voucher without saving?
//   - No keeps the entered data
//   - Yes discards the unsaved data (nothing is saved)
// spec-hash: 5eb7901387c4b8b9
import { test, expect } from '../../lib/fixtures';

test('Escape/cancel bill → in QA Computer Hardware → pick QA_Party_Debtor → pick QA_Item_GST5 → Escape on a bill with data asks: Are you sure you want to exit this v…', { tag: ['@TC_SALE_179', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_179', verifiedOn: '2026-11-18', createsData: false });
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
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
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
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  // Cursor in the Disc 1 % cell
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Bill has data: 2 x 50 = 100.00
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"100.00")]');
  // Escape on the filled bill
  await app.press('Escape');
  // Confirmation is asked
  await app.waitText('exit this voucher without saving');
  await app.screenshot('TC_SALE_179');
  // No = stay on the bill
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(normalize-space(.),"QA_Item_GST5")]');
  // Data is kept after No
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"100.00")]');
  // Escape again
  await app.press('Escape');
  await app.waitText('exit this voucher without saving');
  // Yes = discard
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(3);
  // Data is discarded: a fresh empty bill opens with its party list
  await app.waitText('Select Party', { note: 'Data is discarded: a fresh empty bill opens with its party list' });
  // Party is empty
  await app.assertValue('[formcontrolname="ledgerName"]', '');
  // Item line is gone
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty new bill
  await app.press('Escape');
  await app.sleep(2);
});
