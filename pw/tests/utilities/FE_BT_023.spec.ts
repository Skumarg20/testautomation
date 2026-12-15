// FE_BT_023: Edit a custom template keeping its own name and change a field; change persists   (P1, Functional)
// Expected: No duplicate warning for its own name; save returns to the list; reopened template (GET PrintTemplate/GetTemplate) shows Batch and
//   Expiry Date; no second copy in the list.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 24; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; QA_BT_Label1 exists
// Test data (sheet): add Batch and Expiry Date fields
// Sheet notes: Self-exclusion by linkid inferred from the parameter; SQL body not read.
// Company QA GST Chemist; data: QA_BT_Label1_<ddHHmmss> made first, deleted afterwards
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: whether Customise reopens the label setup window first (closed with Ok when it does)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Edit a custom template keeping its name and change a field → QA_BT_Label1 → Customise → Tab through the name (no duplicate warning) → tick Batch and Expiry Date → Save → back on the list, one copy → reopen shows Batch and Expiry Date',
  { tag: ['@FE_BT_023', '@p1', '@utilities', '@barcode', '@design-edit'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_023', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Label1');
  try {
    await bc.ensureTemplate(app, name, ['Item Name', 'MRP', 'Barcode Image', 'Barcode Number']);
    await bc.openTemplateList(app);
    await bc.cardAction(app, name, 'Customise');
    await app.page.waitForURL(/barcode-template\/design/, { timeout: 30000 });
    await app.sleep(4);
    if (await bc.setupOpen(app)) await bc.labelSetup(app, {});
    const s = await bc.setName(app, name);
    expect(s, 'no duplicate warning for its own name').not.toMatch(/already\s*exist/i);
    await bc.tickField(app, 'Batch');
    await bc.tickField(app, 'Expiry Date');
    await bc.saveDesign(app);
    expect(bc.onList(app), 'save returns to the list').toBe(true);
    const list = await bc.openTemplateList(app);
    expect(list.filter((t) => t.name === name).length, 'no second copy').toBe(1);
    await bc.cardAction(app, name, 'Customise');
    await app.page.waitForURL(/barcode-template\/design/, { timeout: 30000 });
    await app.sleep(4);
    if (await bc.setupOpen(app)) await bc.labelSetup(app, {});
    await app.screenshot('FE_BT_023_reopen');
    expect(await bc.fieldTicked(app, 'Batch'), 'Batch kept').toBe(true);
    expect(await bc.fieldTicked(app, 'Expiry Date'), 'Expiry Date kept').toBe(true);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Label1_'); });
  }
});
