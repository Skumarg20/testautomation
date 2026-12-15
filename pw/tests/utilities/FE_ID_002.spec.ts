// FE_ID_002: Create a new Sale Bill invoice design from 'Create New' and open it in Marg Online Designer   (P1, Functional)
// Expected: the Report list always starts with 'Create New'; choosing it opens the name dialog; after Save the Marg Online
//           Designer opens for the new report; after saving in the designer QA_ID_Sale_01 is listed under Sale Bill.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer)
// Company QA GST Chemist (lib/invoiceDesign.ts). A QA_ID_Sale_01 of an earlier run is deleted first so the case starts
// clean (the other FE_ID cases make it again when missing). Selectors from the earlier live draft
// (pw/not_proper_specs/FE_ID_002.spec.ts, 11-Dec-2026).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

test('Create a Sale Bill invoice design → Invoice Design → password → Report Type Sale Bill → Report list starts with Create New → Create New → name QA_ID_Sale_01 → Save → Marg Online Designer opens (Home, Report, Layout, View) → Report > Save → QA_ID_Sale_01 listed under Sale Bill',
  { tag: ['@FE_ID_002', '@p1', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_002', createsData: true });
  const page = app.page;
  await id.enterCompany(app);

  // 1. Utilities & Tools > Invoice Design > password > Manage Template; 2. Report Type = Sale Bill
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  await id.deleteDesignIfThere(app, id.DESIGN);   // set-up: start without QA_ID_Sale_01

  // 3. The Report list: 'Create New' is the first entry
  const names = await id.reportNames(page);
  expect(names.filter((n) => !/^-*\s*select/i.test(n))[0], "'Create New' is the first entry").toBe('Create New');

  // 4. Create New > name dialog > QA_ID_Sale_01 > Save
  await page.locator(id.REPORT).selectOption('-1');
  await expect(page.locator('#txtNamefrom'), 'Create New opens the name dialog').toBeVisible({ timeout: 15000 });
  await page.locator('#txtNamefrom').fill(id.DESIGN);
  await page.locator('ngb-modal-window #btn-Save').click();
  await app.sleep(8);

  // 5. The Marg Online Designer loads (ribbon Home, Report, Layout, View) for the new report
  const fr = await id.designer(page);
  for (const tab of ['home', 'report', 'layout', 'view']) await expect(fr.locator(`a.d-tab[data-tab="${tab}"]`), `ribbon tab ${tab}`).toBeVisible();
  // TODO live: 'Components' is named in the sheet; the live ribbon showed 'Bands' (11-Dec-2026) - check its data-tab
  expect(await page.locator('#rep').getAttribute('src'), 'the designer is opened for the new report').toContain(id.DESIGN);
  await app.screenshot('FE_ID_002_designer');

  // 6. Report > Save; close; Report Type = Sale Bill again; Report list
  await id.saveDesign(app);
  await ids.reopenSaleBill(app);
  const after = await id.reportNames(page);
  expect(after, 'QA_ID_Sale_01 is listed under Sale Bill').toContain(id.DESIGN);
  expect(after.filter((n) => !/^-*\s*select/i.test(n))[0], "'Create New' is still first").toBe('Create New');
  await app.screenshot('FE_ID_002');
});
