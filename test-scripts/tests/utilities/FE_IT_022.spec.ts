// FE_IT_022: Paper size change (A4 to A5) in Print Setting is saved and the preview uses the new size   (P2, Functional)
// Expected: paper size A5 kept; preview page is A5 (5.8in x 8.3in in the designer).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template". Module: utilities (Invoice Template)
// Reviewer (Template 2.xlsx, 'Not Proper'): 'Tab name and paper size option are not clear'. Correct Steps, word for word, are the
// test steps below. Company QA GST Billing General; copy of 'Full-Page' named QA_IT_A5_<run> (deleted at the end). Code:
// TemplateStudio.setPaperSize('a5') sets #template-parent to 5.8in x 8.3in.
// TODO live: the A5 box of General > Paper Size ((change)/(click) setPaperSize): an element with id/value 'a5' or the text 'A5'.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const parentSize = (page: import('@playwright/test').Page) => page.locator('ngb-modal-window #template-parent').evaluate((e) => `${(e as HTMLElement).style.width} x ${(e as HTMLElement).style.height}`);
const A5_BOX = 'xpath=(//ngb-modal-window//*[@id="a5" or @value="a5" or normalize-space(text())="A5"])[1]';

test('Paper size A5 is kept and printed → QA GST Billing General → Full-Page → pencil (Template Studio) → General > Paper Size A5 → Save as Template QA_IT_A5_<run> → reopen: A5 → sale bill → QA_IT_A5_<run> → Preview page A5',
  { tag: ['@FE_IT_022', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_022', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_A5');
  await id.enterCompany(app, 'QA GST Billing General');
  try {
    await test.step("1. Dashboard > Utilities & Tools > Invoice Template > Sale Bill > 'Full-Page'. Click the pencil (Customize) icon to open Template Studio", async () => {
      await tpl.openTemplates(app, 'Sale Bill');
      if (!(await tpl.card(page, 'predef', 'Full-Page').count())) await tpl.showMore(app);
      await tpl.customise(app, 'predef', 'Full-Page');
    });

    await test.step('2. In General tab > Paper Size, select the A5 box', async () => {
      await tpl.studioTab(app, 'general');
      await app.click(A5_BOX, { insideModal: true, note: 'Paper Size A5' });
      await app.sleep(1.5);
      expect(await parentSize(page), 'designer page is A5').toBe('5.8in x 8.3in');
    });

    await test.step("3. Tick 'Save as Template', name it QA_IT_A5_<run>, Save", async () => {
      await tpl.saveAsTemplate(app, name);
    });

    await test.step('4. Open it again: A5 should be selected', async () => {
      await tpl.customise(app, 'custom', name);
      // 17-Dec-2026 (r4 read A4 '9in x 11.7in' at once): the saved settings may load after the editor opens; give it up to
      // 10 s to show A5 before judging (still A4 then = the size was not kept)
      let size = await parentSize(page);
      for (let t = 0; t < 20 && size !== '5.8in x 8.3in'; t++) { await app.sleep(0.5); size = await parentSize(page); }
      await app.note(`Paper size after reopening: ${size}`);
      await app.screenshot('FE_IT_022_reopen');
      await id.closeEditor(app);
      expect(size, 'paper size A5 kept after reopening').toBe('5.8in x 8.3in');
    });

    await test.step('5. Save a bill > select QA_IT_A5_<run> > Preview: page should be A5', async () => {
      await tpl.billingBill(app);
      const label = (await id.printFormats(page)).find((o) => o.toLowerCase() === name.toLowerCase());
      expect(label, `${name} offered`).toBeTruthy();
      await id.previewWith(app, label!);
      const pdf = await tpl.previewPdfInfo(page);
      await app.note(`Preview PDF: ${JSON.stringify(pdf)}`);
      await app.screenshot('FE_IT_022_preview');
      await tpl.leavePrint(app);
      expect(pdf, 'a PDF preview was produced').not.toBeNull();
      expect(Math.abs(pdf!.widthIn - 5.8), `preview page width ${pdf!.widthIn.toFixed(2)}in = A5 5.8in`).toBeLessThan(0.15);
      expect(Math.abs(pdf!.heightIn - 8.3), `preview page height ${pdf!.heightIn.toFixed(2)}in = A5 8.3in`).toBeLessThan(0.15);
    });
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
