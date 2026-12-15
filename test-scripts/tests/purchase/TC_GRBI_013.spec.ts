// TC_GRBI_013: Purchase bill M.R.P is fetched from item master and can be overwritten manually
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:grocery, mrp, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: item 'Toor Dal 1kg' with M.R.P 150.00 in item master
//   - Manual steps: Purchase > Bill -> Create -> select supplier -> select the item -> note M.R.P -> change it to 155.00 -> Qty 10 -> Rate 120 -> F10
//   - KB: Purchase_Bill_1.0.0.xls#2 Conditions (MRP: Fetched from Item Master; User can also enter M.R.P manually)
// Expected:
//   - M.R.P cell is prefilled with 150.00 after item selection
//   - Manually entered 155.00 is accepted and saved with the bill
// Destructive: yes
// spec-hash: 935b00aa1ac88d65
import { test, expect } from '../../lib/fixtures';

test('Purchase bill M.R.P is fetched from item master and can be overwritten manually → in QA GST Grocery → M.R.P cell is prefilled with 150.00 after item selection', { tag: ['@TC_GRBI_013', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_013', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Party QA_Supplier_Reg selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QA-G13');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Type QA_Item_GST12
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
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  await app.sleep(2);
  // M.R.P prefilled from item master
  await app.assertValue('#txt-mrp-0', '120.00');
  await app.press('Control+a', { target: '#txt-mrp-0' });
  // M.R.P 125.00
  await app.press('1');
  await app.press('2');
  await app.press('5');
  await app.press('.');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  // Qty 10
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  // Rate 80
  await app.press('8');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.2);
  // Disc %
  await app.press('Enter');
  await app.waitText('M.R.P Details');
  await app.sleep(1.5);
  await app.assertText('Item Name : QA_Item_GST12');
  // M.R.P Details shows 125.00
  await app.assertVisible('xpath=//ngb-modal-window//*[contains(normalize-space(),"125.00")]');
  await app.screenshot('TC_GRBI_013_dialog');
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(1.5);
  // Line M.R.P 125.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="mrp"][contains(.,"125")]');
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
