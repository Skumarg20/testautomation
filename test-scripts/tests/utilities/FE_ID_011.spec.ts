// FE_ID_011: Import a design file with no Report Type chosen   (P3, Edge; observation case)
// Expected: the import request carries ReportType = the current Report Type value (unselected '0'); the KB/code do not say
//           what the server does with it - record the result; a design stored under no document type is a defect.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer)
// Company QA GST Chemist. Precondition: the exported file QA_ID_Export_01 (FE_ID_010; exported here when missing).
// The import request is watched (Reports/ImportInvoiceReportTemplate) to read the ReportType it carries.
// Defect rule asserted: when the app reports success, the design must be listed under a document type (Sale Bill here).
import * as fs from 'node:fs';
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const FILE = 'QA_ID_Export_01';

test('Import with no Report Type → Invoice Design → Report Type left unselected → Import QA_ID_Export_01 → request carries ReportType 0 → message and where the design appears recorded → not stored under no document type',
  { tag: ['@FE_ID_011', '@p3', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_011', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  await id.deleteDesignIfThere(app, FILE);
  if (!fs.existsSync(id.EXPORT_FILE)) {
    await id.ensureDesign(app, id.DESIGN);
    await id.openDesign(app, id.DESIGN);
    const ex = await ids.exportDesign(app, FILE);
    fs.copyFileSync(ex.path, id.EXPORT_FILE);
  }

  // 1. Manage Template with Report Type at its first (unselected) value
  await app.goto('/dashboard');
  await id.openManageTemplate(app);
  expect(await page.locator(id.REPORT_TYPE).inputValue(), 'Report Type is unselected').toBe('0');

  // 2. Import > QA_ID_Export_01 (the request is read)
  let body = '';
  const req = page.waitForRequest((r) => /ImportInvoiceReportTemplate/i.test(r.url()), { timeout: 30000 }).then((r) => { body = r.postData() ?? ''; }).catch(() => undefined);
  const msg = await id.importDesign(app, id.EXPORT_FILE);
  await req;
  const rt = body.match(/"ReportType"\s*:\s*"?(-?\d+)/i)?.[1] ?? '(request not seen)';
  await app.screenshot('FE_ID_011');

  // 3. Message and where the design appears
  await id.chooseSaleBill(app);
  const underSale = (await id.reportNames(page)).includes(FILE);
  await app.note(`Import with no Report Type: request ReportType=${rt}; message "${msg || '(none)'}"; listed under Sale Bill: ${underSale}`);
  expect(rt, 'the request carries the unselected Report Type 0').toBe('0');
  const success = /success|upload/i.test(msg) && !/select|required|please/i.test(msg);
  // TODO live: where else the design could land (other Report Types) is not known; only Sale Bill is checked
  if (success) expect(underSale, 'a successful import must store the design under a document type (none = defect)').toBe(true);

  // clean-up: the imported design (a leftover is also removed by the set-up of the next run)
  await id.deleteDesignIfThere(app, FILE);
});
