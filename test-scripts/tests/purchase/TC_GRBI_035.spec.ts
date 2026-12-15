// TC_GRBI_035: Purchase batch window: M.R.P below Cost shows 'M.R.P should be greater than or equal to Cost.'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:grocery, trade:billing, mrp, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: CR 4163 = F
//   - Data: item whose cost is 85.00 (purchase rate 0 or below MRP)
//   - Manual steps: Purchase > Bill -> item -> batch window -> M.R.P 84.00
//   - KB: transactioninbatch.component.ts:993-1009
// Expected:
//   - Field error 'M.R.P should be greater than or equal to Cost.'
// Destructive: yes
// spec-hash: 54e75e8773030a41
import { test, expect } from '../../lib/fixtures';

test('Purchase batch window: M.R.P below Cost shows \'M.R.P should be greater than or… → in QA GST Grocery → Field error \'M.R.P should be greater than or equal to Cost.\'', { tag: ['@TC_GRBI_035', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_035', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['CR 4163 = F'] });
  // Precondition: CR 4163 = F
  await app.ensureSetting('CR 4163 = F', { optionalEnv: true });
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
  await app.fill('[formcontrolname="entryNo"]', 'QA-G35');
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
  // M.R.P as offered
  await app.press('Enter');
  await app.sleep(1.2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  // Rate 85
  await app.press('8');
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1.2);
  // Disc %
  await app.press('Enter');
  await app.waitText('M.R.P Details');
  await app.sleep(1.5);
  // Cost 85.00
  await app.assertVisible('xpath=//ngb-modal-window//*[contains(normalize-space(),"85.00")]');
  // M.R.P field of the dialog
  await app.click('xpath=(//ngb-modal-window//input[contains(@id,"mrp") or contains(@formcontrolname,"mrp") or contains(@id,"Mrp")])[1]');
  await app.press('Control+a');
  // M.R.P 84
  await app.press('8');
  await app.press('4');
  await app.press('Tab');
  await app.sleep(1.5);
  // '... Cost.' (or '... Pur. Rate.' first, per code order)
  await app.waitText('M.R.P should be greater than or equal to');
  await app.screenshot('TC_GRBI_035');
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
