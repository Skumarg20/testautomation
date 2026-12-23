// FE_ID_019: Save with an empty template name is refused with 'Template Name Required'   (P2, Negative)
// Expected: warning 'Template Name Required'; nothing is saved and the editor stays open.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist; custom Sale Bill design QA_ID_Name_01 (made from the first predefined card when missing).
// A setting is changed first (Title Text 'QA x'), otherwise 'No changes to save' comes first.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const NAME = 'QA_ID_Name_01';

test('Empty template name is refused → Invoice Template → Sale Bill → pencil on a custom design → Title Text QA x → clear the name → Save → Template Name Required → editor stays open, nothing saved',
  { tag: ['@FE_ID_019', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_019', createsData: true });
  const page = app.page;
  await id.enterCompany(app);

  // 1. Invoice Template > Sale Bill; pencil on a custom design
  await id.openSaleBillTemplates(app);
  await ids.ensureCustom(app, NAME);
  const before = await id.customNames(page);
  await ids.editCustom(app, NAME);
  const oldTitle = await page.locator(ids.TITLE).inputValue();

  // 2. Change a setting: Title Text 'QA x'
  await ids.setTitle(app, 'QA x');

  // 3. Clear the name; Save
  const box = page.locator(ids.NAME_BOX);
  await box.fill('');
  await box.press('Tab');
  await app.sleep(1);
  const save = ids.saveButton(page);
  if (await save.isDisabled().catch(() => false)) {
    // TODO live: Save may stay disabled until 'Save as Template' is ticked (seen 11-Dec-2026 in saveTemplateAs)
    await page.locator('ngb-modal-window').getByText('Save as Template', { exact: true }).click().catch(() => undefined);
  }
  await save.click({ timeout: 30000 });
  await app.waitText('Template Name Required');
  await app.screenshot('FE_ID_019');
  await expect(page.locator(ids.TITLE), 'the editor stays open').toBeVisible();

  // nothing is saved: leave without saving; the card list and the old title are unchanged
  await id.closeEditor(app);
  await app.goto('/dashboard');
  await id.openSaleBillTemplates(app);
  expect(await id.customNames(page), 'no card was added or renamed').toEqual(before);
  await ids.editCustom(app, NAME);
  await expect(page.locator(ids.TITLE), 'the title was not saved').toHaveValue(oldTitle);
  await id.closeEditor(app);
});
