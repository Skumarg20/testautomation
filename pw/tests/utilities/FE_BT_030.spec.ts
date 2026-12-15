// FE_BT_030: Template name with special characters saves and reopens unchanged   (P3, Edge)
// Expected: Observe: no error from the duplicate check; name shown exactly as typed in list and designer.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 31; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist
// Test data (sheet): QA_BT_&_Co's_<Lbl>#1
// Sheet notes: No source for expected; observation case (encoding of & and # in GET CheckDuplicate).
// Company QA GST Chemist; data: template QA_BT_&_Co's_<Lbl>#1 (+ run suffix; deleted afterwards)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: observation case: encoding of & and # in GET CheckDuplicate
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Template name with special characters saves and reopens unchanged → Create (F2) → name QA_BT_&_Co\'s_<Lbl>#1 → Tab out (no error from the duplicate check) → tick Item Name → Save → list and designer show the name exactly as typed',
  { tag: ['@FE_BT_030', '@p3', '@utilities', '@barcode', '@design-special-characters'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_030', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = `QA_BT_&_Co's_<Lbl>#1_${bc.freshName('x').slice(2)}`;
  try {
    await bc.openTemplateList(app);
    await bc.newDesign(app);
    await bc.labelSetup(app, bc.LABEL_2X1);
    const s = await bc.setName(app, name);
    expect(s, 'no error from the duplicate check').not.toMatch(/error|exist|invalid/i);
    await bc.tickField(app, 'Item Name');
    await bc.saveDesign(app);
    const list = await bc.openTemplateList(app);
    await app.screenshot('FE_BT_030_list');
    expect(bc.customNames(list), 'listed exactly as typed').toContain(name);
    await bc.cardAction(app, name, 'Customise');
    await app.page.waitForURL(/barcode-template\/design/, { timeout: 30000 });
    await app.sleep(4);
    if (await bc.setupOpen(app)) await bc.labelSetup(app, {});
    expect(await app.page.locator(bc.NAME_BOX).first().inputValue(), 'designer shows the name as typed').toBe(name);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_&_Co'); });
  }
});
