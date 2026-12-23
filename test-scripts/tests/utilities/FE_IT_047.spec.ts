// FE_IT_047: Bill Direct print After Save = Yes skips the print window   (P3, Functional)
// Expected: print goes directly (browser print dialog) without the Print window; with No the window opens.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist. Control Room 'Bill Direct print After Save' (CR 4105, select#ddl4105): Yes, then No (setSetting; the
// original value is put back automatically). 'Print goes directly' is checked as the print export request
// (PrintTemplate/... = HelperService.DirectBillPrint) sent after the save without the Print window.
// TODO live: the request name of the direct print and whether a browser print dialog must be cancelled by hand.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Direct print after save → Bill Direct print After Save = Yes → save sale bill → no Print window, print sent directly → = No → save sale bill → Print window opens',
  { tag: ['@FE_IT_047', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_047', createsData: true });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  // Yes: no Print window, the print is sent
  await app.setSetting('Bill Direct print After Save = Yes');
  await app.watchRequests('PrintTemplate');
  await id.saveSaleBill(app, tpl.PARTY);
  await app.sleep(8);
  const windowShown = await page.locator('ngb-modal-window select#format').isVisible().catch(() => false);
  await app.screenshot('FE_IT_047_yes');
  await app.note(`Direct print = Yes: Print window ${windowShown ? 'shown' : 'not shown'}`);
  expect(windowShown, 'no Print window').toBe(false);
  await app.assertRequests('PrintTemplate >= 1', { note: 'the print goes directly (print export request sent)' });
  await page.keyboard.press('Escape');                 // a browser print dialog, if any
  await id.leaveSaleBill(app);
  // No: the window opens
  await id.toDashboard(page);
  await app.setSetting('Bill Direct print After Save = No');
  await tpl.chemistBill(app, tpl.PARTY);
  await app.assertVisible('ngb-modal-window select#format', { note: 'Print window opens' });
  await tpl.leavePrint(app);
  await id.toDashboard(page);
});
