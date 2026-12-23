// TC_GRBI_057: Sale rate above M.R.P is blocked in the sale grid when CR 4124 = 2
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, mrp, negative, passed
// Preconditions:
//   - Settings: Control Room > Billing rate greater then M.R.P on sale (CR 4124) = 2 (default)
//   - Data: item M.R.P 50.00
//   - Manual steps: Sale > Bill -> item -> Qty 1 -> Rate 55 -> Enter
//   - KB: business-config-integration.md CFG-19 ('2' blocks, '3' warns; template.sale.decimalformat.ts:222,319); registry 4124; careportal:301339; live crawl Billing_General_Testing select#ddl4124 = No
//   - Answered from KB: when the user sells at a rate greater than M.R.P the software does not allow it until Control Room 'Billing Rate Greater then MRP' is set to Yes (careportal:301339); the live Billing company shows the default (2) as 'No' (crawl select#ddl4124). Message text is not given in the KB.
//   - Setting: Billing rate greater then M.R.P on sale (CR 4124) as found in QA Billing General (default, not allowed); not changed by the steps
//   - Data used: QA_Item_GST12 (M.R.P 120), rate 150
// Expected:
//   - Rate 150 above M.R.P 120 is refused with 'All Sale Rates Should Not Be More Than From M.R.P. And Should Not Be Less Than From Cost Per Unit'; the cursor stays on Rate and the line keeps 100.00
// spec-hash: d50cab3195fe8cbb
import { test, expect } from '../../lib/fixtures';

test('Sale rate above M.R.P is blocked in the sale grid when CR 4124 = 2 → in QA Billing General → pick QA_Item_GST12 → Rate 150 above M.R.P 120 is refused with \'All Sale Rates Should Not B…', { tag: ['@TC_GRBI_057', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_057', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Billing rate greater then M.R.P on sale = 2'] });
  // Precondition: Billing rate greater then M.R.P on sale = 2
  await app.ensureSetting('Billing rate greater then M.R.P on sale = 2', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.sleep(2);
  // Product cell (closes an auto-opened list)
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('5', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-salePurchaseRate-0', '150');
  // Rate 150 > M.R.P 120
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  // Rate above M.R.P refused with this message
  await app.waitText('All Sale Rates Should Not Be More Than From M.R.P.');
  await app.screenshot('TC_GRBI_057');
  // Cursor stays on Rate
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Did not move on to Disc
  await app.assertNotVisible('#txt-discount1-0');
  // Invoice Value stays 100.00 (rate 150 not taken)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"100.00")]');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
