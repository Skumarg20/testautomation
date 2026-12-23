// TC_SALE_141: Round-off setting ON/OFF
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-097 (Ajay row 97)
//   - Group: GST and tax
//   - Manual steps: Change round-off setting → create bill
//   - Needs: changes tenant settings, xdist group
//   - Setting: Round off Required in Sale? = Auto (default); the steps switch it to None and back to Auto
// Expected:
//   - Round off Required in Sale? = Auto: the saved Invoice Value is rounded (50.40 -> 50.00) with a Round Off line
//   - Round off = None: no rounding, Invoice Value stays 50.40
// Destructive: yes
// spec-hash: fe036e39b0e33521
import { test, expect } from '../../lib/fixtures';

test('Round-off setting ON/OFF → in QA Computer Hardware → set Round off Required in Sale? = Auto → save → Round off Required in Sale? = Auto: the saved Invoice Value is rounde…', { tag: ['@TC_SALE_141', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_141', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Computer Hardware', { preconds: ['Round off Required in Sale? = Auto'] });
  // Precondition: Round off Required in Sale? = Auto
  await app.ensureSetting('Round off Required in Sale? = Auto', { optionalEnv: true });
  // Round off = Auto (default)
  await app.ensureSetting('Round off Required in Sale? = Auto');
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
  // Rate 50.4
  await app.press('5');
  await app.press('0');
  await app.press('.');
  await app.press('4');
  await app.press('Enter');
  // Cursor in the Disc 1 % cell
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Before save: 1 x 50.40 = 50.40
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"50.40")]');
  // Save
  await app.press('F10');
  // Print window = saved
  await app.waitText('Select Format');
  // Round off Auto: saved Invoice Value 50.00
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"50.00")]');
  // Round Off row (-0.40) added
  await app.assertVisible('xpath=//td[normalize-space()="Round Off"] | //*[normalize-space(text())="Round Off"]');
  await app.screenshot('TC_SALE_141');
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty new bill
  await app.press('Escape');
  await app.sleep(2);
  // Turn round off off
  await app.setSetting('Round off Required in Sale? = None');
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
  // Rate 50.4
  await app.press('5');
  await app.press('0');
  await app.press('.');
  await app.press('4');
  await app.press('Enter');
  // Cursor in the Disc 1 % cell
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Before save: 1 x 50.40 = 50.40
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"50.40")]');
  // Save
  await app.press('F10');
  // Print window = saved
  await app.waitText('Select Format');
  // Round off None: saved Invoice Value stays 50.40
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"50.40")]');
  await app.screenshot('TC_SALE_141_none');
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty new bill
  await app.press('Escape');
  await app.sleep(2);
  // Put the setting back
  await app.setSetting('Round off Required in Sale? = Auto');
});
