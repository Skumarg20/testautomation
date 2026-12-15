// FE_ID_046: Rate column caption of a predefined design follows the counter-sale default billing rate caption   (P3, Integration)
// Expected: header reads 'Sale Rate', then 'Wholesale' (falls back to 'Rate' when the caption is empty).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Grocery. Control Room CSdefaultBillingRate = A-Rate, then Rate-B: changed with app.setSetting (put back
// automatically). Precondition (company data, not set here): rate captions A-Rate = 'Sale Rate', B-Rate = 'Wholesale'.
// TODO live: the Control Room label of CSdefaultBillingRate - backend/config/control_room.json has 'Default Billing Rate'
// (select#ddl4113) and an unlabelled 'A-Rate' select #ddl3440 (label '309'); 'Default Billing Rate' is used here;
// where the rate captions are set; the Rate header cell of the editor preview (#innerHTMLParent th).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

async function rateHeader(app: import('../../lib/app').App): Promise<string> {
  await id.openSaleBillTemplates(app);
  await ids.editPredefined(app);
  const h = (await app.page.locator('ngb-modal-window #innerHTMLParent th').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
  await id.closeEditor(app);
  // the column between Qty and Amount that names a rate
  return h.find((x) => /rate|wholesale/i.test(x)) ?? h.join(' | ');
}

test('Rate caption follows the counter-sale billing rate → QA GST Grocery → Default Billing Rate = A-Rate (Sale Rate) → predefined design → Rate header Sale Rate → Default Billing Rate = B-Rate (Wholesale) → Ctrl+F5 → reopen → Wholesale → settings put back',
  { tag: ['@FE_ID_046', '@p3', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_046', createsData: false });
  await id.enterCompany(app, 'QA GST Grocery');

  // 1. A-Rate captioned 'Sale Rate'
  await app.setSetting('Default Billing Rate = A-Rate');
  await app.reload();
  const h1 = await rateHeader(app);
  await app.note(`Rate header with A-Rate: "${h1}"`);
  expect(h1, "header reads 'Sale Rate'").toBe('Sale Rate');

  // 2. Rate-B captioned 'Wholesale'; Ctrl+F5; reopen
  await app.setSetting('Default Billing Rate = B-Rate');
  await app.reload();
  const h2 = await rateHeader(app);
  await app.note(`Rate header with B-Rate: "${h2}"`);
  await app.screenshot('FE_ID_046');
  expect(h2, "header reads 'Wholesale'").toBe('Wholesale');
  // 3. Restore: done by the fixture (every changed Control Room setting is put back)
});
