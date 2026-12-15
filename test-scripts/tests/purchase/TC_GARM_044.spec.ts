// TC_GARM_044: Purchase of a parameter item auto-generates one barcode per new variant (Parameter wise)
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:garment, purchase, barcode, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Barcode Required = Parameter wise, Numbering Style = Automatic, Pattern Start From e.g. 11110000
//   - Manual steps: purchase QA_Shirt S/Black x2 and M/Red x1 -> Save -> Print Barcode (Purchase Bill Wise) for this bill
//   - KB: jira:MBC-17132 (auto barcode generation in parameter wise setup - Pass); PWI_Purchase_Import.docx#2.3 (Barcode Required Parameter wise, Automatic, Pattern Start From); 09 K5 (barcode stored on Itemparameteropeningstock)
// Expected:
//   - Each variant has its own barcode; numbers continue from the pattern; scanning each barcode in a sale loads that variant
// Destructive: yes
// spec-hash: 44e63b3cfcdbb486
import { test, expect } from '../../lib/fixtures';

test('Purchase of a parameter item auto-generates one barcode per new variant (Parame… → in QA Garment → pick QA_Supplier_Reg → save → Each variant has its own barcode; numbers continue from the pattern…', { tag: ['@TC_GARM_044', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_044', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Barcode Required = Parameter wise'] });
  // Precondition: Barcode Required = Parameter wise
  await app.ensureSetting('Barcode Required = Parameter wise', { optionalEnv: true });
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
  // Size M
  await app.select('xpath=(//ngb-modal-window//div[@row-index="1"]//select)[1]', 'M');
  // Color Red
  await app.select('xpath=(//ngb-modal-window//div[@row-index="1"]//select)[2]', 'Red');
  // Qty 1
  await app.fill('xpath=//ngb-modal-window//div[@row-index="1"]//input[contains(@id,"qty") or contains(@id,"quantity")]', '1', { insideModal: true });
  // P.Rate 200
  await app.fill('xpath=//ngb-modal-window//div[@row-index="1"]//input[contains(@id,"urchase") or contains(@id,"pRate")]', '200', { optional: true, insideModal: true });
  // MRP 350
  await app.fill('xpath=//ngb-modal-window//div[@row-index="1"]//input[contains(translate(@id,"MRP","mrp"),"mrp")]', '350', { optional: true, insideModal: true });
  // OK on the variant window
  await app.click('xpath=(//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: 'OK on the variant window' });
  await app.sleep(2);
  // Invoice Value 600.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"600.00")]');
  // Save
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  // Save
  await app.press('Enter');
  // Bill Adjustment popup (not always)
  await app.waitText('Bill Adjustment', { optional: true, timeoutMs: 8000 });
  // Save the bill adjustment (only when it came)
  await app.press('F10', { ifText: 'Bill Adjustment' });
  // Proceed (when asked)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Bill Details window (when shown): Save
  await app.click('xpath=//ngb-modal-window[contains(.,"Transport Detail")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  // Save again (not needed once a new bill opened)
  await app.press('F10', { unlessText: 'Select Party' });
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1.5);
  await app.closeForm({ optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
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
  // Top search: Print Barcode
  await app.fill('#controlRoomSearchField', 'print bar');
  await app.sleep(2);
  await app.clickText('Print Barcode');
  await app.sleep(3);
  // Print Criteria = Purchase Bill Wise
  await app.clickText('Purchase Bill Wise', { optional: true });
  await app.sleep(2);
  // S/Black variant has a barcode row
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"Black")]', { note: 'S/Black variant has a barcode row' });
  // M/Red variant has a barcode row
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"Red")]', { note: 'M/Red variant has a barcode row' });
  // Clear (do not print)
  await app.press('F9');
  await app.screenshot('TC_GARM_044');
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
