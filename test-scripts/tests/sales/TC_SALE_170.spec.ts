// TC_SALE_170: Save bill with zero rate
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-063 (Ajay row 63)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Add item → set rate 0 → save
//   - Needs: changes tenant settings, xdist group
//   - Setting: Indicate if Billing Rate is Zero = Indicate On Item (default; the other choices are Indicate On Item and Bill, and No)
// Expected:
//   - Warning should appear as per setting
// Destructive: yes
// spec-hash: a6b0b8171d5b91a2
import { test, expect } from '../../lib/fixtures';

test('Save bill with zero rate → in QA Computer Hardware → open Sale Bill → pick QA_Party_Debtor → pick QA_Item_GST5 → save → Warning should appear as per setting', { tag: ['@TC_SALE_170', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_170', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Computer Hardware', { preconds: ['Indicate if Billing Rate is Zero = Indicate On Item'] });
  // Precondition: Indicate if Billing Rate is Zero = Indicate On Item
  await app.ensureSetting('Indicate if Billing Rate is Zero = Indicate On Item', { optionalEnv: true });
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
  // Indication on the item (setting: Indicate On Item)
  await app.waitText('Are you sure you want to go with 0 rate?');
  // Go on with rate 0
  await app.clickText('Yes', { insideModal: true });
  // Cursor moves to the next line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Save
  await app.press('F10');
  // Saved with no second warning on save (Indicate On Item only)
  await app.waitText('Select Format');
  await app.assertNoText('go with 0 rate');
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty new bill
  await app.press('Escape');
  await app.sleep(2);
  // Shortcut Alt+M: Sale Bill List
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(2);
  // The bill is saved with value 0.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Party_Debtor"]]//div[@col-id="totaliteminvoice" and normalize-space(translate(.," "," "))="0.00"]');
  await app.screenshot('TC_SALE_170');
});
