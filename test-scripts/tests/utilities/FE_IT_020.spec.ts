// FE_IT_020: Save with no change warns 'No changes to save'   (P3, Negative)
// Expected: warning 'No changes to save'; nothing saved (Save button is also disabled while nothing changed).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist. Precondition QA_IT_Renamed_<run> (made here). Code: design-one.component.ts:1490-1538 (No changes to
// save); doc 6.4 (Save disabled when !isChanged). Both are accepted: a disabled Save, or the warning when it can be clicked.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Save with no change → Custom Template → QA_IT_Renamed_<run> → Customise → Save without a change → Save disabled or No changes to save → nothing saved',
  { tag: ['@FE_IT_020', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_020', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Renamed');
  await id.enterCompany(app, tpl.COMPANY);
  try {
    await tpl.openTemplates(app, 'Sale Bill');
    await tpl.ensureCopy(app, 'Chemist Billing', name, 'QA BILL');   // precondition
    const before = await tpl.names(page, 'custom');
    await tpl.customise(app, 'custom', name);
    // 1. Save without changing anything
    const saveBtn = page.locator('ngb-modal-window .save-temp button', { hasText: 'Save' });
    if (await saveBtn.isDisabled().catch(() => false)) {
      await app.note('Save is disabled while nothing changed');
    } else {
      await saveBtn.click();
      await app.assertText('No changes to save');
    }
    await app.screenshot('FE_IT_020');
    await expect(page.locator(tpl.TITLE), 'the editor stays open (nothing saved)').toBeVisible();
    await id.closeEditor(app);
    await tpl.openTemplates(app, 'Sale Bill');
    expect(await tpl.names(page, 'custom'), 'nothing saved: list unchanged').toEqual(before);
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
