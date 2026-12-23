// TC_GARM_106: Print Barcode Item Wise for a parameter item lists each variant with Print Qty = stock
// Source YAML: test-cases/trades/trade_garment.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: SUPPORTING
// Tags: trade:garment, reports, barcode, print
// Preconditions:
//   - Data: QA_Shirt S/Black 2, M/Red 3
//   - Manual steps: search 'print bar' -> Print Barcode (/report/printbarcode) -> Print Criteria Item Wise -> Select Item -> tick QA_Shirt -> Ok
//   - KB: spec barcode-generation-scanning.md (live: criteria list, Select Item window, grid Product / Packing / Barcode / Print Qty; stocked item lists Print Qty = stock); careportal_enriched_v5.csv#9639900d (Print Barcode Item Wise steps, via BC-11)
// Expected:
//   - Two rows with their own barcodes, Design / Color / Size and Print Qty 2 and 3
// Sources:
//   - test-scripts/tests/sales/TC_GARM_071.spec.ts (QA Garment, QA_Shirt variant list: BarCode 11110005 Black/S, 11110006 Red/M, balanceQty, passed)
//   - e2e_scripts/pages/barcode/print_barcode_report.py (menu search 'print barcode', title 'Barcode Printing', #Type = Item Wise, 'Select Item' dialog, Product col-id, Ok)
//   - spec barcode-generation-scanning.md (stocked item lists Print Qty = stock)
// Notes:
//   - Variant stock moves with other tests, so it is read from the sale bill variant list first; the report row is checked by its text
//   - (the Print Qty col-id is not known). The unsaved bill is closed without saving.
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Print Barcode Item Wise lists each variant with Print Qty = stock → in QA Garment → read QA_Shirt Black/S and Red/M stock in the sale bill variant list, close the bill → Print Barcode, Print Criteria Item Wise, tick QA_Shirt, Ok → rows 11110005 and 11110006 with Print Qty = their stock', { tag: ['@TC_GARM_106', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_106', createsData: false });
  await app.useCompany('QA Garment');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  await app.press('Enter');
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  const b0 = await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110005")]]//div[@col-id="balanceQty"]', 'b0');
  const r0 = await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110006")]]//div[@col-id="balanceQty"]', 'r0');
  // Leave the bill without saving
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Menu search: Print Barcode
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Print Barcode', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//p[contains(normalize-space(),"Print Barcode")]', { insideModal: true });
  await app.waitText('Barcode Printing');
  await app.sleep(2);
  // Print Criteria = Item Wise opens Select Item
  await app.select('#Type', 'Item Wise');
  await app.waitText('Select Item');
  await app.sleep(3);
  // Tick QA_Shirt, Ok
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Shirt"]]//*[contains(@class,"ag-selection-checkbox") or @type="checkbox"]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(3);
  for (const [code, qty] of [['11110005', b0], ['11110006', r0]] as const) {
    const row = await app.readValue(`xpath=(//div[@role="row"][.//div[@role="gridcell"][contains(.,"${code}")]])[1]`, `row_${code}`);
    const n = String(parseFloat(String(qty).replace(/,/g, '')));
    expect(row, `Variant ${code}: Print Qty = stock ${n}`).toMatch(new RegExp(`(^|\\s)${n.replace('.', '\\.')}(\\.0+)?(\\s|$)`));
  }
  await app.screenshot('TC_GARM_106');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
