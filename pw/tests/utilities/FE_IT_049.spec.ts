// FE_IT_049: Printed purchase bill total matches the bill value   (P1, Functional)
// Expected: total on the print equals the bill value.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist (TC_CPUR_064); the newest purchase bill of the Purchase Bill list (none created). The bill value is
// the Invoice Value of the opened bill. jira MBC-5974.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/purchaseSteps.ts, lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ps from '../../lib/purchaseSteps';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Purchase bill print total → Purchase > Bill list → newest bill → Enter → Invoice Value noted → Print → format → Preview → printed total = bill value',
  { tag: ['@FE_IT_049', '@p1', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_049', createsData: false });
  await id.enterCompany(app, tpl.COMPANY);
  await ps.purchaseBillList(app);
  await app.click('xpath=(//div[@role="row"][@row-index="0"]//div[@col-id])[1]', { note: 'Newest purchase bill' });
  await app.press('Enter', { note: 'Open the bill' });
  await app.sleep(5);
  const value = await tpl.invoiceValue(app);
  // TODO live: Print button of an opened purchase bill (button[id^="print"] as in TC_PUR_038 for the return)
  await app.click('xpath=//button[starts-with(@id,"print") and contains(normalize-space(),"Print")]', { note: 'P Print' });
  await app.waitText('Select Format');
  const format = await tpl.selectedFormat(app.page);
  const text = await tpl.previewSelected(app);
  await app.screenshot('FE_IT_049');
  await app.note(`Purchase bill: value ${value}; format ${format}; printed money values ${JSON.stringify(tpl.money(text).slice(-6))}`);
  expect(value, 'bill value read').toBeGreaterThan(0);
  expect(tpl.money(text), `printed total = bill value ${value}`).toContain(value);
  await id.closePrint(app);
  await ps.leaveBill(app);
});
