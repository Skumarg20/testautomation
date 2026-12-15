// FE_BT_027: Label grid geometry: printed sheet holds rows x columns; a too-small paper size does not clip labels   (P2, Edge)
// Expected: Designer/list preview shows all 6 cells in 3 x 2; the sheet grows to hold the grid instead of clipping. Print preview: observe that the
//   PDF follows the same layout.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 28; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist
// Test data (sheet): Paper Custom 40 x 20 MM with 3 columns x 2 rows of 25 x 15 MM labels
// Sheet notes: Rule is in the client preview; whether the server PDF (TemplateBal.PrintBarCode margerpbll/Template.cs:6790-6834) applies it is not
//   verified.
// Company QA GST Chemist; data: template QA_BT_Grid_<ddHHmmss> (deleted afterwards); QA_Item_GST12 Print Qty 6
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: preview cells: #tblMain td / .mrg-bc-cell; "not clipped" = every cell inside the sheet box
// TODO live: the PDF layout is an observation only (sheet note)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Label grid geometry: the sheet holds rows x columns → Create (F2) → paper Custom 40 x 20 MM, 3 columns x 2 rows of 25 x 15 MM → tick Item Name, Barcode Image → Save QA_BT_Grid → View: 6 cells in 3 x 2, not clipped → Print Barcode QA_Item_GST12 Print Qty 6 → Preview (layout recorded)',
  { tag: ['@FE_BT_027', '@p2', '@utilities', '@barcode', '@design-label-setup'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_027', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Grid');
  try {
    await bc.openTemplateList(app);
    await bc.newDesign(app);
    await bc.labelSetup(app, { paper: 'Custom', unit: 'MM', paperW: 40, paperH: 20, columns: 3, rows: 2, width: 25, height: 15 });
    await bc.tickField(app, 'Item Name');
    await bc.tickField(app, 'Barcode Image');
    await bc.setName(app, name);
    await bc.saveDesign(app);
    await bc.openTemplateList(app);
    await bc.cardAction(app, name, 'View');
    await app.sleep(3);
    await app.screenshot('FE_BT_027_view');
    const geo = await app.page.evaluate(() => {
      const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length).pop();
      const sheet = m?.querySelector('#dvBarCode, .mrg-bc-root, #tblMain') as HTMLElement | null;
      const cells = [...(m?.querySelectorAll('#tblMain td, .mrg-bc-cell') ?? [])] as HTMLElement[];
      const s = sheet?.getBoundingClientRect();
      const inside = cells.every((c) => { const r = c.getBoundingClientRect(); return !!s && r.right <= s.right + 1 && r.bottom <= s.bottom + 1; });
      const tops = new Set(cells.map((c) => Math.round(c.getBoundingClientRect().top)));
      return { cells: cells.length, rows: tops.size, inside };
    });
    await app.note(`View geometry: ${JSON.stringify(geo)}`);
    expect(geo.cells, '6 cells').toBe(6);
    expect(geo.rows, '2 rows of 3').toBe(2);
    expect(geo.inside, 'the sheet grows to hold the grid (no clipping)').toBe(true);
    await bc.closeWindows(app);
    await bc.openPrintBarcode(app);
    await bc.itemWise(app, [bc.ITEM1]);
    await bc.setPrintQty(app, bc.rowOf(await bc.gridRows(app), bc.ITEM1)?._row ?? 0, 6);
    await bc.pressPrint(app);
    await bc.chooseFormat(app, name);
    const pdf = await bc.preview(app, 'FE_BT_027_print');
    await app.note(`Print preview (observation): ${pdf.pages} page(s), ${bc.count(pdf.text, bc.ITEM1)} item names`);
    await bc.closeWindows(app, 4);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Grid_'); });
  }
});
