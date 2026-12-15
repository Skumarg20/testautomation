// FE_BT_042: Preview with no format selected warns; no templates at all warns before the window opens   (P3, Negative)
// Expected: Warning AlertMsg.InvalidInvoice and no preview. (A company with no templates would get AlertMsg.TemplateNotConfigured on Print,
//   jira:MBC-2699.)
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 43; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; rows in the grid
// Test data (sheet): -
// Company QA GST Chemist; data: QA_Item_GST12 in the grid
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: clearing the select: no empty option may exist, so selectedIndex = -1 + change event; if the select cannot be cleared the case is not
//   reachable from the UI (recorded)
// TODO live: the no-templates-at-all branch (TemplateNotConfigured) needs a company without templates: not run
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Preview with no format selected warns → Print Barcode Item Wise QA_Item_GST12 → P Print → clear the Format select → F Preview → warning (AlertMsg.InvalidInvoice), no preview',
  { tag: ['@FE_BT_042', '@p3', '@utilities', '@barcode', '@print-format-window'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_042', createsData: false });
  await app.useCompany(bc.CHEMIST);
  await bc.printWith(app, [bc.ITEM1]);
  const sel = app.page.locator('ngb-modal-window:visible').last().locator('select').first();
  await sel.evaluate((e) => { const s = e as HTMLSelectElement; const empty = [...s.options].findIndex((o) => !o.value || o.value === 'null'); s.selectedIndex = empty; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await app.sleep(1);
  await app.note(`Format select now "${await sel.evaluate((e) => (e as HTMLSelectElement).value)}"`);
  const before = app.page.frames().length;
  const t0 = await bc.mark(app);
  await app.page.locator('ngb-modal-window:visible').last().locator('xpath=.//button[contains(normalize-space(),"Preview")]').first().click();
  await app.sleep(4);
  const s = await bc.said(app, t0);
  await app.screenshot('FE_BT_042');
  expect(s, 'a warning (AlertMsg.InvalidInvoice)').not.toBe('');
  expect((await bc.previewPdf(app.page)).shown || app.page.frames().length > before, 'no preview').toBe(false);
  await bc.okAlert(app);
  await bc.closeWindows(app);
  await bc.home(app);
});
