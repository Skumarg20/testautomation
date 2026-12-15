// FE_BT_018: Create a custom barcode label template and save it   (P1, Functional)
// Expected: Save posts the template and returns to /barcode-template/list; QA_BT_Label1 is listed under Custom Barcode and its preview shows a 2 x 1
//   label sheet with the ticked fields.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 19; Verified in App: Conflict). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; user can open Utilities & Tools
// Test data (sheet): Template name QA_BT_Label1; Paper Type Custom, unit MM, label 50 x 25, 2 columns x 1 row
// Sheet notes: CONFLICT: Menu path: KB/careportal say Utilities & Tools > Barcode Template; code KB MenuMaster snapshot says Template Management >
//   Barcode Template (barcode.md section 2). Behaviour not affected.; Templates are stored in PrintTemplate with reporttype 99 per company.
// Company QA GST Chemist; data: template QA_BT_Label1_<ddHHmmss> per run (deleted afterwards)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: CONFLICT is the menu path only: the route /barcode-template/list is used
// TODO live: View preview: cells counted as #tblMain td / .mrg-bc-cell (BarcodePreviewComponent ids)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Create a custom barcode label template → Barcode Template list → Create (F2) → label setup Custom, MM, 50 x 25, 2 columns x 1 row → Ok → tick Item Name, MRP, Barcode Image, Barcode Number → name QA_BT_Label1 → Save → back on the list, under Custom Barcode → View: 2 x 1 sheet with the ticked fields',
  { tag: ['@FE_BT_018', '@p1', '@utilities', '@barcode', '@design-create'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_018', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Label1');
  try {
    await bc.openTemplateList(app);
    await bc.newDesign(app);
    expect(await bc.setupOpen(app), 'the label setup window opens').toBe(true);
    await bc.labelSetup(app, bc.LABEL_2X1);
    for (const f of ['Item Name', 'MRP', 'Barcode Image', 'Barcode Number']) await bc.tickField(app, f);
    await bc.setName(app, name);
    const s = await bc.saveDesign(app);
    await app.note(`Save: ${s}`);
    expect(bc.onList(app), 'Save returns to /barcode-template/list').toBe(true);
    const list = await bc.openTemplateList(app);
    expect(bc.customNames(list), `${name} under Custom Barcode`).toContain(name);
    await bc.cardAction(app, name, 'View');
    await app.sleep(3);
    await app.screenshot('FE_BT_018_view');
    const pv = app.page.locator('ngb-modal-window:visible').last();
    expect(await pv.locator('#tblMain td, .mrg-bc-cell').count(), 'preview: 2 x 1 label sheet').toBe(2);
    const html = await pv.innerHTML();
    expect(html, 'preview shows the barcode image').toMatch(/<img|<svg|<canvas/i);
    await bc.closeWindows(app);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Label1_'); });
  }
});
