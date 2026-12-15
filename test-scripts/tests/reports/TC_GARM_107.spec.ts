// TC_GARM_107: Print Barcode Purchase Bill Wise lists every variant with the purchased qty
// Source YAML: test-cases/trades/trade_garment.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: SUPPORTING
// Tags: trade:garment, reports, barcode, print, regression
// Preconditions:
//   - Data: purchase bill with S/Black x3, M/Black x2, L/Red x5
//   - Manual steps: Print Barcode -> Print Criteria Purchase Bill Wise -> pick the bill
//   - KB: inventory-a-stock-reorder-barcode.md 4.9 (Purchase Bill Wise via billPurchases.Get); barcode pack history MB-036916 / MB-038619 (purchase-bill-wise print missed qty/packing)
// Expected:
//   - Three rows with Print Qty 3, 2 and 5
// Sources:
//   - inventory-a-stock-reorder-barcode.md 4.9 (Purchase Bill Wise via billPurchases.Get)
//   - e2e_scripts/pages/barcode/print_barcode_report.py
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Print Barcode Purchase Bill Wise lists every variant with the purchased qty → in QA Garment → Print Barcode, Print Criteria Purchase Bill Wise → pick the bill → three rows with Print Qty 3, 2 and 5', { tag: ['@TC_GARM_107', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'Needs a purchase bill with S/Black x3, M/Black x2, L/Red x5 (QA_Shirt has only Black/S and Red/M known), and the Purchase Bill Wise bill picker has not been recorded.');
  app.meta({ id: 'TC_GARM_107', createsData: false });
  await app.useCompany('QA Garment');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.hover('#lft-dropdown');
  await app.fill('input[placeholder="Type to search"]', 'Print Barcode', { insideModal: true });
  await app.click('xpath=//p[contains(normalize-space(),"Print Barcode")]', { insideModal: true });
  await app.waitText('Barcode Printing');
  await app.select('#Type', 'Purchase Bill Wise');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
