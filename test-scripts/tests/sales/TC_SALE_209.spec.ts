// TC_SALE_209: Verify the functioning of Ask Sale Type at the time of Billing under all conditions
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-063 (Sale checklist row 63)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
//   - Setting: Sale Bill Setting > Advance Setting > Ask Sale Type at the time of Billing? set to Yes in the steps and back to No (as found) at the end
//   - Data: QA_Party_Debtor
// Expected:
//   - Ask Sale Type = Yes: a Type field (default Item wise) is asked after the party; Space lists the sale types from Sale Master and the chosen type is set on the bill
//   - Ask Sale Type = No: no Type field; the cursor goes from party to Product
// Destructive: yes
// spec-hash: 28f18df5efa8f2d8
import { test, expect } from '../../lib/fixtures';

test('Verify the functioning of Ask Sale Type at the time of Billing under all condit… → in QA Mobile Trade → go to /dashboard → Ask Sale Type = Yes: a Type field (default Item wise) is asked after…', { tag: ['@TC_SALE_209', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_209', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade');
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup: Select Party, or 'Select Unsaved Bills' when an earlier bill was left unsaved
  await app.sleep(4, { note: 'New bill opens with a popup: Select Party, or \'Select Unsaved Bills\' when an earlier bill was left unsaved' });
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Enter in Party Name opens the Select Party window
  await app.press('Enter', { note: 'Enter in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  // Ask Sale Type at the time of Billing? = Yes
  await app.select('#txtisSaleTypeForBilling', 'Yes');
  await app.sleep(2);
  await app.assertValue('#txtisSaleTypeForBilling', 'Yes');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  // Close this bill; the option applies to the next new bill
  await app.closeForm();
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup: Select Party, or 'Select Unsaved Bills' when an earlier bill was left unsaved
  await app.sleep(4, { note: 'New bill opens with a popup: Select Party, or \'Select Unsaved Bills\' when an earlier bill was left unsaved' });
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Enter in Party Name opens the Select Party window
  await app.press('Enter', { note: 'Enter in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // A 'Type' field is shown under Date
  await app.assertVisible('[formcontrolname="billTypeName"]');
  // After the party the cursor goes to Type
  await app.assertVisible('[formcontrolname="billTypeName"]:focus');
  // Default sale type: Item wise
  await app.assertValue('[formcontrolname="billTypeName"]', 'Item wise');
  // Space opens the sale type list
  await app.press('Space');
  await app.waitText('Sale Master');
  await app.waitText('GST Sale Tax Free');
  // Search GST Sale Tax Free
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'GST Sale Tax Free', { insideModal: true });
  await app.sleep(2);
  // Enter takes the highlighted type
  await app.press('Enter');
  await app.sleep(2);
  // Type now shows the chosen sale type
  await app.assertValue('[formcontrolname="billTypeName"]', 'GST Sale Tax Free');
  // Then the cursor moves to the Product cell
  await app.assertVisible('#txt-itemLinkID-0:focus');
  await app.screenshot('TC_SALE_209');
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  // Turn the option off again (No as found)
  await app.select('#txtisSaleTypeForBilling', 'No');
  await app.sleep(2);
  await app.assertValue('#txtisSaleTypeForBilling', 'No');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  // Close without saving
  await app.closeForm();
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup: Select Party, or 'Select Unsaved Bills' when an earlier bill was left unsaved
  await app.sleep(4, { note: 'New bill opens with a popup: Select Party, or \'Select Unsaved Bills\' when an earlier bill was left unsaved' });
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Enter in Party Name opens the Select Party window
  await app.press('Enter', { note: 'Enter in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // With the option off there is no Type field
  await app.assertNotVisible('[formcontrolname="billTypeName"]');
  // After the party the cursor goes straight to the Product cell
  await app.assertVisible('#txt-itemLinkID-0:focus');
  // Close without saving
  await app.closeForm();
});
