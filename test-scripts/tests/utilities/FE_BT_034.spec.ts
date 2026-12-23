// FE_BT_034: Delete a custom template: confirm, success, gone from list and from Print Barcode formats   (P1, Functional)
// Expected: No keeps the template. Yes: success AlertMsg.deleteRecord, list refreshes without QA_BT_Del, and it is not offered in the Print Barcode
//   Format list.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 35; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; create QA_BT_Del first
// Test data (sheet): QA_BT_Del
// Company QA GST Chemist; data: QA_BT_Del_<ddHHmmss> made first (and deleted by the test)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: success text (AlertMsg.deleteRecord) not in the KB: any message is accepted and recorded
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Delete a custom template → QA_BT_Del → Delete → No: still listed → Delete → Yes: success (AlertMsg.deleteRecord), list without it → Print Barcode → P Print → not in the Format list',
  { tag: ['@FE_BT_034', '@p1', '@utilities', '@barcode', '@list-delete'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_034', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Del');
  try {
    await bc.ensureTemplate(app, name, ['Item Name', 'Barcode Image']);
    await bc.openTemplateList(app);
    await bc.deleteTemplate(app, name, 'No');
    expect(bc.customNames(await bc.openTemplateList(app)), 'No keeps the template').toContain(name);
    const s = await bc.deleteTemplate(app, name, 'Yes');
    await app.note(`Delete Yes: ${s}`);
    await app.screenshot('FE_BT_034_deleted');
    expect(s, 'success message').not.toBe('');
    await bc.okAlert(app);
    expect(bc.customNames(await bc.openTemplateList(app)), 'the list no longer has it').not.toContain(name);
    await bc.printWith(app, [bc.ITEM1]);
    expect((await bc.formats(app)).options, 'not offered in the Print Barcode Format list').not.toContain(name);
    await bc.closeWindows(app);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Del_'); });
  }
});
