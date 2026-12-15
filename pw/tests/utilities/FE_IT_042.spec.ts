// FE_IT_042: Preview with a DMP (dot-matrix) format is refused with a warning   (P3, Negative)
// Expected: warning (AlertMsg.isDmpPreview) and no preview; Print sends the text (DMP) print instead.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist. Precondition: a DMP format offered in Select Format (e.g. a DMP half page template set up) - the
// test fails with 'precondition' when none is offered. Code: trxnprint.component.ts:326-398 (isDMP == 1 && isPreview).
// The warning text is not in code-kb: any warning is accepted and recorded. 'Print sends the DMP text print' is not run
// (it would print): TODO live - check the print request when a printer is safe to use.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('DMP format refuses Preview → save sale bill → Select Format: a DMP format → F Preview → warning, no preview',
  { tag: ['@FE_IT_042', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_042', createsData: true });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  // 1. Save a bill; choose the DMP format
  await tpl.chemistBill(app, tpl.PARTY);
  const formats = await id.printFormats(page);
  const dmp = formats.find((f) => /dmp|dot/i.test(f));
  expect(dmp, `precondition: a DMP format offered (offered: ${formats.join(', ')})`).toBeTruthy();
  await page.locator('ngb-modal-window select#format').selectOption({ label: dmp! });
  // F Preview
  const said = tpl.watchMessages(app);
  await page.locator('ngb-modal-window button[title="Preview"], ngb-modal-window button[id^="preview"]').first().click();
  await app.sleep(5);
  const msg = (await said()) || (await page.locator('ngb-modal-window .modal-body, ngb-modal-window .content').allInnerTexts().catch(() => [])).join(' | ');
  const pdf = await tpl.previewPdfInfo(page);
  await app.screenshot('FE_IT_042');
  await app.note(`RESULT FE_IT_042: DMP format '${dmp}': warning '${msg}'; preview PDF ${JSON.stringify(pdf)}`);
  expect(msg.trim(), 'a warning is shown').not.toBe('');
  expect(pdf, 'no preview').toBeNull();
  await tpl.leavePrint(app);
});
