// FE_BT_010: Print Barcode format window pre-selects the company default template and lists predefined ones (e.g. Garment_Parameter_38_38)   (P2, Functional)
// Expected: The template marked default in Barcode Templates is selected; if none is default the first template is selected. Garment_Parameter_38_38
//   is in the list.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 11; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Garment; rows in Print Barcode grid
// Test data (sheet): -
// Sheet notes: Existing TC_GARM_108 (Trivial, fixed); Original only checked a list entry (trivial); fixed to check default-template pre-selection,
//   which decides what gets printed.
// Company QA Garment; data: QA_Shirt rows in the grid
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Print Barcode format window pre-selects the default template → Barcode Templates: read the default → Print Barcode Item Wise QA_Shirt → P Print → Format = the default (else the first); Garment_Parameter_38_38 offered → Esc Close',
  { tag: ['@FE_BT_010', '@p2', '@utilities', '@barcode', '@template-selection-on-print'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_010', createsData: false });
  await app.useCompany(bc.GARMENT);
  const def = bc.defaults(await bc.openTemplateList(app))[0];
  await bc.openPrintBarcode(app);
  await bc.itemWise(app, [bc.SHIRT]);
  await bc.pressPrint(app);
  const f = await bc.formats(app);
  await app.screenshot('FE_BT_010');
  expect(f.selected, def ? `default template ${def}` : 'no default: the first template').toBe(def ?? f.options[0]);
  expect(f.options, 'Garment_Parameter_38_38 is listed').toContain(bc.GARMENT_TEMPLATE);
  await bc.closeWindows(app);
  await bc.home(app);
});
