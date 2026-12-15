// TC_GRBI_016: Purchase Qty and Free accept up to 99999.99; Qty default 0.00
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:grocery, boundary, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Purchase > Bill -> Create -> add item -> Qty 99999.99, Free 99999.99; then try 100000
//   - KB: Purchase_Bill_1.0.0.xls#1 (Quantity ND 8, Max 99999.99, default 0.00; Free ND 8, Max 99999.99, optional, autofilled applicable free qty)
//   - Open question: behaviour for values above the max is not described. Re-check 2026-11-17: no KB source found.
// Expected:
//   - 99999.99 accepted in Qty and Free; Free may be left empty; values above the max are not accepted
// Destructive: yes
// spec-hash: 1846b75c37ab1659
import { test, expect } from '../../lib/fixtures';

test('Purchase Qty and Free accept up to 99999.99; Qty default 0.00 → in QA GST Grocery → pick QA_Supplier_Reg → pick QA_Item_GST12 → 99 accepted in Qty and Free; Free may be left empty; values above the…', { tag: ['@TC_GRBI_016', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_016', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier_Reg
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-G16-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice Date: today
  await app.press('Enter');
  await app.sleep(2);
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2.5);
  // Line 1 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  // M.R.P as offered
  await app.press('Enter');
  await app.sleep(1.2);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  // Qty default 0.00
  await app.assertValue('#txt-quantity-0', '0.00');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '99999.99', { insideModal: true });
  // 99999.99 accepted in Qty
  await app.assertValue('#txt-quantity-0', '99999.99');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-free-0' });
  await app.fill('#txt-free-0', '99999.99', { insideModal: true });
  // 99999.99 accepted in Free
  await app.assertValue('#txt-free-0', '99999.99');
  // Free left empty
  await app.fill('#txt-free-0', '', { insideModal: true });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  // Empty Free accepted: cursor moved to Rate
  await app.assertVisible('#txt-salePurchaseRate-0');
  // Back to Qty
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '100000', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // 100000 not kept in Qty
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity"][contains(.,"1,00,000") or contains(.,"100000")]');
  await app.screenshot('TC_GRBI_016');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
