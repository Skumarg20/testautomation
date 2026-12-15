// FE_BT_055: Template deleted by another user while the Print Barcode window has it selected   (P3, Edge)
// Expected: Observe: a clear error or a refreshed list, not a blank/corrupt PDF.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 56; Verified in App: Blocked: second test user needed). Module: utilities (Barcode Template)
// Preconditions (sheet): Two users on QA Chemist
// Test data (sheet): QA_BT_Del2
// Sheet notes: No source for expected; record behaviour.
// Company QA GST Chemist; data: two users on QA Chemist (no second user exists); template QA_BT_Del2_<..>
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: user B delete has to come from a second session; here it would need a second context
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Template deleted by another user while the Print Barcode window has it selected → A: Print Barcode → P Print → select QA_BT_Del2 → B deletes QA_BT_Del2 → A: F Preview → a clear error or a refreshed list, not a blank / corrupt PDF',
  { tag: ['@FE_BT_055', '@p3', '@utilities', '@barcode', '@concurrency'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (Verified in App)');
  app.meta({ id: 'FE_BT_055', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Del2');
  try {
    await bc.ensureTemplate(app, name, ['Item Name', 'Barcode Image']);
    await bc.printWith(app, [bc.ITEM1], name);
    // TODO live: user B deletes the template now (second session)
    const t0 = await bc.mark(app);
    const pdf = await bc.preview(app, 'FE_BT_055');
    const s = await bc.said(app, t0);
    await app.note(`After B's delete: ${s}; preview pages ${pdf.pages}`);
    expect(s !== '' || (pdf.pages > 0 && pdf.text.includes(bc.ITEM1)), 'a clear error or a proper preview, not a blank PDF').toBe(true);
    await bc.closeWindows(app, 4);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Del2_'); });
  }
});
