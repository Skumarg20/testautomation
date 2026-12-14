// FE_ID_011: Import a design file with no Report Type chosen
// Source: Downloads/invoice_design_2_reviewed.xlsx - reviewer: "Not proper" (no reason given). Steps kept as written; the
//   window names are the ones seen on the screen (Import = icon next to Home, file box accepts .mrg).
// Module: utilities (Invoice Designer)   Priority: p3   Type: Negative / observation
// Preconditions: an exported design file QA_ID_Export_01 (FE_ID_010; exported here when missing)
// Expected: the import with Report Type unselected is refused, or the design lands under a document type; a design stored
//           under no document type (success message but listed nowhere) is a defect. The message is recorded.
import * as fs from 'node:fs';
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const FILE = 'QA_ID_Export_01';

test('Import with no Report Type → Invoice Design → Report Type left at ----Select---- → Import QA_ID_Export_01 → message recorded → design is not stored under no document type',
  { tag: ['@FE_ID_011', '@p3', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_011', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  await id.deleteDesignIfThere(app, FILE);
  if (!fs.existsSync(id.EXPORT_FILE)) {
    // precondition: export QA_ID_Sale_01 as QA_ID_Export_01 (FE_ID_010 step 2)
    await id.ensureDesign(app, id.DESIGN);
    await id.openDesign(app, id.DESIGN);
    await page.locator('[id="btn-Export"]').click();
    await page.locator('ngb-modal-window #txtGroupName').fill(FILE);
    const dl = page.waitForEvent('download', { timeout: 60000 });
    await page.locator('ngb-modal-window #btn-Save').click();
    await (await dl).saveAs(id.EXPORT_FILE);
  }

  // 1. Manage Template with Report Type left at its first (unselected) value
  await app.goto('/dashboard');
  await id.openManageTemplate(app);
  expect(await page.locator(id.REPORT_TYPE).inputValue(), 'Report Type is unselected').toBe('0');

  // 2. Import > QA_ID_Export_01
  const msg = await id.importDesign(app, id.EXPORT_FILE);
  await app.screenshot('FE_ID_011');

  // 3. Message and where the design appears (Sale Bill list)
  await id.chooseSaleBill(app);
  const underSale = (await id.reportNames(page)).includes(FILE);
  await app.note(`Import with no Report Type: message "${msg || '(none)'}"; listed under Sale Bill: ${underSale}`);
  const success = /success|upload/i.test(msg) && !/select|required|please/i.test(msg);
  if (success) expect(underSale, 'a successful import must put the design under a document type (stored under none = defect)').toBe(true);
  await id.deleteDesignIfThere(app, FILE);
});
