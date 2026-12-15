// TC_GRBI_130: Purchase Bill: unknown barcode shows '<Barcode> not Found.' and returns focus to the item cell
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:grocery, trade:billing, barcode, negative, purchase, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Purchase > Bill > Create -> supplier -> scan an unknown barcode
//   - KB: 09 doc K13 (purchase: barcodeCaption + ' ' + AlertMsg.InvalidBarcode = 'not Found.', transactionin.component.ts:7512-7515, global.ts:19410)
// Expected:
//   - Alert '<barcode caption> not Found.'
//   - Focus goes back to the item cell
// Destructive: yes
// spec-hash: 63337f34f37d8dbe
import { test, expect } from '../../lib/fixtures';

test('Purchase Bill: unknown barcode shows \'<Barcode> not Found.\' and returns focus t… → in QA GST Grocery → Alert \'<barcode caption> not Found.\'', { tag: ['@TC_GRBI_130', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_130', createsData: false });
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
  await app.fill('[formcontrolname="entryNo"]', 'QAG130-1');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Unknown barcode
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(2);
  // '<Barcode> not Found.' alert
  await app.waitText('not Found');
  await app.screenshot('TC_GRBI_130');
  // Close the alert
  await app.press('Enter');
  await app.sleep(1.5);
  // No row added
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"QA_")]');
  // Back on the item cell
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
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
