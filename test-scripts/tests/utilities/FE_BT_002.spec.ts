// FE_BT_002: Print with an empty grid is refused   (P2, Negative)
// Expected: Warning AlertMsg.InvalidsaleItem is shown (text not in KB) and the Print Barcode format window does not open.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 3; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; Print Barcode screen open with no rows
// Test data (sheet): none
// Sheet notes: Existing TC_INV_012 (Valid, fixed); Message constant from code; its text is not in the knowledge base - capture it on the app run.
// Company QA GST Chemist; data: no data needed
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: warning text: the live page object (e2e_scripts/pages/barcode/print_barcode_report.py) saw 'Please Select Item First'; checked softly
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Print with an empty grid is refused → Print Barcode → no Print Criteria / item → P Print → warning (AlertMsg.InvalidsaleItem) → no Print Barcode format window',
  { tag: ['@FE_BT_002', '@p2', '@utilities', '@barcode', '@print-barcode-validation'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_002', createsData: false });
  await app.useCompany(bc.CHEMIST);
  await bc.openPrintBarcode(app);
  expect((await bc.gridRows(app)).length, 'the grid is empty').toBe(0);
  const t0 = await bc.mark(app);
  await bc.pressPrint(app);
  const s = await bc.said(app, t0);
  await app.screenshot('FE_BT_002');
  await app.note(`App said: ${s || '(nothing)'}`);
  expect(s, 'a warning is shown').not.toBe('');
  expect.soft(s, 'warning text (AlertMsg.InvalidsaleItem)').toMatch(/Please Select Item First/i);
  expect(await bc.formatOpen(app), 'the Print Barcode format window does not open').toBe(false);
  await bc.okAlert(app);
  await bc.home(app);
});
