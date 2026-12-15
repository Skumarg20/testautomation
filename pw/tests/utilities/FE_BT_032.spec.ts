// FE_BT_032: Two quick Set as Default clicks: the last one wins   (P3, Edge)
// Expected: After reload QA_BT_Logo is the only default; the list never shows two defaults.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 33; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; QA_BT_Label1 and QA_BT_Logo exist
// Test data (sheet): -
// Sheet notes: Server order of the two POSTs is not controlled by the client; report if reload shows QA_BT_Label1.
// Company QA GST Chemist; data: QA_BT_Label1_<..> and QA_BT_Logo_<..> made first; old default put back, both deleted afterwards
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: the two clicks are sent without waiting for the first answer
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Two quick Set as Default clicks: the last one wins → Set as Default on QA_BT_Label1 then at once on QA_BT_Logo → reload the list → only QA_BT_Logo is default, never two',
  { tag: ['@FE_BT_032', '@p3', '@utilities', '@barcode', '@list-set-default'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_032', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const a = bc.freshName('QA_BT_Label1');
  const b = bc.freshName('QA_BT_Logo');
  let old: string | undefined;
  try {
    old = bc.defaults(await bc.openTemplateList(app))[0];
    await bc.ensureTemplate(app, a, ['Item Name', 'Barcode Image']);
    await bc.ensureTemplate(app, b, ['Item Name', 'Barcode Number']);
    await bc.openTemplateList(app);
    const btn = (n: string) => bc.card(app.page, n).locator('xpath=.//*[normalize-space()="Set as Default" or @title="Set as Default"]').first();
    await bc.card(app.page, a).hover().catch(() => undefined);
    await btn(a).click();
    await btn(b).click();
    await app.click('ngb-modal-window #btnYes >> visible=true', { optional: true, insideModal: true });
    await app.sleep(4);
    const list = await bc.openTemplateList(app);
    await app.screenshot('FE_BT_032');
    expect(bc.defaults(list).length, 'never two defaults').toBe(1);
    expect(bc.defaults(list), `${b} is the only default`).toEqual([b]);
  } finally {
    await app.cleanup(async () => {
      await bc.restoreDefault(app, old);
      await bc.deleteTemplatesLike(app, 'QA_BT_Label1_');
      await bc.deleteTemplatesLike(app, 'QA_BT_Logo_');
    });
  }
});
