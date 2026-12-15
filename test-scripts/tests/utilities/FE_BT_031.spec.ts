// FE_BT_031: Set as Default on a custom template: only it is default, and Print Barcode pre-selects it   (P1, Integration)
// Expected: Only QA_BT_Label1 is marked default; the Print Barcode window opens with QA_BT_Label1 selected.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 32; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; QA_BT_Label1 exists; note the current default to restore after
// Test data (sheet): QA_BT_Label1
// Company QA GST Chemist; data: QA_BT_Label1_<ddHHmmss> made first; the old default is put back and the template deleted afterwards
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: default mark read from the list API (isdefault) after a reload; the UI mark is in the screenshot
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Set as Default on a custom template → note the current default → Set as Default on QA_BT_Label1 → only it is marked default → Print Barcode Item Wise QA_Item_GST12 → P Print → Format = QA_BT_Label1 → Esc → old default back',
  { tag: ['@FE_BT_031', '@p1', '@utilities', '@barcode', '@list-set-default'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_031', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Label1');
  let old: string | undefined;
  try {
    old = bc.defaults(await bc.openTemplateList(app))[0];
    await bc.ensureTemplate(app, name, ['Item Name', 'MRP', 'Barcode Image', 'Barcode Number']);
    await bc.openTemplateList(app);
    await app.note(`Set as Default: ${await bc.setDefault(app, name)}`);
    const list = await bc.openTemplateList(app);
    await app.screenshot('FE_BT_031_list');
    expect(bc.defaults(list), `only ${name} is default`).toEqual([name]);
    await bc.printWith(app, [bc.ITEM1]);
    const f = await bc.formats(app);
    expect(f.selected, `Print Barcode opens with ${name}`).toBe(name);
    await bc.closeWindows(app);
  } finally {
    await app.cleanup(async () => {
      await bc.restoreDefault(app, old);
      await bc.deleteTemplatesLike(app, 'QA_BT_Label1_');
    });
  }
});
