// TC_UTIL_114: Delete the custom template with Yes in the confirmation; it is gone from the list.   (P2; scenario TD-05)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: backend/knowledge/e2e_specs/template-designer.md (live 2026-10-09/10: Delete/Export show only on hover; "Are you sure you
//   want to delete the selected Record?" Yes/No) and lib/invoiceTemplateSteps.ts (cards, button[title="Delete"], #btnYes).
// Company: QA Billing General (sheet). Test data the script makes itself: QA-<ddHHmmss>-Tpl-1 (Full-Page copy, the precondition
//   "as in TC_UTIL_111"); the test deletes it (and `finally` deletes it if a step failed first).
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

test('Delete the custom template with Yes in the confirmation; it is gone from the list.',
  { tag: ['@TC_UTIL_114', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_114', createsData: true });
  const page = app.page;
  const name = `QA-${tpl.runName('R').slice(2)}-Tpl-1`;
  let predefBefore: string[] = [];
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
      await tpl.showMore(app);
      predefBefore = await tpl.names(page, 'predef');
      // precondition: QA-<run_id>-Tpl-1 made as in TC_UTIL_111
      await tpl.customise(app, 'predef', 'Full-Page');
      await tickSaveAsTemplate(app);
      await tpl.saveAs(app, name);
      await saleBill(app);
      expect(await tpl.card(page, 'custom', name).count(), `precondition: ${name} exists`).toBe(1);
    });
    await test.step('5. Hover the mouse over the QA-<run_id>-Tpl-1 card under "Custom Template" (Delete and Export appear only on hover)', async () => {
      const c = tpl.card(page, 'custom', name).first();
      await c.hover();
      await app.sleep(0.8);
      await expect(c.locator('button[title="Delete"]'), 'Delete shows on hover').toBeVisible();
    });
    await test.step('6. Click "Delete" (icon with title "Delete")', async () => {
      await tpl.card(page, 'custom', name).first().locator('button[title="Delete"]').click({ force: true });
      await app.waitText('Confirmation');
    });
    await test.step('7. In the "Confirmation" dialog read the message and click "Yes"', async () => {
      const dlg = page.locator(`${M}:visible`).last();
      await expect(dlg, 'Confirmation message').toContainText('Are you sure you want to delete the selected Record?');
      await expect(dlg.locator('#btnYes'), 'Yes button').toBeVisible();
      await expect(dlg.locator('#btnNo'), 'No button').toBeVisible();
      await dlg.locator('#btnYes').click();
      await app.sleep(4);
    });
    await test.step('8. Click "Sale Bill" again to refresh the list', async () => {
      await saleBill(app);
      await tpl.showMore(app);
      await app.screenshot('TC_UTIL_114_after');
      expect(await tpl.card(page, 'custom', name).count(), `${name} is gone from "Custom Template"`).toBe(0);
      expect(await tpl.names(page, 'predef'), 'Predefined cards are unchanged').toEqual(predefBefore);
    });
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
  await id.toDashboard(page);
});
