// FE_ID_010: Export a design to a file and import it back under Sale Bill   (P2, Functional)
// Expected: Export downloads the design file; Import shows the upload success message, resets Report Type/Report to the
//           default selection, and the imported design is listed under Sale Bill (name = file name before the first '.').
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer)
// Company QA GST Chemist; design QA_ID_Sale_01 (made when missing). Export window 'File Name' (#txtGroupName, Save) and
// Import (input#fileType) as seen on the screen 11-Dec-2026. The exported file is kept in test-scripts/.auth for FE_ID_011.
// Clean-up: the imported design QA_ID_Export_01 is deleted (also one left by an earlier run, before the test).
import * as fs from 'node:fs';
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const FILE = 'QA_ID_Export_01';

test('Export and import a design → Invoice Design → Sale Bill → QA_ID_Sale_01 → Export → File Name QA_ID_Export_01 → Save → file downloaded → Report Type Sale Bill → Import the file → upload success message → Report Type / Report reset → QA_ID_Export_01 listed under Sale Bill',
  { tag: ['@FE_ID_010', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_010', createsData: true });
  const page = app.page;
  await id.enterCompany(app);

  // 1. Manage Template, Sale Bill, QA_ID_Sale_01 (an imported copy of an earlier run is removed first)
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  await id.ensureDesign(app, id.DESIGN);
  await id.deleteDesignIfThere(app, FILE);
  await id.openDesign(app, id.DESIGN);

  // 2. Export > File Name QA_ID_Export_01 > Save; the file is downloaded
  const ex = await ids.exportDesign(app, FILE);
  await app.note(`Downloaded: ${ex.suggested} (${fs.statSync(ex.path).size} bytes)`);
  expect(fs.statSync(ex.path).size, 'the design file is not empty').toBeGreaterThan(0);
  expect(ex.suggested.split('.')[0], 'file name = the name typed').toBe(FILE);
  fs.copyFileSync(ex.path, id.EXPORT_FILE);

  // 3. Report Type = Sale Bill; Import > the exported file
  await ids.reopenSaleBill(app);
  const msg = await id.importDesign(app, ex.path);
  await app.note(`Import message: "${msg}"`);
  await app.screenshot('FE_ID_010_import');
  // TODO live: AlertMsg.Upload text is not in the KB - the check is 'a success/upload message'; tighten to the exact text
  expect(msg, 'the upload success message is shown').toMatch(/success|upload/i);
  expect(await page.locator(id.REPORT_TYPE).inputValue(), 'Report Type is reset').toBe('0');
  expect(await page.locator(id.REPORT).inputValue().catch(() => '0'), 'Report is reset').toMatch(/^(0|-?)$/);

  // 4. The Report list of Sale Bill: the imported design, named as the file before the first '.'
  await id.chooseSaleBill(app);
  expect(await id.reportNames(page), 'the imported design is listed under Sale Bill').toContain(FILE);
  await app.screenshot('FE_ID_010');

  // clean-up: the imported design (a leftover is also removed by the set-up of the next run)
  await id.deleteDesignIfThere(app, FILE);
});
