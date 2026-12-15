// FE_IT_028: Rate column caption follows the counter-sale default billing rate caption   (P3, Functional)
// Expected: Rate header 'Sale Rate', then 'Wholesale'.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist. Preconditions: CR 180 CSdefaultBillingRate = A-Rate; Rate-A caption 'Sale Rate', Rate-B caption
// 'Wholesale' (captions are company data, not set by the test). Code: design-one.component.ts:980-992.
// The setting is changed with app.setSetting and put back automatically. TODO live: CR 180 is assumed to be the Control
// Room row 'Default Billing Rate' (select#ddl4113, values A-Rate / B-Rate ...).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

async function rateHeader(app: import('../../lib/app').App): Promise<string> {
  await tpl.openTemplates(app, 'Sale Bill');
  await tpl.customise(app, 'predef', 'Chemist Billing');
  // TODO live: the Rate header cell of the item table in the editor preview
  const hs = (await app.page.locator('ngb-modal-window #template-parent th').allInnerTexts()).map((s) => s.trim());
  await app.note(`Item table headers: [${hs.join(' | ')}]`);
  await id.closeEditor(app);
  return hs.find((h) => /rate|wholesale/i.test(h)) ?? '';
}

test('Rate caption follows the default billing rate → Default Billing Rate = A-Rate → predefined sale design: Rate header Sale Rate → Default Billing Rate = B-Rate → reopen: Wholesale → setting put back',
  { tag: ['@FE_IT_028', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_028', createsData: false });
  await id.enterCompany(app, tpl.COMPANY);
  await app.ensureSetting('Default Billing Rate = A-Rate');
  // 1. A predefined sale design: Rate header
  await id.toDashboard(app.page);
  expect(await rateHeader(app), "Rate header with A-Rate").toBe('Sale Rate');
  // 2. Default billing rate B-Rate; reopen
  await id.toDashboard(app.page);
  await app.setSetting('Default Billing Rate = B-Rate');
  await tpl.ctrlF5(app);
  const h = await rateHeader(app);
  await app.screenshot('FE_IT_028');
  expect(h, 'Rate header with B-Rate').toBe('Wholesale');
  await id.toDashboard(app.page);    // Control Room is reached from the Dashboard for the put-back
});
