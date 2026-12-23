// TC_UTIL_111: Create a custom template as a copy of a built-in one, named QA-<run_id>-...; it appears in the list.   (P2; scenario TD-02)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: backend/knowledge/e2e_specs/template-designer.md (live 2026-10-09/10) and lib/invoiceTemplateSteps.ts / lib/invoiceDesign.ts
//   (Template Studio: tick #savetemplate 'Save as Template', name input[formcontrolname="name"], Save, toast
//   'Template Saved Successfully'; custom card Delete/Export only on hover; Confirmation #btnYes / #btnNo).
// Company: QA Billing General (sheet). Test data the script makes itself: custom Sale Bill template QA-<ddHHmmss>-Tpl-1 (copy of
//   Full-Page, nothing changed), deleted at the end (step 12, and again in `finally` if a step failed).
// QUESTION: the sheet's note (NEEDS DECISION 1) says saving a custom template makes it the Sale Bill default (✔) - it is a note,
//   not an expected result, so it is recorded in the log only; the card is deleted at the end either way.
// Destructive (creates and deletes one custom template). Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const COMPANY = 'QA Billing General';
const M = 'ngb-modal-window';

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

test('Create a custom template as a copy of a built-in one, named QA-<run_id>-...; it appears in the list.',
  { tag: ['@TC_UTIL_111', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_111', createsData: true });
  const page = app.page;
  const name = `QA-${tpl.runName('R').slice(2)}-Tpl-1`;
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
    });
    await test.step('5. Click "Show More" under "Predefined Template" so all built-in cards are listed', async () => {
      expect(await tpl.showMore(app), '"Show More" is offered').toBe(true);
    });
    await test.step('6. On the "Full-Page" card click "Customise"; the "Template Studio" dialog opens', async () => {
      await tpl.customise(app, 'predef', 'Full-Page');
    });
    await test.step('7. Do not change any field', async () => {
      await app.note('no field changed');
    });
    await test.step('8. Tick the "Save as Template" checkbox at the bottom of the dialog', async () => {
      await tickSaveAsTemplate(app);
    });
    const said = tpl.watchMessages(app);
    await test.step('9-10. In the template name box next to it type QA-<run_id>-Tpl-1; click "Save"', async () => {
      await tpl.saveAs(app, name);       // types the name, Save, waits for 'Template Saved Successfully' and the dialog closing
      expect(await said(), 'toast "Template Saved Successfully"').toMatch(/Template Saved Successfully/i);
      await expect(page.locator(tpl.TITLE), 'the Template Studio dialog closes').toBeHidden();
    });
    await test.step('11. Back on Template Customize, click "Sale Bill" again to refresh and look at "Custom Template"', async () => {
      await saleBill(app);
      await app.screenshot('TC_UTIL_111_custom');
      const c = tpl.card(page, 'custom', name);
      expect(await c.count(), `a card named ${name} under "Custom Template"`).toBe(1);
      await expect(c.first().locator('a[title="Customise"]'), 'the card has "Customise"').toHaveCount(1);
      await c.first().hover();
      await app.sleep(0.8);
      await expect(c.first().locator('button[title="Delete"]'), 'on hover: Delete').toBeVisible();
      await expect(c.first().locator('[title="Export"]').first(), 'on hover: Export').toBeVisible();
      const def = await tpl.defaultCard(page);
      await app.note(`NEEDS DECISION 1 (sheet note): default card after the save = ${def ? def.name : '(none marked)'}`);
    });
    await test.step('12. Clean up: hover the QA-... custom card, click Delete, answer Yes.', async () => {
      const c = tpl.card(page, 'custom', name).first();
      await c.hover();
      await app.sleep(0.8);
      await c.locator('button[title="Delete"]').click({ force: true });
      await app.waitText('Are you sure you want to delete the selected Record?');
      await page.locator(`${M} #btnYes`).last().click();
      await app.sleep(4);
      await saleBill(app);
      expect(await tpl.card(page, 'custom', name).count(), `${name} is deleted`).toBe(0);
    });
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
  await id.toDashboard(page);
});
