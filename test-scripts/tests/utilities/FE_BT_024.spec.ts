// FE_BT_024: Customise a predefined template: the predefined one stays unchanged, the saved one is a company (custom) template   (P2, Functional)
// Expected: QA_BT_FromPredef appears in the Custom Barcode list; the predefined template looks as before (save/delete write only the company
//   database; predefined rows live in the main database).
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 25; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; any predefined template
// Test data (sheet): name QA_BT_FromPredef
// Company QA GST Chemist; data: the first predefined template; new custom QA_BT_FromPredef_<ddHHmmss> (deleted afterwards)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: the preview is compared as the HTML of the View window
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Customise a predefined template leaves it unchanged → View a predefined template → Customise it → tick MRP → name QA_BT_FromPredef → Save → listed under Custom Barcode → the predefined preview is as before',
  { tag: ['@FE_BT_024', '@p2', '@utilities', '@barcode', '@design-predefined'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_024', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_FromPredef');
  try {
    const pre = bc.predefNames(await bc.openTemplateList(app))[0];
    bc.needData(Boolean(pre), 'a predefined barcode template');
    await bc.cardAction(app, pre, 'View');
    const before = await app.page.locator('ngb-modal-window:visible').last().innerHTML();
    await bc.closeWindows(app);
    await bc.cardAction(app, pre, 'Customise');
    await app.page.waitForURL(/barcode-template\/design/, { timeout: 30000 });
    await app.sleep(4);
    if (await bc.setupOpen(app)) await bc.labelSetup(app, {});
    await bc.tickField(app, 'MRP');
    await bc.setName(app, name);
    await bc.saveDesign(app);
    const list = await bc.openTemplateList(app);
    expect(bc.customNames(list), `${name} under Custom Barcode`).toContain(name);
    expect(bc.predefNames(list), 'the predefined template is still listed').toContain(pre);
    await bc.cardAction(app, pre, 'View');
    const after = await app.page.locator('ngb-modal-window:visible').last().innerHTML();
    await app.screenshot('FE_BT_024');
    expect(after, 'the predefined template looks as before').toBe(before);
    await bc.closeWindows(app);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_FromPredef_'); });
  }
});
