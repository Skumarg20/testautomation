// FE_ID_010: Export a design to a file and import it back under Sale Bill
// Source: Downloads/invoice_design_2_reviewed.xlsx - reviewer: "Not proper" (no reason given). The steps were checked on the
//   screen: Export opens an 'Export' window (File Name *, Save) and downloads the file; Import is the icon next to Home
//   (file box accepts .mrg). Steps kept as written, with the window names seen on the screen.
// Module: utilities (Invoice Designer)   Priority: p2   Type: Functional
// Preconditions: design QA_ID_Sale_01 exists
// Test data: export file name QA_ID_Export_01
// Expected: Export downloads the design file; Import shows the upload message, resets Report Type / Report, and the imported
//           design is listed under Sale Bill (name = file name before the first '.'). Clean-up: the imported design is deleted.
import * as fs from 'node:fs';
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const FILE = 'QA_ID_Export_01';

test('Export and import a design → Invoice Design → Sale Bill → QA_ID_Sale_01 → Export → File Name QA_ID_Export_01 → Save → file downloaded → Report Type Sale Bill → Import the file → upload message → QA_ID_Export_01 listed under Sale Bill',
  { tag: ['@FE_ID_010', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_010', createsData: true });
  const page = app.page;
  await id.enterCompany(app);

  // 1. Invoice Design > Sale Bill > QA_ID_Sale_01
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  await id.ensureDesign(app, id.DESIGN);
  // set-up: an imported copy of an earlier run is removed first
  await id.deleteDesignIfThere(app, FILE);
  await id.openDesign(app, id.DESIGN);

  // 2. Export > File Name > Save; the file is downloaded
  await page.locator('[id="btn-Export"]').click();
  await app.waitText('File Name');
  await page.locator('ngb-modal-window #txtGroupName').fill(FILE);
  const dl = page.waitForEvent('download', { timeout: 60000 });
  await page.locator('ngb-modal-window #btn-Save').click();
  const download = await dl;
  const saved = app.testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(saved);
  await app.note(`Downloaded: ${download.suggestedFilename()} (${fs.statSync(saved).size} bytes)`);
  expect(fs.statSync(saved).size, 'the design file is not empty').toBeGreaterThan(0);
  expect(download.suggestedFilename().split('.')[0], 'file name = the name typed').toBe(FILE);
  // keep it for FE_ID_011
  fs.copyFileSync(saved, id.EXPORT_FILE);

  // 3. Report Type = Sale Bill; Import > pick the exported file
  await app.goto('/dashboard');
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  const msg = await id.importDesign(app, saved);
  await app.note(`Import message: "${msg}"`);
  await app.screenshot('FE_ID_010_import');
  expect(msg, 'the upload message is shown').not.toBe('');
  expect(await page.locator(id.REPORT_TYPE).inputValue(), 'Report Type is reset').toBe('0');
  expect(await page.locator(id.REPORT).inputValue(), 'Report is reset').toBe('0');

  // 4. The Report list of Sale Bill
  await id.chooseSaleBill(app);
  expect(await id.reportNames(page), 'the imported design is listed under Sale Bill').toContain(FILE);
  await app.screenshot('FE_ID_010');

  // clean-up: the imported design
  await id.deleteDesignIfThere(app, FILE);
});
