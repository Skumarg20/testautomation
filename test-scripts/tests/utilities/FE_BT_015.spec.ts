// FE_BT_015: Print Label = No on the agency disables barcode printing for its items   (P3, Functional)
// Expected: QA_Shirt cannot be printed (how it is blocked is not in KB).
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 16; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Garment; agency QA_Agency Print Label = No; QA_Shirt under it
// Test data (sheet): -
// Sheet notes: Existing TC_GARM_113 (Valid, kept); Design-doc only; code path not found.
// Company QA Garment; data: agency QA_Agency with Print Label = No and QA_Shirt under it: set up BY HAND before the run (agency master field not
//   recorded)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: the agency set-up is a manual precondition; how the block shows is not in the KB: any of the three outcomes passes
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Print Label = No on the agency disables barcode printing → Print Barcode Item Wise QA_Shirt → the item cannot be printed (not offered, no rows, or P Print refused)',
  { tag: ['@FE_BT_015', '@p3', '@utilities', '@barcode', '@agency-print-label'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_015', createsData: false });
  await app.useCompany(bc.GARMENT);
  await bc.openPrintBarcode(app);
  await bc.criteria(app, 'Item Wise');
  await app.waitText('Select Item');
  let blocked = !(await bc.inPicker(app, bc.SHIRT));
  if (!blocked) {
    await bc.tickInPicker(app, bc.SHIRT);
    await bc.pickerOk(app);
    const rows = (await bc.gridRows(app)).filter((r) => bc.col(r, 'Product') === bc.SHIRT);
    if (!rows.length) blocked = true;
    else {
      const t0 = await bc.mark(app);
      await bc.pressPrint(app);
      blocked = !(await bc.formatOpen(app));
      await app.note(`P Print: ${await bc.said(app, t0)}`);
    }
  }
  await app.screenshot('FE_BT_015');
  expect(blocked, 'QA_Shirt (agency Print Label = No) cannot be printed').toBe(true);
  await bc.closeWindows(app);
  await bc.home(app);
});
