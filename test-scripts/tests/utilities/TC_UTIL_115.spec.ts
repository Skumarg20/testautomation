// TC_UTIL_115: Saving a template with an empty name is refused. UNVERIFIED (name required implied by CheckDuplicate).   (P2; scenario TD-06)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: backend/knowledge/e2e_specs/template-designer.md (live 2026-10-09/10: an empty name gets the toast "Template Name
//   Required" and the dialog stays open) and lib/invoiceDesign.ts (Save = ngb-modal-window .save-temp button 'Save', closeEditor).
// Company: QA Billing General (sheet). Test data: none is saved. If the app saved a card anyway, nothing can be told apart by name;
//   the count of custom cards before/after proves "no new card".
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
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
async function saleBill(app: App): Promise<void> {
  await app.click('xpath=(//*[normalize-space(text())="Sale Bill"])[1]', { note: 'Sale Bill' });
  await app.waitText('Template Customize - Sale Bill');
  await app.sleep(4);
}

test('Saving a template with an empty name is refused. UNVERIFIED (name required implied by CheckDuplicate).',
  { tag: ['@TC_UTIL_115', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_115', createsData: false });
  const page = app.page;
  let customBefore = -1;
  let said: () => Promise<string> = async () => '';
  await test.step('1. Log in and open company QA Billing General', async () => {
    await id.enterCompany(app, COMPANY);
  });
  await test.step('2. Click the "Utilities & Tools" icon in the left menu', async () => {
    await utilities(app);
  });
  await test.step('3. Click "Invoice Template" (Template Management group); the "Template Customize" screen opens (URL /print-template)', async () => {
    await app.click('xpath=(//*[normalize-space(text())="Invoice Template"])[1]', { note: 'Invoice Template' });
    await app.waitText('Template Customize');
    expect(page.url(), 'URL /print-template').toContain('/print-template');
  });
  await test.step('4. In the voucher-type list on the left click "Sale Bill"', async () => {
    await saleBill(app);
    customBefore = (await tpl.names(page, 'custom')).length;
  });
  await test.step('5. Click "Show More" under "Predefined Template" so all built-in cards are listed', async () => {
    expect(await tpl.showMore(app), '"Show More" is offered').toBe(true);
  });
  await test.step('6. On the "Full-Page" card click "Customise"; the "Template Studio" dialog opens', async () => {
    await tpl.customise(app, 'predef', 'Full-Page');
  });
  await test.step('7. Tick the "Save as Template" checkbox', async () => {
    const tick = page.locator(`${M} #savetemplate`);
    if (!(await tick.isChecked().catch(() => false))) {
      await page.locator(M).getByText('Save as Template', { exact: true }).click().catch(async () => { await tick.check({ force: true }); });
      await app.sleep(1);
    }
    expect(await tick.isChecked(), '"Save as Template" is ticked').toBe(true);
  });
  await test.step('8. Leave the template name box empty', async () => {
    await page.locator(tpl.NAME_BOX).fill('');
    expect(await page.locator(tpl.NAME_BOX).inputValue(), 'name box empty').toBe('');
  });
  await test.step('9. Click "Save"', async () => {
    said = tpl.watchMessages(app);
    await page.locator(`${M} .save-temp button`, { hasText: 'Save' }).click({ timeout: 90000, noWaitAfter: true });
    await app.sleep(4);
    await app.screenshot('TC_UTIL_115_saved_empty');
    expect(await said(), 'toast "Template Name Required"').toMatch(/Template Name Required/i);
    await expect(page.locator(tpl.TITLE), 'the Template Studio dialog stays open').toBeVisible();
  });
  await test.step('10. Close the dialog with its Close (X) button', async () => {
    await id.closeEditor(app);
    await saleBill(app);
    expect((await tpl.names(page, 'custom')).length, 'no new card is added under "Custom Template"').toBe(customBefore);
    expect(await said(), 'nothing was saved').not.toMatch(/Template Saved Successfully/i);
  });
  await id.toDashboard(page);
});
