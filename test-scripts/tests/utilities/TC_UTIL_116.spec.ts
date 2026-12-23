// TC_UTIL_116: Saving a template with a name that already exists for the same report type is refused.   (P2; scenario TD-07)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: backend/knowledge/e2e_specs/template-designer.md and lib/invoiceTemplateSteps.ts / lib/invoiceDesign.ts.
// Company: QA Billing General (sheet). Test data the script makes itself: QA-<ddHHmmss>-Tpl-1 with Title Text QA-<ddHHmmss>-First
//   (the precondition, a Full-Page copy); every card with that name is deleted at the end.
// QUESTION: tests/utilities/FE_IT_018 (sheet "Invoice Template", Verified in App: Conflict) reads in code that validateBeforeSave
//   always returns true, so a duplicate name is ACCEPTED and two cards are listed; template-designer.md O2 saw a second card once.
//   The sheet's expected result (refused, one card, title still First) is asserted.
// QUESTION: the refusal message text is UNVERIFIED (sheet refs): the refusal is proven by "no 'Template Saved Successfully'"
//   and the card count / title, not by a wording.
// Known defect D1 (TC_UTIL_112): a saved Title Text may come back as "SALE BILL"; the sheet's value is asserted.
// Destructive (creates and deletes custom templates). Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const COMPANY = 'QA Billing General';
const M = 'ngb-modal-window';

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

test('Saving a template with a name that already exists for the same report type is refused.',
  { tag: ['@TC_UTIL_116', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_116', createsData: true });
  const page = app.page;
  const run = tpl.runName('R').slice(2);
  const name = `QA-${run}-Tpl-1`;
  const first = `QA-${run}-First`;
  const second = `QA-${run}-Second`;
  let said: () => Promise<string> = async () => '';
  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await id.enterCompany(app, COMPANY);
    });
    await test.step('2. Click the "Utilities & Tools" icon in the left menu', async () => {
      await app.goto('/mb/utillity-menu');
      await app.waitText('Invoice Template');
      await app.sleep(2);
    });
    await test.step('3. Click "Invoice Template" (Template Management group); the "Template Customize" screen opens (URL /print-template)', async () => {
      await app.click('xpath=(//*[normalize-space(text())="Invoice Template"])[1]', { note: 'Invoice Template' });
      await app.waitText('Template Customize');
      expect(page.url(), 'URL /print-template').toContain('/print-template');
    });
    await test.step('4. In the voucher-type list on the left click "Sale Bill"', async () => {
      await saleBill(app);
      // precondition: QA-<run_id>-Tpl-1 saved with Title Text QA-<run_id>-First
      await tpl.showMore(app);
      await tpl.customise(app, 'predef', 'Full-Page');
      await tpl.setTitle(app, first);
      await tickSaveAsTemplate(app);
      await tpl.saveAs(app, name);
      await saleBill(app);
      expect(await tpl.card(page, 'custom', name).count(), `precondition: ${name} exists`).toBe(1);
    });
    await test.step('5. Click "Show More" under "Predefined Template" so all built-in cards are listed', async () => {
      await tpl.showMore(app);
      expect(await tpl.card(page, 'predef', 'Full-Page').count(), 'Full-Page is listed').toBeGreaterThan(0);
    });
    await test.step('6. On the "Full-Page" card click "Customise"; the "Template Studio" dialog opens', async () => {
      await tpl.customise(app, 'predef', 'Full-Page');
    });
    await test.step('7. On the "General" tab set "Title Text" to QA-<run_id>-Second', async () => {
      await page.locator(M).getByText('General', { exact: true }).first().click();
      await app.sleep(1);
      await tpl.setTitle(app, second);
    });
    await test.step('8. Tick the "Save as Template" checkbox at the bottom of the dialog', async () => {
      await tickSaveAsTemplate(app);
    });
    await test.step('9-10. In the template name box next to it type QA-<run_id>-Tpl-1 (same name as the existing one); click "Save"', async () => {
      said = tpl.watchMessages(app);
      await id.saveTemplateAs(app, name);
      await app.sleep(6);
    });
    await test.step('11. Note any toast message', async () => {
      const msgs = await said();
      await app.note(`Messages after the duplicate save: ${msgs || '(none)'}`);
      await app.screenshot('TC_UTIL_116_duplicate');
      expect(msgs, 'the second save is refused (duplicate name for the same report type)').not.toMatch(/Template Saved Successfully/i);
      if (await page.locator(tpl.TITLE).isVisible().catch(() => false)) await id.closeEditor(app);
    });
    await test.step('12. Click "Sale Bill" again and count the cards named QA-<run_id>-Tpl-1', async () => {
      await saleBill(app);
      expect(await tpl.card(page, 'custom', name).count(), `exactly one ${name} card under "Custom Template"`).toBe(1);
    });
    await test.step('13. Click "Customise" on it and read "Title Text" on the General tab', async () => {
      await tpl.customise(app, 'custom', name);
      await page.locator(M).getByText('General', { exact: true }).first().click();
      await app.sleep(1);
      expect(await page.locator(tpl.TITLE).inputValue(), `Title Text is still ${first} (not silently overwritten)`).toBe(first);
    });
    await test.step('14. Close; Clean up: hover the QA-... custom card, click Delete, answer Yes.', async () => {
      await id.closeEditor(app);
      const c = tpl.card(page, 'custom', name).first();
      await c.hover();
      await app.sleep(0.8);
      await c.locator('button[title="Delete"]').click({ force: true });
      await app.waitText('Are you sure you want to delete the selected Record?');
      await page.locator(`${M} #btnYes`).last().click();
      await app.sleep(4);
    });
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
  await id.toDashboard(page);
});
