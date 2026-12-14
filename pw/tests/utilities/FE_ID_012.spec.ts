// FE_ID_012: Delete a design with confirmation; No keeps it, Yes removes it from the list
// Source: Downloads/invoice_design_2_reviewed.xlsx (reviewer: "No change - same as Steps")
// Module: utilities (Invoice Designer)   Priority: p2   Type: Functional
// Preconditions: design QA_ID_Del_01 (not default) under Sale Bill (made by the set-up below when missing)
// Expected: 'Are you sure you want to delete ?' is shown; No keeps the design; Yes removes it from the Report list
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const NAME = 'QA_ID_Del_01';

test('Delete a design with confirmation → Invoice Design → Sale Bill → QA_ID_Del_01 → Delete → No → still listed → Delete → Yes → not listed',
  { tag: ['@FE_ID_012', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_012', createsData: true });
  const page = app.page;
  await id.enterCompany(app);

  // 1. Invoice Design, Sale Bill, Report = QA_ID_Del_01
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  await id.ensureDesign(app, NAME);               // precondition
  await id.openDesign(app, NAME);

  // 2. Delete > No; reopen the Report list
  await page.locator('[id="btn-Delete"]').click();
  await app.waitText('Are you sure you want to delete');
  await app.screenshot('FE_ID_012_confirm');
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(2);
  await app.goto('/dashboard');
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  expect(await id.reportNames(page), 'No keeps the design').toContain(NAME);

  // 3. Select it again; Delete > Yes; reopen the Report list
  await id.openDesign(app, NAME);
  await page.locator('[id="btn-Delete"]').click();
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(4);
  await app.goto('/dashboard');
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  expect(await id.reportNames(page), 'Yes removes the design').not.toContain(NAME);
  await app.screenshot('FE_ID_012');
});
