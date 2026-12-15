// FE_IT_017: Saving a template with an empty name is refused   (P2, Negative)
// Expected: message 'Template Name Required'; nothing saved.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; Customise on the predefined 'Chemist Billing'; one change (title text). Code:
// design-one.component.ts:1490-1538 (name != ''), AlertMsg.InvaildTpName 'Template Name Required'.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Empty template name is refused → Invoice Template → Sale Bill → Chemist Billing → Customise → Title QA EMPTY NAME → clear the name → Save → Template Name Required → nothing saved',
  { tag: ['@FE_IT_017', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_017', createsData: false });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  await tpl.openTemplates(app, 'Sale Bill');
  const before = await tpl.names(page, 'custom');
  await tpl.customise(app, 'predef', 'Chemist Billing');
  // 1. A change
  await tpl.setTitle(app, 'QA EMPTY NAME');
  // 2. Clear the name
  const box = page.locator(tpl.NAME_BOX);
  await box.fill('');
  await box.press('Tab');
  await app.sleep(1);
  // 3. Save (Save is enabled by the 'Save as Template' tick when disabled - as id.saveTemplateAs does)
  const saveBtn = page.locator('ngb-modal-window .save-temp button', { hasText: 'Save' });
  if (await saveBtn.isDisabled().catch(() => false)) {
    await page.locator('ngb-modal-window').getByText('Save as Template', { exact: true }).click().catch(() => undefined);
    await app.sleep(1);
  }
  await saveBtn.click({ timeout: 30000 });
  await app.assertText('Template Name Required');
  await app.screenshot('FE_IT_017');
  // nothing saved
  await expect(page.locator(tpl.TITLE), 'the editor stays open').toBeVisible();
  await id.closeEditor(app);
  await tpl.openTemplates(app, 'Sale Bill');
  expect(await tpl.names(page, 'custom'), 'nothing saved: Custom Template list unchanged').toEqual(before);
});
