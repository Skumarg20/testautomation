// FE_BT_020: Save a template with an empty design is refused   (P2, Negative)
// Expected: Warning AlertMsg.TemplateControlsRequired; not saved.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 21; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; designer open
// Test data (sheet): QA_BT_Empty, no fields
// Company QA GST Chemist; data: name QA_BT_Empty_<ddHHmmss>; nothing should be saved
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: which fields a new design ticks by default: every ticked box after "Choose Feilds" is unticked
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Save a template with an empty design is refused → Create (F2) → label setup Ok → untick every field → name QA_BT_Empty → Save → warning (AlertMsg.TemplateControlsRequired) → not saved',
  { tag: ['@FE_BT_020', '@p2', '@utilities', '@barcode', '@design-validation'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_020', createsData: false });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Empty');
  await bc.openTemplateList(app);
  await bc.newDesign(app);
  await bc.labelSetup(app, bc.LABEL_2X1);
  // 2. untick every ticked field
  const boxes = app.page.locator('xpath=//*[contains(normalize-space(.),"Choose Feilds")]/following::input[@type="checkbox"][not(ancestor::ngb-modal-window)]');
  for (let i = 0, n = await boxes.count(); i < n; i++) if (await boxes.nth(i).isChecked().catch(() => false)) await boxes.nth(i).click({ force: true });
  await bc.setName(app, name);
  const s = await bc.saveDesign(app);
  await app.screenshot('FE_BT_020');
  expect(s, 'a warning is shown').not.toBe('');
  expect(bc.inDesigner(app), 'still in the designer').toBe(true);
  await bc.okAlert(app);
  expect(bc.customNames(await bc.openTemplateList(app)), 'not saved').not.toContain(name);
});
