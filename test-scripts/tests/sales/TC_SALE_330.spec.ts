// TC_SALE_330: Remove additional charge
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-130 (Ajay row 130)
//   - Group: Additional charges
//   - Manual steps: Add charge → remove charge
//   - Needs: any trade
//   - Data: QA_Party_Debtor, QA_Item_GST12; expense ledger Freight - Inward (predefined)
// Expected:
//   - Invoice total should recalculate
// spec-hash: 63d750939db8a72e
import { test, expect } from '../../lib/fixtures';

test('Remove additional charge → in QA Mobile Trade → go to /dashboard → open Sale Bill → Invoice total should recalculate', { tag: ['@TC_SALE_330', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_330', verifiedOn: '2026-11-19', createsData: false });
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
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  // Pick QA_Item_GST12 in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12 in the Select Item window' });
  await app.sleep(1.5);
  // Quantity 1 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Invoice Value 100.00 (1 x 100)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"100.00")]');
  // Empty row of Additional Details (below CGST/SGST Output)
  await app.click('xpath=(//div[@row-index="2"]//div[@col-id="ledgerLinkID"])[last()]');
  await app.sleep(1);
  // Typing opens the expense ledger list
  await app.press('F', { target: '#txt-ledgerLinkID-2', note: 'Typing opens the expense ledger list' });
  await app.waitText('Select Expense');
  await app.sleep(2);
  await app.fill('input#SearchBox', 'Freight', { insideModal: true });
  await app.sleep(2);
  // Freight - Inward
  await app.press('Enter', { target: 'input#SearchBox' });
  await app.sleep(2);
  // No %
  await app.press('Enter', { target: '#txt-percentage-2' });
  await app.press('Control+a', { target: '#txt-amount-2' });
  await app.press('5', { target: '#txt-amount-2' });
  await app.press('0', { target: '#txt-amount-2' });
  // Charge 50
  await app.press('Enter', { target: '#txt-amount-2' });
  await app.sleep(2);
  // Charge line Freight - Inward 50.00
  await app.assertVisible('xpath=//div[@row-index="2"][.//div[@col-id="ledgerLinkID" and contains(.,"Freight - Inward")]]//div[@col-id="amount" and contains(.,"50.00")]');
  // Invoice Value 150.00 = 100 + 50
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"150.00")]');
  await app.screenshot('TC_SALE_330_added');
  // Click the Freight - Inward row
  await app.click('xpath=(//div[@row-index="2"]//div[@col-id="ledgerLinkID"])[last()]');
  await app.sleep(1);
  // Ctrl+Delete removes the charge row
  await app.press('Control+Delete', { target: '#txt-ledgerLinkID-2' });
  // Confirmation: Are you sure you want to delete the selected Record from additional details?
  await app.waitText('delete the selected Record from additional details');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Freight - Inward row is gone
  await app.assertNotVisible('xpath=//div[@row-index]//div[@col-id="ledgerLinkID" and contains(.,"Freight - Inward")]');
  // Invoice Value back to 100.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"100.00")]');
  await app.screenshot('TC_SALE_330');
  // Esc Close button on the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(1);
  // Exit without saving? -> Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
