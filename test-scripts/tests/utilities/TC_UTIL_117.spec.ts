// TC_UTIL_117: Answering No to the delete confirmation keeps the template.   (P2; scenario TD-08)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: backend/knowledge/e2e_specs/template-designer.md (Delete on hover; Confirmation Yes/No, No = #btnNo) and
//   lib/invoiceTemplateSteps.ts.
// Company: QA Billing General (sheet). Test data the script makes itself: QA-<ddHHmmss>-Tpl-1 (Full-Page copy, the precondition),
//   deleted in the clean-up step (and in `finally` if a step failed first).
// Destructive (creates and deletes one custom template). Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Request } from '@playwright/test';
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

test('Answering No to the delete confirmation keeps the template.',
  { tag: ['@TC_UTIL_117', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_117', createsData: true });
  const page = app.page;
  const name = `QA-${tpl.runName('R').slice(2)}-Tpl-1`;
  const deletes: string[] = [];
  const watch = (r: Request) => { if (/printtemplate\/deletetemplate/i.test(r.url())) deletes.push(r.url()); };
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
      // precondition: QA-<run_id>-Tpl-1 exists (made as in TC_UTIL_111)
      await tpl.showMore(app);
      await tpl.customise(app, 'predef', 'Full-Page');
      const tick = page.locator(`${M} #savetemplate`);
      if (!(await tick.isChecked().catch(() => false))) {
        await page.locator(M).getByText('Save as Template', { exact: true }).click().catch(async () => { await tick.check({ force: true }); });
      }
      await tpl.saveAs(app, name);
      await saleBill(app);
      expect(await tpl.card(page, 'custom', name).count(), `precondition: ${name} exists`).toBe(1);
    });
    await test.step('5. Hover over the QA-<run_id>-Tpl-1 card and click "Delete"', async () => {
      page.context().on('request', watch);
      const c = tpl.card(page, 'custom', name).first();
      await c.hover();
      await app.sleep(0.8);
      await c.locator('button[title="Delete"]').click({ force: true });
      await app.waitText('Are you sure you want to delete the selected Record?');
    });
    await test.step('6. In the "Confirmation" dialog click "No"', async () => {
      await page.locator(`${M} #btnNo`).last().click();
      await app.sleep(2);
      await expect(page.getByText('Are you sure you want to delete the selected Record?'), 'the Confirmation dialog closes').toBeHidden();
    });
    await test.step('7. Click "Sale Bill" again to refresh', async () => {
      await saleBill(app);
      page.context().off('request', watch);
      await app.screenshot('TC_UTIL_117_kept');
      expect(await tpl.card(page, 'custom', name).count(), `${name} is still listed under "Custom Template"`).toBe(1);
      expect(deletes, 'nothing is deleted (no deletetemplate call)').toEqual([]);
    });
    await test.step('8. Clean up: hover the QA-... custom card, click Delete, answer Yes.', async () => {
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
    page.context().off('request', watch);
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
  await id.toDashboard(page);
});
