// FE_IT_025: Company logo set on a Thermal template stays after save and reopen   (P3, Functional)
// Expected: logo still present after reopen and printed on the bill.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA Grocery; a small PNG QA_logo.png (written by the test); name QA_IT_Logo_<run> (deleted at the end).
// Regression jira MBC-3935 (logo removed from thermal format after save). Code: design-one uploadImage, form control logoImg.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

// TODO live: the 'Upload logo' file input (company tab, shown when isLogoUploadEnabled) and the logo picture of the editor
const LOGO_INPUT = 'ngb-modal-window input[type="file"]';
const LOGO_IMG = 'ngb-modal-window #template-parent img[src^="data:image"], ngb-modal-window #template-parent img[src*="logo" i]';

test('Logo on a Thermal template stays → QA Grocery → Customise Thermal → Upload logo QA_logo.png → name QA_IT_Logo_<run> → Save → reopen: logo present → sale bill → Preview: logo printed',
  { tag: ['@FE_IT_025', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_025', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Logo');
  const png = await tpl.tinyPng(app.outDir);
  await id.enterCompany(app, 'QA Grocery');
  try {
    // 1. Customise 'Thermal' > upload logo > name > Save
    await tpl.openTemplates(app, 'Sale Bill');
    await tpl.customise(app, 'predef', 'Thermal');
    await page.locator('ngb-modal-window a[href="#company"]').click().catch(() => undefined);
    await app.sleep(1);
    await page.locator(LOGO_INPUT).first().setInputFiles(png);
    await app.sleep(2);
    await expect(page.locator(LOGO_IMG).first(), 'logo shown in the editor').toBeVisible();
    await tpl.saveAs(app, name);
    // 2. Reopen Customise
    await tpl.customise(app, 'custom', name);
    await app.screenshot('FE_IT_025_reopen');
    await expect(page.locator(LOGO_IMG).first(), 'logo still present after reopen (MBC-3935)').toBeVisible();
    await id.closeEditor(app);
    // 3. Preview a bill with the template
    await tpl.groceryBill(app, { qty: 1 });
    const label = (await id.printFormats(page)).find((o) => o.toLowerCase() === name.toLowerCase());
    expect(label, `${name} offered`).toBeTruthy();
    const text = await id.previewWith(app, label!);
    await app.screenshot('FE_IT_025_preview');
    const images = Number((text.match(/PDF_IMAGES=(\d+)/) ?? [])[1] ?? 0);
    expect(images, 'the logo is printed (a picture in the PDF)').toBeGreaterThan(0);
    await tpl.leavePrint(app);
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
