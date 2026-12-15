// TC_GARM_037: Purchase bill opens the 'Selected Product' variant window after item selection
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:garment, purchase, positive, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_Shirt in QA_Garment
//   - Manual steps: Purchase > Bill (+) -> party, date, invoice no. -> Enter in Product -> Select Items -> QA_Shirt -> Enter
//   - KB: careportal:307766#7; 14-cross-feature-interactions.md INT-12 (CR 4202 on: after item selection the editor loads the item's parameter configuration)
// Expected:
//   - 'Selected Product' window with Size and Color dropdowns, Style text box, Qty, Free, MRP, Sale Rate fields
// Destructive: yes
// spec-hash: 336914f1d52c79ec
import { test, expect } from '../../lib/fixtures';

test('Purchase bill opens the \'Selected Product\' variant window after item selection → in QA Garment → pick QA_Supplier → \'Selected Product\' window with Size and Color dropdowns, Style text b…', { tag: ['@TC_GARM_037', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_037', createsData: false });
  await app.useCompany('QA Garment');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-G037-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Enter on Invoice Date (today)
  await app.press('Enter');
  await app.sleep(2);
  // Product: open Select Items
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Product: open Select Items' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  // QA_Shirt found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  // Enter on QA_Shirt opens the variant window
  await app.press('Enter', { target: 'input#searchItems', note: 'Enter on QA_Shirt opens the variant window' });
  await app.sleep(3);
  // 'Selected Product' variant window opens
  await app.waitText('Selected Product', { note: '\'Selected Product\' variant window opens' });
  await app.assertText('Size');
  await app.assertText('Color');
  await app.assertText('Qty');
  await app.assertText('Free');
  await app.assertText('MRP');
  await app.assertText('Sale Rate');
  await app.screenshot('TC_GARM_037');
  await app.cleanup(async () => {
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
