// FE_ID_045: Billing [General]: predefined design has 'DL No.' switched off   (P3, Functional)
// Expected: Billing: DL No. is off and not printed; Supermarket/Grocery: not forced.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Companies QA GST Billing General and QA GST Grocery; the first predefined Sale Bill design. 'Not printed': the editor
// preview (the design as it prints) has no 'DL No' text. 'Not forced' in Grocery: the DL No. setting is not locked off
// (the tick can be set) - nothing is saved.
// TODO live: the DL No. tick is looked up by its label 'DL No' in the editor (Company tab assumed: '#company').
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

test("DL No. by trade → QA GST Billing General → Invoice Template → Sale Bill → pencil on a predefined design → DL No. off, not in the preview → QA GST Grocery → same design → DL No. not forced off",
  { tag: ['@FE_ID_045', '@p3', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_045', createsData: false });
  const page = app.page;
  const dlTick = () => page.locator('xpath=//ngb-modal-window//*[contains(normalize-space(.),"DL No") and not(*)]/ancestor::*[.//input[@type="checkbox"]][1]//input[@type="checkbox"]').first();

  // 1. Billing: DL No. off and not printed
  await id.enterCompany(app, 'QA GST Billing General');
  await id.openSaleBillTemplates(app);
  const card = await ids.editPredefined(app);
  await ids.editorTab(app, '#company');
  await expect(dlTick(), 'Billing: DL No. is off').not.toBeChecked();
  expect(await ids.editorPreview(page), 'Billing: DL No. is not printed').not.toMatch(/D\.?L\.?\s*No/i);
  await app.screenshot('FE_ID_045_billing');
  await id.closeEditor(app);

  // 2. Grocery: not forced
  await id.enterCompany(app, 'QA GST Grocery');
  await id.openSaleBillTemplates(app);
  await ids.editPredefined(app, card).catch(async () => ids.editPredefined(app));
  await ids.editorTab(app, '#company');
  const t = dlTick();
  const was = await t.isChecked();
  if (!was) await t.click({ force: true });
  await app.sleep(1);
  await app.note(`Grocery: DL No. was ${was ? 'on' : 'off'}; can be switched on: ${await t.isChecked()}`);
  await app.screenshot('FE_ID_045_grocery');
  await expect(t, 'Grocery: DL No. is not forced off').toBeChecked();
  await id.closeEditor(app);
});
