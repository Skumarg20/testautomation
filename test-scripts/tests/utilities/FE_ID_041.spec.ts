// FE_ID_041: Export a custom HTML design as .mrg and import it into another QA company   (P2, Integration; CONFLICT)
// Expected: Export downloads a .mrg; import stores it (ReportTemplate/PrintTemplate/ManageAttachMent + audit). Per KB the
//           client success check never matches, so the screen may show no message/reload - the design should be present
//           after a refresh with the same layout.
// CONFLICT (Summary sheet): careportal:307696 describes the import as working normally (message + reload); KB D3 says the
//   success branch never runs. This spec RECORDS the message / reload and asserts only what both agree on: after a
//   page refresh the design is listed in QA Grocery with the same layout (same title text).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Companies: QA GST Billing General (custom design QA_ID_FullPage_Copy2, made from the first predefined card with title
// 'QA Tax Invoice' when missing) and QA Grocery (import target; an imported copy of an earlier run is deleted first).
// TODO live: the card's Export icon (title="Export") opens the same SaveAs window as Manage Template (File Name
// #txtGroupName, Save #btn-Save) - assumed; the Import control of /print-template is the hidden input#fileType.
import * as fs from 'node:fs';
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const NAME = 'QA_ID_FullPage_Copy2';
const TITLE = 'QA Tax Invoice';

test('Custom design .mrg to another company → QA GST Billing General → Invoice Template → Sale Bill → Export on QA_ID_FullPage_Copy2 → .mrg downloaded → QA Grocery → Invoice Template → Sale Bill → Import the .mrg → message/reload recorded → refresh → design listed with the same layout',
  { tag: ['@FE_ID_041', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_041', createsData: true });
  const page = app.page;

  // 1. Export from QA GST Billing General
  await id.enterCompany(app, 'QA GST Billing General');
  await id.openSaleBillTemplates(app);
  await ids.ensureCustom(app, NAME, { title: TITLE });
  const card = id.customCard(page, NAME).first();
  await card.hover();
  await card.locator('[title="Export"]').click({ force: true });
  await app.waitText('File Name');
  await page.locator('ngb-modal-window #txtGroupName').fill(NAME);
  const dl = page.waitForEvent('download', { timeout: 60000 });
  await page.locator('ngb-modal-window #btn-Save').click();
  const download = await dl;
  const file = app.testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(file);
  await app.note(`Exported ${download.suggestedFilename()} (${fs.statSync(file).size} bytes)`);
  expect(download.suggestedFilename(), 'a .mrg is downloaded').toMatch(/\.mrg$/i);

  // 2. QA Grocery: Invoice Template > Sale Bill > Import
  await id.enterCompany(app, 'QA Grocery');
  await id.openSaleBillTemplates(app);
  await id.deleteCustomCards(app, NAME);
  const before = await id.customNames(page);
  const msg = await id.importDesign(app, file);
  await app.sleep(3);
  const reloadedAtOnce = (await id.customNames(page)).includes(NAME);
  await app.note(`OBSERVATION import: message "${msg || '(none)'}"; listed without a refresh: ${reloadedAtOnce} (KB D3: no message/reload expected)`);
  await app.screenshot('FE_ID_041_import');

  // 3. Refresh; the design is present with the same layout
  await app.goto('/dashboard');
  await id.openSaleBillTemplates(app);
  const after = await id.customNames(page);
  expect(after, 'the imported design is listed after a refresh').toContain(NAME);
  expect(after.length, 'one design was added').toBe(before.length + 1);
  await ids.editCustom(app, NAME);
  await expect(page.locator(ids.TITLE), 'same layout: the title text came along').toHaveValue(new RegExp(`^${TITLE}$`, 'i'));
  await app.screenshot('FE_ID_041');
  await id.closeEditor(app);
});
