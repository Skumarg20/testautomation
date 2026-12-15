// TC_MCAU_048: Purchase Bill: Qty 5 of a serial item opens the serial window with 5 rows
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:mobile, trade:computer, purchase, positive, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: serial item 'Samsung A15 8/128' (TC_MCAU_041)
//   - Manual steps: Purchase > Bill (+) -> party, date, invoice no -> Product: Enter -> select item -> Qty 5 -> Enter
//   - KB: careportal:307993 (a 'Selected Product Parameters' window appears); onedrive Parrameter_Wise_Inventory_v1.3.docx#2.2 (5 rows are structured because qty is 5)
// Expected:
//   - The serial window opens for the item with 5 entry rows and columns for Serial Number, the group titles (IMEI Number, Model Name), MRP, P.Rate, Sale Rate
// Destructive: yes
// spec-hash: 93b707af59b42e1a
import { test, expect } from '../../lib/fixtures';

test('Purchase Bill: Qty 5 of a serial item opens the serial window with 5 rows → in QA Computer Hardware → pick QA_Item_Serial → The serial window opens for the item with 5 entry rows and columns fo…', { tag: ['@TC_MCAU_048', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_048', createsData: false });
  await app.useCompany('QA Computer Hardware');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QAS48-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Store: Main Store
  await app.press('Enter', { target: 'input[id^="txtStore"]', optional: true });
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_Serial', { insideModal: true });
  await app.waitText('QA_Item_Serial');
  await app.sleep(2);
  // Pick QA_Item_Serial (serial item)
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_Serial (serial item)' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 5
  await app.fill('#txt-quantity-0', '5', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Serial entry window opens
  await app.waitText('Generate Auto Items Serial Numbers');
  await app.sleep(1.5);
  // Row 5 present
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="4"]');
  // No 6th row
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@row-index="5"]');
  await app.assertText('Generate Auto');
  await app.assertText('MRP');
  await app.assertText('P.Rate');
  await app.assertText('Sale Rate');
  await app.screenshot('TC_MCAU_048');
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
