// FE_BT_035: Delete the default template: Print Barcode falls back to the first template   (P2, Edge)
// Expected: Delete is allowed (no in-use check); the format window selects the first template in the list because no default exists.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 36; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; QA_BT_Def set as default
// Test data (sheet): QA_BT_Def
// Sheet notes: Deleting the default template is a real customer path; no guard in code. Observe whether any template is still shown as default.
// Company QA GST Chemist; data: QA_BT_Def_<ddHHmmss> made first; the original default is put back
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: whether any template still shows as default after the delete is recorded (sheet note)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Delete the default template: Print Barcode falls back to the first template → Set QA_BT_Def as default → Delete it (Yes, allowed) → Print Barcode Item Wise QA_Item_GST12 → P Print → Format = the first template → original default back',
  { tag: ['@FE_BT_035', '@p2', '@utilities', '@barcode', '@list-delete'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_035', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Def');
  let old: string | undefined;
  try {
    old = bc.defaults(await bc.openTemplateList(app))[0];
    await bc.ensureTemplate(app, name, ['Item Name', 'Barcode Image']);
    await bc.openTemplateList(app);
    await bc.setDefault(app, name);
    await bc.openTemplateList(app);
    await bc.deleteTemplate(app, name, 'Yes');
    await bc.okAlert(app);
    const list = await bc.openTemplateList(app);
    expect(bc.customNames(list), 'delete is allowed (no in-use check)').not.toContain(name);
    await app.note(`Defaults after deleting the default: ${bc.defaults(list).join(', ') || '(none)'}`);
    await bc.printWith(app, [bc.ITEM1]);
    const f = await bc.formats(app);
    await app.screenshot('FE_BT_035');
    expect(f.selected, 'no default: the first template is selected').toBe(f.options[0]);
    await bc.closeWindows(app);
  } finally {
    await app.cleanup(async () => {
      await bc.deleteTemplatesLike(app, 'QA_BT_Def_');
      await bc.restoreDefault(app, old);
    });
  }
});
