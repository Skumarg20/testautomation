// FE_BT_019: Save a template with an empty name is refused   (P2, Negative)
// Expected: Warning AlertMsg.TemplateNameRequired; nothing is saved and the page stays in the designer.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 20; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; designer open with some fields ticked
// Test data (sheet): name empty
// Company QA GST Chemist; data: no template is saved
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: warning text not in the KB: any warning is accepted and recorded
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Save a template with an empty name is refused → Create (F2) → label setup Ok → tick Item Name and Barcode Image → name empty → Save → warning (AlertMsg.TemplateNameRequired) → still in the designer, nothing saved',
  { tag: ['@FE_BT_019', '@p2', '@utilities', '@barcode', '@design-validation'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_019', createsData: false });
  await app.useCompany(bc.CHEMIST);
  const before = (await bc.openTemplateList(app)).length;
  await bc.newDesign(app);
  await bc.labelSetup(app, bc.LABEL_2X1);
  await bc.tickField(app, 'Item Name');
  await bc.tickField(app, 'Barcode Image');
  await bc.setName(app, '');
  const s = await bc.saveDesign(app);
  await app.screenshot('FE_BT_019');
  await app.note(`Save with no name: ${s || '(nothing)'}`);
  expect(s, 'a warning is shown').not.toBe('');
  expect(bc.inDesigner(app), 'the page stays in the designer').toBe(true);
  await bc.okAlert(app);
  expect((await bc.openTemplateList(app)).length, 'nothing saved').toBe(before);
});
