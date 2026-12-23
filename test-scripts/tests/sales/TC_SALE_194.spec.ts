// TC_SALE_194: Zero-rate warning setting
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-172 (Ajay row 172)
//   - Group: Settings toggles
//   - Manual steps: Configure zero-rate indication → sell at zero
//   - Needs: changes tenant settings, xdist group
//   - Setting: Indicate if Billing Rate is Zero #3 (Sale Bill) = Indicate On Item (default)
// Expected:
//   - With Indicate if Billing Rate is Zero = Indicate On Item, rate 0 on a line shows: Are you sure you want to go with 0 rate?
//   - No returns to the Rate cell; Yes continues with rate 0
// spec-hash: 58e2325073fabdee
import { test, expect } from '../../lib/fixtures';

test('Zero-rate warning setting → in QA Computer Hardware → set Indicate if Billing Rate is Zero #3 = Indica… → pick QA_Party_Debtor → With Indicate if Billing Rate is Zero = Indicate On Item, rate 0 on a…', { tag: ['@TC_SALE_194', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_194', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Computer Hardware', { preconds: ['Indicate if Billing Rate is Zero #3 #1 = Indicate On Item'] });
  // Precondition: Indicate if Billing Rate is Zero #3 #1 = Indicate On Item
  await app.ensureSetting('Indicate if Billing Rate is Zero #3 #1 = Indicate On Item', { optionalEnv: true });
  // Zero-rate indication configured (third copy = Sale Bill section)
  await app.ensureSetting('Indicate if Billing Rate is Zero #3 = Indicate On Item');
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
  // Rate 0
  await app.press('0');
  await app.press('Enter');
  // Warning appears for rate 0
  await app.waitText('Are you sure you want to go with 0 rate?');
  await app.screenshot('TC_SALE_194');
  // No = go back and correct the rate
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(2);
  // Cursor stays in the Rate cell to correct it
  await app.assertVisible('#txt-salePurchaseRate-0');
  // Leave the rate at 0 again
  await app.press('Enter');
  // Warning is asked again
  await app.waitText('Are you sure you want to go with 0 rate?');
  // Yes = go on with rate 0
  await app.click('#btnYes', { insideModal: true });
  // Cursor moves on to the next line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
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
