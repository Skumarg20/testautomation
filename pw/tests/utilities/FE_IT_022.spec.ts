// FE_IT_022: Paper size change (A4 to A5) in Print Setting is saved and the preview uses the new size   (P2, Functional)
// Expected: paper size A5 kept; preview page is A5 (5.8in x 8.3in in the designer).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Billing General; copy of 'Full-Page' named QA_IT_A5_<run> (deleted at the end). Code:
// design-one.component.ts:1034-1073 setPaperSize('a5') sets #template-parent to 5.8in x 8.3in.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const parentSize = (page: import('@playwright/test').Page) => page.locator('ngb-modal-window #template-parent').evaluate((e) => `${(e as HTMLElement).style.width} x ${(e as HTMLElement).style.height}`);

test('Paper size A5 is kept and printed → QA GST Billing General → Customise Full-Page → paper size A5 → name QA_IT_A5_<run> → Save → reopen: A5 (5.8in x 8.3in) → sale bill → QA_IT_A5_<run> → Preview page A5',
  { tag: ['@FE_IT_022', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_022', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_A5');
  await id.enterCompany(app, 'QA GST Billing General');
  try {
    // 1. Customise 'Full-Page' > paper size A5 > name > Save
    await tpl.openTemplates(app, 'Sale Bill');
    if (!(await tpl.card(page, 'predef', 'Full-Page').count())) await tpl.showMore(app);
    await tpl.customise(app, 'predef', 'Full-Page');
    // TODO live: the paper size control ((change)/(click) setPaperSize): an element with id 'a5' or the text 'A5'
    await app.click('xpath=(//ngb-modal-window//*[@id="a5" or @value="a5" or normalize-space(text())="A5"])[1]', { insideModal: true, note: 'Paper size A5' });
    await app.sleep(1.5);
    expect(await parentSize(page), 'designer page is A5').toBe('5.8in x 8.3in');
    await tpl.saveAs(app, name);
    // 2. Reopen and read the paper size
    await tpl.customise(app, 'custom', name);
    const size = await parentSize(page);
    await app.screenshot('FE_IT_022_reopen');
    expect(size, 'paper size A5 kept after reopening').toBe('5.8in x 8.3in');
    await id.closeEditor(app);
    // 3. Save a bill; choose the template; Preview
    await tpl.billingBill(app);
    const label = (await id.printFormats(page)).find((o) => o.toLowerCase() === name.toLowerCase());
    expect(label, `${name} offered`).toBeTruthy();
    await id.previewWith(app, label!);
    const pdf = await tpl.previewPdfInfo(page);
    await app.note(`Preview PDF: ${JSON.stringify(pdf)}`);
    await app.screenshot('FE_IT_022_preview');
    expect(pdf, 'a PDF preview was produced').not.toBeNull();
    expect(Math.abs(pdf!.widthIn - 5.8), `preview page width ${pdf!.widthIn.toFixed(2)}in = A5 5.8in`).toBeLessThan(0.15);
    expect(Math.abs(pdf!.heightIn - 8.3), `preview page height ${pdf!.heightIn.toFixed(2)}in = A5 8.3in`).toBeLessThan(0.15);
    await tpl.leavePrint(app);
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
