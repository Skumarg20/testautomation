// TC_GARM_042: Cancel / Esc on the purchase variant window adds no line
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:garment, purchase, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: variant window -> fill S/Black qty 2 -> Cancel (Esc)
//   - KB: onedrive Parrameter_Wise_Inventory_v1.0.docx#2 (popup has Cancel and OK)
// Expected:
//   - No QA_Shirt line in the bill; bill total unchanged
// Destructive: yes
// spec-hash: 4b4f8cbdd5a2d245
import { test, expect } from '../../lib/fixtures';

test('Cancel / Esc on the purchase variant window adds no line → in QA Garment → pick QA_Supplier_Reg → pick QA_Shirt → No QA_Shirt line in the bill; bill total unchanged', { tag: ['@TC_GARM_042', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_042', createsData: false });
  await app.useCompany('QA Garment');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier_Reg
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  // QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  // Supplier invoice no. (new each run)
  await app.fill('input[id^="txtentryNo"]', 'QA{now}');
  // Remember this run's invoice no.
  await app.readValue('input[id^="txtentryNo"]', 'inv');
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Open the item list on line 1 (it may already be open)
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1 (it may already be open)' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Shirt
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Variant window
  await app.waitText('Selected Product', { note: 'Variant window' });
  await app.assertText('Size');
  await app.assertText('Color');
  // Size S
  await app.select('xpath=(//ngb-modal-window//div[@row-index="0"]//select)[1]', 'S');
  // Color Black
  await app.select('xpath=(//ngb-modal-window//div[@row-index="0"]//select)[2]', 'Black');
  // Qty 2
  await app.fill('xpath=//ngb-modal-window//div[@row-index="0"]//input[contains(@id,"qty") or contains(@id,"quantity")]', '2', { insideModal: true });
  // P.Rate 200
  await app.fill('xpath=//ngb-modal-window//div[@row-index="0"]//input[contains(@id,"urchase") or contains(@id,"pRate")]', '200', { optional: true, insideModal: true });
  // MRP 350
  await app.fill('xpath=//ngb-modal-window//div[@row-index="0"]//input[contains(translate(@id,"MRP","mrp"),"mrp")]', '350', { optional: true, insideModal: true });
  // Cancel / Esc on the variant window
  await app.press('Escape', { note: 'Cancel / Esc on the variant window' });
  await app.sleep(2);
  // Variant window closed
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Selected Product")]', { note: 'Variant window closed' });
  // No QA_Shirt line added
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Shirt")]');
  // Bill total unchanged
  await app.assertNotVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"400")]');
  await app.screenshot('TC_GARM_042');
  await app.cleanup(async () => {
    // Esc: close any open window
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new blank form
    await app.press('Escape');
    await app.sleep(1.5);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
