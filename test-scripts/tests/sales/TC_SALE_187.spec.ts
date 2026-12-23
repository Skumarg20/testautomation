// TC_SALE_187: Verify Update Changed Rate (Price List / Ask/ w/o Price List)
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-075 (Sale checklist row 75)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Needs: any trade
//   - Setting: Update Changed Rate #2 (Sale Bill) = Ask (steps set it and put it back to No)
// Expected:
//   - Update Changed Rate = Ask: changing the rate on a sale bill line asks Update Change Rate with Dont Store / Special Rate / Price List
//   - Price List: changed rate is saved to the price list automatically; Ask w/o Price List: asks for special rate only (per careportal 296831, not exercised)
// Destructive: yes
// spec-hash: b9b7dcb19f24e3c6
import { test, expect } from '../../lib/fixtures';

test('Verify Update Changed Rate (Price List / Ask/ w/o Price List) → in QA Computer Hardware → set Update Changed Rate #2 = Ask → Update Changed Rate = Ask: changing the rate on a sale bill line asks…', { tag: ['@TC_SALE_187', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_187', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Computer Hardware', { preconds: ['Update Changed Rate #2 #1 = Ask'] });
  // Precondition: Update Changed Rate #2 #1 = Ask
  await app.ensureSetting('Update Changed Rate #2 #1 = Ask', { optionalEnv: true });
  // Precondition: Update Changed Rate (Sale Bill section) = Ask
  await app.setSetting('Update Changed Rate #2 = Ask');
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
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Change the rate 50 -> 57
  await app.press('5');
  await app.sleep(0.5);
  await app.press('7');
  await app.sleep(0.5);
  await app.assertValue('#txt-salePurchaseRate-0', '57');
  await app.press('Enter');
  // Changed rate: the app asks how to store it
  await app.waitText('Update Change Rate');
  // Don't Store
  await app.assertVisible('#dontStore');
  await app.assertText('Special Rate');
  await app.assertText('Price List');
  await app.screenshot('TC_SALE_187');
  // Don't Store = use 57 on this bill only
  await app.click('#dontStore', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(normalize-space(.),"57.000")]');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(normalize-space(.),"57.000")]');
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
  // Put the setting back
  await app.setSetting('Update Changed Rate #2 = No');
});
