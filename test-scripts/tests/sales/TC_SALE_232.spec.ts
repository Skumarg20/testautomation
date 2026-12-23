// TC_SALE_232: Check User not able to sell Prohbited and expiry item
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-029 (Sale checklist row 29)
//   - Group: Batch and expiry
//   - Needs: chemist account
//   - Master (created once, 2026-11-20): ledger QA_Party_Ban (Sundry Debtors) with Others > Spec. Rates: QA_Item_GST12 Ban Item = Yes (set via Modify Party + Update; on Create Party the ban was not saved)
//   - Batch QAEXP1 of QA_Item_GST12 is expired (Exp 10-2026)
//   - Bill Settings > Basic Setting: Ask Party in Retail Billing is Don't Ask; the steps switch it to Ask and put it back
// Expected:
//   - Expired batch QAEXP1 cannot be picked in the batch window (window stays open, not added to the line)
//   - Selecting QA_Item_GST12 for party QA_Party_Ban (Ban Item = Yes in its Spec. Rates) shows 'Item is Banned from Special Rate' and the item is not added
// Known issue: yes
// Destructive: yes
// spec-hash: c24dbe04b2156f8e
import { test, expect } from '../../lib/fixtures';

test('Check User not able to sell Prohbited and expiry item → in QA Chemist → pick QA_Item_GST12 → pick QA_Party_Ban → Expired batch QAEXP1 cannot be picked in the batch window (window sta…', { tag: ['@TC_SALE_232', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_232', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Chemist');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard loaded
  await app.waitText('Welcome To Marg Books');
  await app.sleep(3);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Sale bill opens
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell of line 1 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 1 opens Select Item' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Click QA_Item_GST12 in the list (a click selects it)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(2);
  // Expired batch QAEXP1 (Exp 10-2026, status EXP) is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAEXP1"]]', { note: 'Expired batch QAEXP1 (Exp 10-2026, status EXP) is listed' });
  // Type QAEXP1 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAEXP1', { insideModal: true, note: 'Type QAEXP1 in the batch window search' });
  await app.sleep(2);
  // Click batch QAEXP1 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAEXP1"]', { insideModal: true, note: 'Click batch QAEXP1 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Try to pick the expired batch
  await app.press('Enter', { note: 'Try to pick the expired batch' });
  await app.sleep(3);
  // Expired batch is refused: the batch window stays open
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id="multiunitdetails" and normalize-space()="Closing Qty."]', { note: 'Expired batch is refused: the batch window stays open' });
  // QAEXP1 is not put on the bill line
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAEXP1")]');
  await app.screenshot('TC_SALE_232_expired');
  // Escape clears the unfinished line
  await app.press('Escape');
  await app.sleep(2);
  // Escape again closes the bill
  await app.press('Escape');
  await app.sleep(2);
  // App asks: exit without saving?
  await app.waitText('without saving', { optional: true });
  // Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard loaded
  await app.waitText('Welcome To Marg Books');
  await app.sleep(3);
  // The bill is closed
  await app.assertNotVisible('xpath=//button[starts-with(@id,"btnEsc")]');
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Sale bill opens
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Bill Settings (gear icon)
  await app.click('#aControlRoomSetting');
  await app.sleep(3);
  // Basic Setting tab
  await app.click('xpath=(//tabs//ul/li)[1]');
  await app.sleep(2);
  // Ask Party in Retail Billing = Ask (to choose a party)
  await app.select('#txtaskpartyinretailbilling', 'Ask', { note: 'Ask Party in Retail Billing = Ask (to choose a party)' });
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#txtaskpartyinretailbilling >> visible=true', 'Ask');
  // Close the settings panel
  await app.press('Escape');
  await app.sleep(3);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(3);
  // Only if the app asks: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Back to the dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Bill Date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Search QA_Party_Ban
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Party_Ban', { insideModal: true });
  await app.sleep(2);
  // Party QA_Party_Ban (Spec. Rates: Ban Item = Yes for QA_Item_GST12)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Ban"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Item list opens
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick the banned item QA_Item_GST12
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@placeholder="Search here.."]', note: 'Pick the banned item QA_Item_GST12' });
  await app.sleep(3);
  await app.screenshot('TC_SALE_232_ban');
  // Expected (careportal 308562): alert 'Item is Banned from Special Rate' and the item is not added
  await app.waitText('Banned');
  // Escape clears the unfinished line
  await app.press('Escape');
  await app.sleep(2);
  // Escape again closes the bill
  await app.press('Escape');
  await app.sleep(2);
  // App asks: exit without saving?
  await app.waitText('without saving', { optional: true });
  // Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard loaded
  await app.waitText('Welcome To Marg Books');
  await app.sleep(3);
  // The bill is closed
  await app.assertNotVisible('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.cleanup(async () => {
    // Escape clears the unfinished line
    await app.press('Escape');
    await app.sleep(2);
    // Escape again closes the bill
    await app.press('Escape');
    await app.sleep(2);
    // App asks: exit without saving?
    await app.waitText('without saving', { optional: true });
    // Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard first
    await app.press('Alt+H');
    await app.sleep(3);
    // Only if an unsaved bill was open: Yes, leave it
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard loaded
    await app.waitText('Welcome To Marg Books');
    await app.sleep(3);
    // The bill is closed
    await app.assertNotVisible('xpath=//button[starts-with(@id,"btnEsc")]');
    // New sale bill
    await app.press('Alt+N');
    await app.waitText('Party Name');
    await app.sleep(4);
    // Bill Date
    await app.click('xpath=//input[contains(@class,"mydate")]');
    await app.press('Enter');
    await app.sleep(3);
    // Only if the party list opened: Cash Account
    await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Cash Account"]', { optional: true, insideModal: true });
    await app.press('Enter', { optional: true });
    await app.sleep(3);
    // Close the item list if it opened
    await app.press('Escape', { optional: true });
    await app.sleep(2);
    await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { optional: true });
    await app.sleep(1);
    // Bill Settings (gear icon)
    await app.click('#aControlRoomSetting');
    await app.sleep(3);
    // Basic Setting tab
    await app.click('xpath=(//tabs//ul/li)[1]');
    await app.sleep(2);
    // Put Ask Party in Retail Billing back to Don't Ask
    await app.select('#txtaskpartyinretailbilling', 'Don\'t Ask');
    // Let the panel refresh
    await app.sleep(4);
    await app.assertValue('#txtaskpartyinretailbilling >> visible=true', 'Don\'t Ask');
    // Close the settings panel
    await app.press('Escape');
    await app.sleep(3);
    // Esc Close the empty bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
    await app.sleep(3);
    // Only if the app asks: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Back to the dashboard
    await app.press('Alt+H');
    await app.sleep(3);
  });
});
