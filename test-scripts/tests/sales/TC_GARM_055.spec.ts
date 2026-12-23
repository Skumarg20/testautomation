// TC_GARM_055: Enter on a variant opens the qty window; F10 commits the line to the bill
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:garment, sales, keyboard, positive, passed
// Preconditions:
//   - Manual steps: variant list -> select S/Black -> Enter -> qty 2 -> F10
//   - KB: scenarios/sales-invoice.md LIVE (qty window: Design / Color / Size / Qty / MRP / Sale Rate / Disc % / Barcode / Amount; F10 commits); PWI_Phase1_v1.5.docx#3.1 (buttons Esc Close, F10 Save)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size; item MRP 400, Sale Rate 350) with variants from purchase QA-SH1 (QA_Supplier): 11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330
// Expected:
//   - Bill line QA_Shirt qty 2 at the variant Sale Rate; amount = 2 x rate; bill closed unsaved afterwards
// spec-hash: 42b3c837e58c0c29
import { test, expect } from '../../lib/fixtures';

test('Enter on a variant opens the qty window; F10 commits the line to the bill → in QA Garment → open Sale Bill → save → Bill line QA_Shirt qty 2 at the variant Sale Rate; amount = 2 x rate…', { tag: ['@TC_GARM_055', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_055', verifiedOn: '2026-11-19', createsData: true });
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
  // Variant Black
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Variant Black' });
  // Enter opens the qty window
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor in the Qty cell of the qty window
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  await app.press('2');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-0', '2');
  await app.press('Enter');
  await app.sleep(2);
  // Qty window: Black/S qty 2, amount 600.00
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="qty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]][.//div[@col-id="amount" and contains(.,"600.00")]]');
  // Close the variant list (back to the qty window)
  await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1.5);
  // F10 commits the qty window to the bill
  await app.press('F10');
  await app.sleep(2.5);
  // Line 1: QA_Shirt qty 2.00 rate 300.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"2.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"300.00")]]');
  // amount 600.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"600.00")]]');
  // Invoice Value 600.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"600.00")]');
  await app.screenshot('TC_GARM_055');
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
