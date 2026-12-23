// FE_IT_023: Terms & Conditions edited in Print Setting print on the bill   (P2, Functional)
// Expected: the preview footer shows 'QA_Terms: goods once sold'.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template". Module: utilities (Invoice Template)
// Reviewer (Template 2.xlsx, 'Not Proper'): 'Does not say which tab has Terms; bill data and save step are missing'. Correct Steps,
// word for word, are the test steps below. Company QA GST Chemist. 'Default template': the default card when it is predefined; when
// the company default is a custom card, its predefined card of the same name (else 'Chemist Billing') is customised - saving a
// custom card under a new name would rename the company default (FE_IT_015). The copy QA_IT_Terms_<run> is deleted at the end.
// Code: design-one.component.ts addTermsCondition (form control 'terms', a text area, Footer tab).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const TERMS = 'QA_Terms: goods once sold';
// TODO live: the Terms & Conditions text area of the Footer tab (form control 'terms')
const TERMS_BOX = 'ngb-modal-window textarea[formcontrolname="terms"], ngb-modal-window [name="terms"], ngb-modal-window #footer textarea';

test('Terms & Conditions print on the bill → Invoice Template → Sale Bill → default template → pencil (Template Studio) → Footer > Terms & Conditions QA_Terms: goods once sold → Save as Template QA_IT_Terms_<run> → Sale > Bill (Alt+N) F10 → Preview with it → footer shows the terms',
  { tag: ['@FE_IT_023', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_023', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Terms');
  await id.enterCompany(app, tpl.COMPANY);
  try {
    await test.step('1. Dashboard > Utilities & Tools > Invoice Template > Sale Bill > default template. Click the pencil (Customize) icon to open Template Studio', async () => {
      await tpl.openTemplates(app, 'Sale Bill');
      const src = await tpl.defaultSource(app, 'Chemist Billing');
      await app.note(`Default Sale Bill template '${src.default}'; customising the predefined '${src.name}'`);
      await tpl.customise(app, src.area, src.name);
    });

    await test.step("2. In Footer tab > Terms & Conditions, type 'QA_Terms: goods once sold'", async () => {
      await tpl.studioTab(app, 'footer');
      const box = page.locator(TERMS_BOX).first();
      await box.fill(TERMS);
      await box.press('Tab');
      await app.sleep(1);
      await expect(box, 'Terms & Conditions').toHaveValue(TERMS);
    });

    await test.step("3. Tick 'Save as Template', name it QA_IT_Terms_<run>, Save", async () => {
      await tpl.saveAsTemplate(app, name);
    });

    await test.step('4. Sale > Bill (Alt+N) > add party and item > press F10 to save', async () => {
      await tpl.chemistBill(app, tpl.PARTY);
    });

    await test.step('5. Preview with QA_IT_Terms_<run>: the text should show in the footer', async () => {
      const label = (await id.printFormats(page)).find((o) => o.toLowerCase() === name.toLowerCase());
      expect(label, `${name} offered`).toBeTruthy();
      const text = await tpl.previewFormat(app, label!);
      await app.screenshot('FE_IT_023_preview');
      await tpl.leavePrint(app);
      expect(tpl.flat(text), 'the footer shows the terms').toContain(TERMS);
    });
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
