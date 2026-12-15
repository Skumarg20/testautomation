// FE_BT_001: Print Barcode Item Wise: select an item, Ok, then Print opens the Print Barcode format window   (P1, Functional)
// Expected: Grid lists QA_BT_Item1 with its barcode and Print Qty; Print opens the "Print Barcode" format window with a template pre-selected
//   (default template, else the first). No printer is confirmed.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 2; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; item QA_BT_Item1 with a barcode and stock 5 in the default store
// Test data (sheet): Item QA_BT_Item1, stock 5
// Sheet notes: Existing TC_INV_011 (Valid, fixed); Draft had no steps; fixed with concrete steps and the code-verified template pre-selection.
// Company QA GST Chemist; data: QA_BT_Item1 -> QA_Item_GST12 (existing stocked item; the sheet item does not exist)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: the default barcode template is read from the list API (PrintTemplateBarcodeList isdefault)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Print Barcode Item Wise opens the format window → Print Barcode → Print Criteria Item Wise → tick QA_Item_GST12 → Ok → row with Product, Packing, Barcode, Print Qty → P Print → Print Barcode window with the default template (else the first) selected → Esc Close',
  { tag: ['@FE_BT_001', '@p1', '@utilities', '@barcode', '@print-barcode-item-wise'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_001', createsData: false });
  await app.useCompany(bc.CHEMIST);
  const list = await bc.openTemplateList(app);
  const def = bc.defaults(list)[0];

  // 1-3. Print Barcode, Item Wise, tick the item, Ok
  await bc.openPrintBarcode(app);
  await bc.itemWise(app, [bc.ITEM1]);
  // 4. the grid row
  const row = bc.rowOf(await bc.gridRows(app), bc.ITEM1);
  expect(row, `${bc.ITEM1} is listed`).toBeTruthy();
  expect(bc.col(row, 'Barcode'), 'its barcode is shown').not.toBe('');
  expect(bc.printQty(row), 'Print Qty is shown').toBeGreaterThan(0);
  // 5-6. P Print: the 'Print Barcode' format window, a template pre-selected; Esc Close (nothing printed)
  await bc.pressPrint(app);
  expect(await bc.formatOpen(app), "'Print Barcode' format window opens").toBe(true);
  const f = await bc.formats(app);
  await app.screenshot('FE_BT_001');
  expect(f.selected, 'a template is pre-selected').not.toBe('');
  expect(f.selected, def ? `the default template ${def}` : 'no default: the first template').toBe(def ?? f.options[0]);
  await bc.closeWindows(app);
  await bc.home(app);
});
