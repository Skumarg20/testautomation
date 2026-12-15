// FE_RD_019: Preview without choosing a report   (P2, Negative)
// Expected: No preview opens: ReportPreview reads rec[0].templatename of an empty filter result and stops with a script
//           error; no message is shown (possible defect: no 'select a report' message - check the browser console)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Preview with no report chosen → Report Type Sale, Report empty → Preview → no preview window, no message, a script error in the console',
  { tag: ['@FE_RD_019', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_019', createsData: false });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.chooseType(app, 'Sale');
  const errors = rd.watchConsole(app);
  const t0 = await rd.now(app);
  const modalsBefore = await page.locator('ngb-modal-window:visible').count();
  await page.locator(rd.BTN_PREVIEW).first().click();
  await app.sleep(5);
  await app.screenshot('FE_RD_019');
  const msg = await rd.messagesSince(app, t0);
  await app.note(`Console errors: ${JSON.stringify(errors()).slice(0, 400)}; messages: "${msg}"`);
  expect(await page.locator('ngb-modal-window:visible').count(), 'no preview window opens').toBe(modalsBefore);
  expect(msg.trim(), 'no message is shown').toBe('');
  expect(errors().some((e) => /templatename|undefined/i.test(e)), "a script error (rec[0].templatename of undefined)").toBe(true);
});
