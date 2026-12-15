// TC_GARM_063: Qty 0 or negative in the sale qty window adds no row
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, boundary, passed
// Preconditions:
//   - Manual steps: qty window -> 0 -> F10; then -2 -> F10
//   - KB: scenarios/sales-invoice.md SI-09/SI-10 (LIVE: no row appeared; message not captured, D7 open)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size; item MRP 400, Sale Rate 350) with variants from purchase QA-SH1 (QA_Supplier): 11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330
// Expected:
//   - No quantity/amount is added in both cases (no message; only the empty QA_Shirt placeholder line from picking the item stays, qty 0.00)
// spec-hash: 7cd4b5ff23add686
import { test, expect } from '../../lib/fixtures';

test('Qty 0 or negative in the sale qty window adds no row → in QA Garment → open Sale Bill → pick QA_Shirt → save → No quantity/amount is added in both cases (no message; only the empty…', { tag: ['@TC_GARM_063', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_063', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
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
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]]//div[@col-id="BarCode"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.5);
  // F10 with qty 0
  await app.press('F10');
  await app.sleep(2.5);
  // No quantity/amount added to the line
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="quantity" and contains(.,"0.00")]][.//div[@col-id="DisplayAmount" and not(contains(.,"."))]]');
  // Invoice Value 0.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"0.00")]');
  await app.assertText('Total : 0 Product');
  // Back on the QA_Shirt line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Reopen the variant list
  await app.press('Enter', { note: 'Reopen the variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]]//div[@col-id="BarCode"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  await app.press('-');
  await app.press('2');
  await app.assertValue('#txt-qty-0', '-2');
  await app.press('Enter');
  await app.sleep(2);
  // Close the variant list (back to the qty window)
  await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1.5);
  // F10 commits the qty window to the bill
  await app.press('F10');
  await app.sleep(2.5);
  // No quantity/amount added to the line
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="quantity" and contains(.,"0.00")]][.//div[@col-id="DisplayAmount" and not(contains(.,"."))]]');
  // Invoice Value 0.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"0.00")]');
  await app.screenshot('TC_GARM_063');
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
