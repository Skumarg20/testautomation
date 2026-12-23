// TC_CSAL_132: Add (+) on Sale Bill opens an empty bill even when a draft exists
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, draft, passed
// Preconditions:
//   - Data: one sale draft
//   - Manual steps: Sale > Bill (+)
//   - KB: jira:MBC-12728 ('Clicking Add icon opens a new bill, ignores any existing draft')
// Expected:
//   - Empty new bill opens; draft remains in Sale > Draft
// spec-hash: e7345b6deacea1a9
import { test, expect } from '../../lib/fixtures';

test('Add (+) on Sale Bill opens an empty bill even when a draft exists → in QA Mobile Trade → go to /dashboard → open Sale Bill → go to /sale/draft → Empty new bill opens; draft remains in Sale > Draft', { tag: ['@TC_CSAL_132', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_132', verifiedOn: '2026-11-19', createsData: true });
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
  // Rate 115
  await app.press('Control+a');
  await app.press('1');
  await app.press('1');
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Cursor moved to the next line
  await app.assertVisible('#txt-itemLinkID-1');
  // Invoice Value 115.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"115.00")]');
  // Save As Draft
  await app.click('xpath=//button[starts-with(@id,"btnDraft")]');
  // Draft kept; a fresh bill opens
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(1);
  // Close the fresh bill
  await app.closeForm();
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale > Draft
  await app.goto('/sale/draft');
  await app.waitText('Drafts');
  await app.sleep(3);
  // Draft QA_Party_Debtor 115.00 is in Sale > Draft
  await app.assertVisible('xpath=//div[@role="row" and contains(.,"QA_Party_Debtor") and contains(.,"115.00")]');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Sale > Bill (+)
  await app.openScreen('sale_bill');
  await app.sleep(4);
  // Close the Select Party popup
  await app.press('Escape', { note: 'Close the Select Party popup' });
  await app.sleep(1);
  // New bill: no party
  await app.assertValue('[formcontrolname="ledgerName"]', '');
  // New bill: empty grid (draft not loaded)
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1][normalize-space(.)=""]');
  // Invoice Value is not the draft's 115.00
  await app.assertNotVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"115.00")]');
  await app.screenshot('TC_CSAL_132');
  await app.closeForm();
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale > Draft
  await app.goto('/sale/draft');
  await app.waitText('Drafts');
  await app.sleep(3);
  // Draft still in Sale > Draft
  await app.assertVisible('xpath=//div[@role="row" and contains(.,"QA_Party_Debtor") and contains(.,"115.00")]');
  await app.cleanup(async () => {
    // Clean-up: focus the 115.00 draft row
    await app.click('xpath=//div[@role="row" and contains(.,"QA_Party_Debtor") and contains(.,"115.00")]', { optional: true });
    // Clean-up: delete this test draft
    await app.click('xpath=(//div[@role="row" and contains(.,"QA_Party_Debtor") and contains(.,"115.00")])[1]//button[contains(@class,"del")]', { optional: true });
    // Yes, delete
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
