// FE_RD_020: Set Default on a custom report   (P1, Functional)
// Expected: Confirm: Reports/SetDefaultInvoiceReport succeeds, success alert, Report Type and Report reset to the empty
//           choice and focus returns to Report Type. Cancel: nothing is sent
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition QA_RD_SaleDaily (made when missing).
// CONFLICT (Summary): custom reports live in dbo.Customreports but Set Default writes dbo.ReportTemplate - the default
// flag may never reach the custom report. The UI outcome is asserted; the default flag itself is only recorded.
// TODO live: exact success alert text (not in the KB); the alert's OK button.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Set Default on a custom report → Sale → QA_RD_SaleDaily → Set Default → Yes → SetDefaultInvoiceReport, success alert, Report Type and Report reset, focus on Report Type → again → Cancel → nothing sent',
  { tag: ['@FE_RD_020', '@p1', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_020', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', rd.SALE_REPORT);

  // 1-2. select, Set Default, confirm
  await rd.selectReport(app, rd.SALE_REPORT);
  await app.watchRequests('SetDefaultInvoiceReport');
  const t0 = await rd.now(app);
  await page.locator(rd.BTN_SET_DEFAULT).first().click();
  await app.sleep(1.5);
  await app.screenshot('FE_RD_020_confirm');
  await app.click('#btnYes', { insideModal: true, note: 'Confirm Set Default' });
  await app.sleep(3);
  await app.assertRequests('SetDefaultInvoiceReport >= 1');
  const msg = await rd.messagesSince(app, t0);
  await app.note(`Set Default answer: "${msg}"`);
  await app.screenshot('FE_RD_020_done');
  expect(msg, 'success alert').toMatch(/success|default/i);
  await app.click('#btnYes', { insideModal: true, optional: true, note: 'OK on the success alert' });
  await app.sleep(1.5);
  const type = await page.locator(rd.REPORT_TYPE).first().inputValue();
  expect(type === '0' || type === '' || /select/i.test(await rd.shown(page, rd.REPORT_TYPE)), 'Report Type reset to the empty choice').toBe(true);
  const rep = await rd.shown(page, rd.REPORT);
  expect(rep === '' || /select/i.test(rep), 'Report reset to the empty choice').toBe(true);
  expect(await page.evaluate(() => document.activeElement?.id), 'focus returns to Report Type').toBe('comptype');

  // 3. again, Cancel on the confirmation: nothing is sent
  await rd.chooseType(app, 'Sale');
  await rd.selectReport(app, rd.SALE_REPORT);
  await app.watchRequests('SetDefaultInvoiceReport');
  await page.locator(rd.BTN_SET_DEFAULT).first().click();
  await app.sleep(1.5);
  await app.click('#btnNo', { insideModal: true, note: 'Cancel on the Set Default confirmation' });
  await app.sleep(2);
  await app.assertRequests('SetDefaultInvoiceReport == 0');
});
