// TC_UTIL_113: Print preview of an existing sale bill using the custom template shows the edited field. Print preview   (P2; scenario TD-04)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: backend/knowledge/e2e_specs/template-designer.md (Template Studio, #free-control), lib/invoiceTemplateSteps.ts (billingBill,
//   latestBill, printFromList: Sale Bill list #btn-Print, Print window select#format + Preview, preview text read by pypdf).
// Company: QA GST Billing General (os.COMPANY) instead of the sheet's QA Billing General: the sale bill steps of
//   lib/outstandingSteps (new debtor, QA_Item_Exempt 20 x 50 = 1,000, 0% GST) were verified live there (FE_OS_004); the
//   template screen is the same for all trades (sheet).
// Test data the script makes itself: custom Sale Bill template QA-<ddHHmmss>-Tpl (Full-Page copy, Free column ticked, title
//   QA-<ddHHmmss>-Title), a NEW debtor QA_Party_UTIL_113_<time> and one sale bill of 1,000 (the "existing saved bill").
// The edited title is checked only "if D1 is fixed" (sheet): not asserted (known defect D1 keeps "SALE BILL").
// QUESTION: refs say a Control Room 'Manage Invoice Layout' setting may override the default template (UNVERIFIED); the format
//   preselected in the Print window is asserted to be the custom template, as the sheet expects.
// Destructive: creates the template (deleted at the end) and one sale bill (deleted at the end).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';
import * as os from '../../lib/outstandingSteps';

const M = 'ngb-modal-window';
const FREE = `${M} #free-control`;

async function saleBillTemplates(app: App): Promise<void> {
  await app.click('xpath=(//*[normalize-space(text())="Sale Bill"])[1]', { note: 'Sale Bill' });
  await app.waitText('Template Customize - Sale Bill');
  await app.sleep(4);
}
async function tickSaveAsTemplate(app: App): Promise<void> {
  const tick = app.page.locator(`${M} #savetemplate`);
  if (!(await tick.isChecked().catch(() => false))) {
    await app.page.locator(M).getByText('Save as Template', { exact: true }).click().catch(async () => { await tick.check({ force: true }); });
    await app.sleep(1);
  }
  expect(await tick.isChecked(), '"Save as Template" is ticked').toBe(true);
}

test('Print preview of an existing sale bill using the custom template shows the edited field. Print preview',
  { tag: ['@TC_UTIL_113', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_113', createsData: true });
  const page = app.page;
  const run = tpl.runName('R').slice(2);
  const name = `QA-${run}-Tpl`;
  let party = '';
  let bill: tpl.ListBill = { no: '', text: '', amount: 0 };
  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await id.enterCompany(app, os.COMPANY);   // see the data note at the top
    });

    await test.step('2. Create the custom template as in TC_UTIL_112 (Free column ticked) via Utilities & Tools > Invoice Template > Sale Bill; check its card shows the ✔ default mark', async () => {
      await app.goto('/mb/utillity-menu');
      await app.waitText('Invoice Template');
      await app.click('xpath=(//*[normalize-space(text())="Invoice Template"])[1]', { note: 'Invoice Template' });
      await app.waitText('Template Customize');
      await saleBillTemplates(app);
      await tpl.showMore(app);
      await tpl.customise(app, 'predef', 'Full-Page');
      await page.locator(M).getByText('Item Table', { exact: true }).first().click();
      await app.sleep(1.5);
      if (!(await page.locator(FREE).isChecked())) await page.locator(FREE).check({ force: true });
      expect(await page.locator(FREE).isChecked(), '"Free" is ticked').toBe(true);
      await page.locator(M).getByText('General', { exact: true }).first().click();
      await app.sleep(1);
      await tpl.setTitle(app, `QA-${run}-Title`);
      await tickSaveAsTemplate(app);
      await tpl.saveAs(app, name);
      await saleBillTemplates(app);
      const c = tpl.card(page, 'custom', name);
      expect(await c.count(), `${name} is listed`).toBe(1);
      expect(await c.first().locator('.checkmark').count(), `${name} shows the ✔ default mark`).toBeGreaterThan(0);
    });

    await test.step('3. Open Sale > Bill and open the list of saved bills', async () => {
      // the "existing saved bill": one bill of 1,000 for a new debtor, saved now (the script makes its own data)
      await os.home(app);
      party = await tpl.billingBill(app, 1000, 'QA_Party_UTIL_113');
      await tpl.leavePrint(app);
      bill = await tpl.latestBill(app, party);     // Sale Bill list (Alt+M), the bill's row
      expect(bill.no, 'the saved bill is in the list').toBeTruthy();
      expect(bill.amount, 'bill amount 1,000 (20 x 50, 0% GST)').toBe(1000);
    });

    let preview = '';
    await test.step('4-5. Select an existing saved bill; choose Print and then Preview for that bill (not direct Print)', async () => {
      await tpl.printFromList(app, bill.no);
      expect(await tpl.selectedFormat(page), 'the Print window uses the custom template').toBe(name);
      preview = await tpl.previewSelected(app);
      await app.screenshot('TC_UTIL_113_preview');
    });

    await test.step('6. Read the preview: the item table column headers and the title heading', async () => {
      const flat = tpl.flat(preview);
      await app.note(`Preview text: ${flat.slice(0, 400)}`);
      expect(flat, 'the item table has a "Free" column').toMatch(/\bFree\b/);
      expect(flat, `the preview is bill ${bill.no}`).toContain(bill.no.replace(/^0+/, ''));
      expect(flat, `party ${party}`).toContain(party);
    });

    await test.step('7. Close the preview with Esc; do not modify the bill', async () => {
      await id.closePrint(app);
      const again = await tpl.latestBill(app, party);
      expect(again.no, 'same bill').toBe(bill.no);
      expect(again.amount, 'the bill data (total) is unchanged').toBe(bill.amount);
      expect(again.text, 'the bill row (party, totals) is unchanged').toBe(bill.text);
    });

    await test.step('8. Clean up: hover the QA-... custom card, click Delete, answer Yes. Check another card is the default again.', async () => {
      await os.home(app);
      await tpl.openTemplates(app, 'Sale Bill');
      const c = tpl.card(page, 'custom', name).first();
      await c.hover();
      await app.sleep(0.8);
      await c.locator('button[title="Delete"]').click({ force: true });
      await app.waitText('Are you sure you want to delete the selected Record?');
      await page.locator(`${M} #btnYes`).last().click();
      await app.sleep(4);
      await saleBillTemplates(app);
      await tpl.showMore(app);
      expect(await tpl.card(page, 'custom', name).count(), `${name} is deleted`).toBe(0);
      const def = await tpl.defaultCard(page);
      expect(def, 'another card is the default again').not.toBeNull();
      expect(def!.name, 'the default is not the deleted template').not.toBe(name);
    });

    await test.step('Clean-up (test data): delete the sale bill this test saved', async () => {
      const said = await os.deleteBill(app, bill.no);
      await app.note(`Delete of bill ${bill.no}: ${said}`);
    });
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
  await os.home(app);
});
