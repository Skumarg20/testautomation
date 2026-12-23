// TC_SALE_017: Ledger master discount 1, 2, both appear on a new bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md LD-01..03
//   - Status: Ported, asserts grid discount
//   - Master (created once, 2026-11-20): ledger QA_Party_Disc with Others > Discounts > Item Discount = 7 (set via Modify Party + Update)
//   - Bill Settings > Basic Setting: Ask Party in Retail Billing = Don't Ask and Ask Bill Discount & Item Discount > Item Discount (Sale) unticked at the start; the steps switch them (Ask / ticked) and put them back
// Expected:
//   - A new sale bill for QA_Party_Disc shows the ledger Item Discount 7% as Disc 1.% on the line (Item Disc. 1 = 8.40 on 120, invoice 111.60)
// Destructive: yes
// spec-hash: bc89cbf157c8ecfa
import { test, expect } from '../../lib/fixtures';

test('Ledger master discount 1, 2, both appear on a new bill → in QA Chemist → save → pick QA_Party_Disc → pick QA_Item_GST12 → A new sale bill for QA_Party_Disc shows the ledger Item Discount 7% a…', { tag: ['@TC_SALE_017', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_017', verifiedOn: '2026-11-20', createsData: true });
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
  // Bill Settings (gear icon)
  await app.click('#aControlRoomSetting');
  await app.sleep(3);
  // Basic Setting tab
  await app.click('xpath=(//tabs//ul/li)[1]');
  await app.sleep(2);
  // Ask Bill Discount & Item Discount on Billing: Configure
  await app.click('xpath=//*[contains(normalize-space(),\'Ask Bill Discount & Item Discount on Billing\')]/ancestor::*[.//button[normalize-space()=\'Configure\']][1]//button[normalize-space()=\'Configure\']');
  await app.waitText('Item Discount2');
  await app.sleep(1);
  // Item Discount (Sale) is not ticked before the click
  await app.assertNotVisible('#itemDiscountSale:checked');
  // Tick Item Discount (Sale): the bill shows the Disc 1 column
  await app.click('#itemDiscountSale', { insideModal: true });
  await app.sleep(1);
  await app.assertVisible('#itemDiscountSale:checked');
  // Save
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(4);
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
  // Search QA_Party_Disc
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Party_Disc', { insideModal: true });
  await app.sleep(2);
  // Party QA_Party_Disc (ledger Discounts: Item Discount 7%)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Disc"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@placeholder="Search here.."]', note: 'Pick QA_Item_GST12' });
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(2);
  // Type QAB1 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAB1', { insideModal: true, note: 'Type QAB1 in the batch window search' });
  await app.sleep(2);
  // Click batch QAB1 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB1"]', { insideModal: true, note: 'Click batch QAB1 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Batch QAB1
  await app.press('Enter', { note: 'Batch QAB1' });
  await app.sleep(2);
  // Quantity 1
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  await app.sleep(2);
  // Leave the rate cell
  await app.press('Enter');
  await app.sleep(2);
  // Disc 1.% of the line = 7 from the ledger (QA_Party_Disc Item Discount)
  await app.assertValue('#txt-discount1-0', '7');
  // Item Disc. 1 = 7% of 120 = 8.40
  await app.assertText('8.40');
  // Invoice value 120 - 8.40 = 111.60
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"111.60")]');
  await app.screenshot('TC_SALE_017');
  await app.cleanup(async () => {
    // Escape (close a popup / clear the line)
    await app.press('Escape', { optional: true });
    await app.sleep(2);
    // Escape closes the bill
    await app.press('Escape', { optional: true });
    await app.sleep(2);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(4);
    // With Ask Party on, a new bill opens with the party list: Cash Account
    await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Cash Account"]', { optional: true, insideModal: true, note: 'With Ask Party on, a new bill opens with the party list: Cash Account' });
    await app.press('Enter', { optional: true });
    await app.sleep(3);
    // Close the item list
    await app.press('Escape', { optional: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H', { optional: true });
    await app.sleep(3);
    // Leave the empty bill: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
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
    // Bill Settings (gear icon)
    await app.click('#aControlRoomSetting');
    await app.sleep(3);
    // Basic Setting tab
    await app.click('xpath=(//tabs//ul/li)[1]');
    await app.sleep(2);
    // Ask Bill Discount & Item Discount on Billing: Configure
    await app.click('xpath=//*[contains(normalize-space(),\'Ask Bill Discount & Item Discount on Billing\')]/ancestor::*[.//button[normalize-space()=\'Configure\']][1]//button[normalize-space()=\'Configure\']');
    await app.waitText('Item Discount2');
    await app.sleep(1);
    // Item Discount (Sale) is ticked before the click
    await app.assertVisible('#itemDiscountSale:checked');
    // Untick Item Discount (Sale) again (as before)
    await app.click('#itemDiscountSale', { insideModal: true });
    await app.sleep(1);
    await app.assertNotVisible('#itemDiscountSale:checked');
    // Save
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
    await app.sleep(4);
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
