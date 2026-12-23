// TC_UTIL_112: Edit the custom template: change a field (e.g. title text) and rename it; the list shows the new name.   (P2; scenario TD-03)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: backend/knowledge/e2e_specs/template-designer.md (live 2026-10-09/10: Template Studio tabs General / Company / Party /
//   Item Table / Footer; field check boxes `<field>-control`, e.g. #free-control; live preview under the form) and
//   lib/invoiceTemplateSteps.ts (Title Text input[name="myTitle"], name box, Save, toast).
// Company: QA Billing General (sheet). Test data the script makes itself: QA-<ddHHmmss>-Tpl-1 (copy of Full-Page, the
//   precondition "as in TC_UTIL_111"), renamed to QA-<ddHHmmss>-Tpl-2 with Title Text QA-<ddHHmmss>-Title; both names are
//   deleted at the end.
// "The preview shows a Free column": the number of elements reading exactly "Free" in the dialog goes up by one when the box is
//   ticked (the preview's column header); the reopened template must show the same number.
// Known defect D1 (sheet): Title Text comes back as "SALE BILL" - the sheet's value QA-<run_id>-Title is asserted, so the test
//   fails while D1 is open.
// Destructive (creates and deletes custom templates). Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const COMPANY = 'QA Billing General';
const M = 'ngb-modal-window';
const FREE = `${M} #free-control`;

async function utilities(app: App): Promise<void> {
  await app.goto('/mb/utillity-menu');
  await app.waitText('Invoice Template');
  await app.sleep(2);
}
async function invoiceTemplate(app: App): Promise<void> {
  await app.click('xpath=(//*[normalize-space(text())="Invoice Template"])[1]', { note: 'Invoice Template' });
  await app.waitText('Template Customize');
  expect(app.page.url(), 'URL /print-template').toContain('/print-template');
}
async function saleBill(app: App): Promise<void> {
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
async function studioTab(app: App, tab: string): Promise<void> {
  await app.page.locator(M).getByText(tab, { exact: true }).first().click();
  await app.sleep(1.5);
}
const freeTexts = (app: App) => app.page.locator(M).getByText('Free', { exact: true }).count();

test('Edit the custom template: change a field (e.g. title text) and rename it; the list shows the new name.',
  { tag: ['@TC_UTIL_112', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_112', createsData: true });
  const page = app.page;
  const run = tpl.runName('R').slice(2);
  const tpl1 = `QA-${run}-Tpl-1`;
  const tpl2 = `QA-${run}-Tpl-2`;
  const title = `QA-${run}-Title`;
  let freeWithColumn = -1;
  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await id.enterCompany(app, COMPANY);
    });
    await test.step('2. Click the "Utilities & Tools" icon in the left menu', async () => {
      await utilities(app);
    });
    await test.step('3. Click "Invoice Template" (Template Management group); the "Template Customize" screen opens (URL /print-template)', async () => {
      await invoiceTemplate(app);
    });
    await test.step('4. In the voucher-type list on the left click "Sale Bill"', async () => {
      await saleBill(app);
      // precondition: QA-<run_id>-Tpl-1 made as in TC_UTIL_111 (Full-Page copy, nothing changed)
      await tpl.showMore(app);
      await tpl.customise(app, 'predef', 'Full-Page');
      await tickSaveAsTemplate(app);
      await tpl.saveAs(app, tpl1);
      await saleBill(app);
      expect(await tpl.card(page, 'custom', tpl1).count(), `precondition: ${tpl1} exists`).toBe(1);
    });
    await test.step('5. On the QA-<run_id>-Tpl-1 card under "Custom Template" click "Customise"', async () => {
      await tpl.customise(app, 'custom', tpl1);
    });
    await test.step('6. Open the "Item Table" tab and tick the "Free" column checkbox; the live preview now shows a "Free" column', async () => {
      await studioTab(app, 'Item Table');
      const before = await freeTexts(app);
      if (!(await page.locator(FREE).isChecked())) await page.locator(FREE).check({ force: true });
      await app.sleep(2);
      expect(await page.locator(FREE).isChecked(), '"Free" is ticked').toBe(true);
      freeWithColumn = await freeTexts(app);
      expect(freeWithColumn, 'the live preview now shows a "Free" column header').toBeGreaterThan(before);
    });
    await test.step('7. Open the "General" tab, select all text in "Title Text", type QA-<run_id>-Title and press Tab', async () => {
      await studioTab(app, 'General');
      await tpl.setTitle(app, title);
      expect(await page.locator(tpl.TITLE).inputValue(), 'Title Text typed').toBe(title);
    });
    await test.step('8. Tick the "Save as Template" checkbox at the bottom of the dialog', async () => {
      await tickSaveAsTemplate(app);
    });
    const said = tpl.watchMessages(app);
    await test.step('9-10. In the template name box next to it type QA-<run_id>-Tpl-2 (the new name); click "Save"', async () => {
      await tpl.saveAs(app, tpl2);
      expect(await said(), 'toast "Template Saved Successfully"').toMatch(/Template Saved Successfully/i);
    });
    await test.step('11. Click "Sale Bill" again and look at "Custom Template"', async () => {
      await saleBill(app);
      await app.screenshot('TC_UTIL_112_custom');
      expect(await tpl.card(page, 'custom', tpl2).count(), `${tpl2} is listed`).toBe(1);
      expect(await tpl.card(page, 'custom', tpl1).count(), `${tpl1} is no longer listed (renamed, not copied)`).toBe(0);
    });
    await test.step('12. Click "Customise" on QA-<run_id>-Tpl-2 and look at the Item Table "Free" checkbox and the General "Title Text"', async () => {
      await tpl.customise(app, 'custom', tpl2);
      await studioTab(app, 'Item Table');
      expect(await page.locator(FREE).isChecked(), 'reopened template: "Free" is ticked').toBe(true);
      expect(await freeTexts(app), 'reopened template: the preview shows a "Free" column header').toBe(freeWithColumn);
      await studioTab(app, 'General');
      // known defect D1: comes back as "SALE BILL"
      expect(await page.locator(tpl.TITLE).inputValue(), `reopened template: Title Text shows ${title}`).toBe(title);
    });
    await test.step('13. Close the dialog; Clean up: hover the QA-... custom card, click Delete, answer Yes.', async () => {
      await id.closeEditor(app);
      const c = tpl.card(page, 'custom', tpl2).first();
      await c.hover();
      await app.sleep(0.8);
      await c.locator('button[title="Delete"]').click({ force: true });
      await app.waitText('Are you sure you want to delete the selected Record?');
      await page.locator(`${M} #btnYes`).last().click();
      await app.sleep(4);
      await saleBill(app);
      expect(await tpl.card(page, 'custom', tpl2).count(), `${tpl2} is deleted`).toBe(0);
    });
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', tpl2);
    await tpl.dropCustom(page, 'Sale Bill', tpl1);
  }
  await id.toDashboard(page);
});
