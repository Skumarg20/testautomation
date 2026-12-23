// FE_IT_025: Company logo set on a Thermal template stays after save and reopen   (P3, Functional)
// Expected: logo still present after reopen and printed on the bill.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template". Module: utilities (Invoice Template)
// Reviewer (Template 2.xlsx, 'Not Proper'): 'Does not say which tab has logo upload; bill save step is missing'. Correct Steps, word
// for word, are the test steps below. Company QA Grocery; a small PNG QA_logo.png (written by the test); name QA_IT_Logo_<run>
// (deleted at the end). Regression jira MBC-3935 (logo removed from thermal format after save). Code: design-one uploadImage, the
// Company group shows the logo controls when isLogoUploadEnabled ('Thermal' is in TemplateStudio.isToShowUploadLogoButton).
// TODO live: the Logo tick and the file input of the Company tab, and the logo picture of the editor.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const LOGO_TICK = 'xpath=(//ngb-modal-window//*[@id="company" or contains(@class,"tab-pane")]//input[@type="checkbox"][contains(translate(@id,"LOGO","logo"),"logo") or ../label[contains(translate(normalize-space(.),"LOGO","logo"),"logo")] or following-sibling::label[contains(translate(normalize-space(.),"LOGO","logo"),"logo")]])[1]';
const LOGO_INPUT = 'ngb-modal-window input[type="file"]';
const LOGO_IMG = 'ngb-modal-window #template-parent img[src^="data:image"], ngb-modal-window #template-parent img[src*="logo" i]';

test('Logo on a Thermal template stays → QA Grocery → Thermal → pencil (Template Studio) → Company: tick Logo, upload QA_logo.png → Save as Template QA_IT_Logo_<run> → reopen: logo present → Sale > Bill F10 → Preview: logo printed',
  { tag: ['@FE_IT_025', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_025', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Logo');
  const png = await tpl.tinyPng(app.outDir);
  await id.enterCompany(app, 'QA Grocery');
  try {
    await test.step("1. Dashboard > Utilities & Tools > Invoice Template > Sale Bill > 'Thermal'. Click the pencil (Customize) icon to open Template Studio", async () => {
      await tpl.openTemplates(app, 'Sale Bill');
      if (!(await tpl.card(page, 'predef', 'Thermal').count())) await tpl.showMore(app);
      await tpl.customise(app, 'predef', 'Thermal');
    });

    await test.step('2. In Company tab, tick Logo and upload QA_logo.png', async () => {
      await tpl.studioTab(app, 'company');
      const tick = page.locator(LOGO_TICK).first();
      if ((await tick.count()) && !(await tick.isChecked().catch(() => false))) await tick.click({ force: true });
      await app.sleep(1);
      await page.locator(LOGO_INPUT).first().setInputFiles(png);
      await app.sleep(2);
      await app.screenshot('FE_IT_025_uploaded');
      await expect(page.locator(LOGO_IMG).first(), 'logo shown in the editor').toBeVisible();
    });

    await test.step("3. Tick 'Save as Template', name it QA_IT_Logo_<run>, Save", async () => {
      await tpl.saveAsTemplate(app, name);
    });

    await test.step('4. Open it again and check the logo', async () => {
      await tpl.customise(app, 'custom', name);
      await app.screenshot('FE_IT_025_reopen');
      const kept = await page.locator(LOGO_IMG).first().isVisible().catch(() => false);
      await id.closeEditor(app);
      expect(kept, 'logo still present after reopen (MBC-3935)').toBe(true);
    });

    await test.step('5. Sale > Bill (Alt+N) > add party and item > press F10 to save', async () => {
      await tpl.groceryBill(app, { qty: 1 });
    });

    await test.step('6. Preview with QA_IT_Logo_<run>: logo should print', async () => {
      const label = (await id.printFormats(page)).find((o) => o.toLowerCase() === name.toLowerCase());
      expect(label, `${name} offered`).toBeTruthy();
      await id.previewWith(app, label!);
      const pdf = await tpl.previewPdfInfo(page);
      await app.note(`Preview PDF: ${JSON.stringify(pdf)}`);
      await app.screenshot('FE_IT_025_preview');
      await tpl.leavePrint(app);
      expect(pdf, 'a PDF preview was produced').not.toBeNull();
      expect(pdf!.images, 'the logo is printed (a picture in the PDF)').toBeGreaterThan(0);
    });
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
