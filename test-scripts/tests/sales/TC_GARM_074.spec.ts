// TC_GARM_074: Sell more than a variant's stock when negative stock is not allowed
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:garment, sales, stock, negative, unverified, passed
// Preconditions:
//   - Settings: Allow Negative Stock Billing = No (Garment default, CR 151 = 2)
//   - Data: S/Black stock 2
//   - Manual steps: qty window S/Black qty 3 -> F10
//   - Open question: message text in the variant window is not in KB (scan path says 'Available stock is ...'). Re-check 2026-11-17: no message text found; only Done bugs where qty above batch stock was wrongly accepted with negative = No (jira:MBC-2841 sale modification), confirming the refusal is intended
//   - KB: registry:setting:151 (bt 8 = 2 No); 09 K14 (stock checks are client side)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
// Expected:
//   - Qty above the variant stock is refused with the warning 'Available Stock Is <balance>'; the qty window keeps the available quantity instead of the requested one
// spec-hash: 6c8715f27247fd8a
import { test, expect } from '../../lib/fixtures';

test('Sell more than a variant\'s stock when negative stock is not allowed → in QA Garment → open Sale Bill → pick QA_Shirt → Qty above the variant stock is refused with the warning \'Available St…', { tag: ['@TC_GARM_074', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_074', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Allow Negative Stock Billing = No', 'CR 151 = 2)'] });
  // Precondition: Allow Negative Stock Billing = No
  await app.ensureSetting('Allow Negative Stock Billing = No', { optionalEnv: true, note: 'Precondition: Allow Negative Stock Billing = No' });
  // Precondition: CR 151 = 2)
  await app.ensureSetting('CR 151 = 2)', { optionalEnv: true });
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Bill setting: negative stock not allowed (Garment default)
  await app.assertValue('#negativeAllowed', 'No', { note: 'Bill setting: negative stock not allowed (Garment default)' });
  // Enter on the empty Barcode cell
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  // QA_Shirt found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  // Enter on QA_Shirt opens its variant list
  await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  // Black/S 11110001 balance
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110001")]]//div[@col-id="balanceQty"]', 'blk0', { note: 'Black/S 11110001 balance' });
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110001")]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  // Qty = balance + 1
  await app.fill('#txt-qty-0', '{ctx.blk0+1}', { insideModal: true, note: 'Qty = balance + 1' });
  await app.press('Enter');
  // Stock warning
  await app.waitText('Available Stock Is', { note: 'Stock warning' });
  await app.screenshot('TC_GARM_074');
  // Close the re-opened variant list
  await app.press('Escape', { note: 'Close the re-opened variant list' });
  await app.sleep(1.5);
  // Qty window keeps only the available quantity
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[@role="row"][.//div[@col-id="qty"]][.//div[@col-id="BarCode" and contains(.,"11110001")]][.//div[@col-id="qty" and contains(.,"{ctx.blk0}")]]');
  // balance + 1 not accepted
  await app.assertNotVisible('xpath=(//ngb-modal-window)[1]//div[@role="row"][.//div[@col-id="qty"]][.//div[@col-id="BarCode" and contains(.,"11110001")]][.//div[@col-id="qty" and contains(.,"{ctx.blk0+1}")]]', { note: 'balance + 1 not accepted' });
  await app.cleanup(async () => {
    // Close any open popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the bill without saving
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
