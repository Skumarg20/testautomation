// FE_IT_052: Receipt voucher print from the voucher list uses the default receipt template   (P2, Integration)
// Expected: the receipt prints with the template set as default for Receipt.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; a saved receipt voucher (the newest one in Receipt Voucher List; none created). The new default is
// another Receipt template than the current one. Put back: the Receipt default (`finally`).
// TODO live: the document type label 'Receipt' in Template Customize (assumed by the sheet) and the Print control of the
// voucher list (voucher.list.component.ts:873-936).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Receipt list print uses the Receipt default → Invoice Template → Receipt → Set as Default on another template → Ctrl+F5 → Receipt Voucher List → Print the receipt → that template preselected → Preview → restore',
  { tag: ['@FE_IT_052', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_052', createsData: false });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  await tpl.openTemplates(app, 'Receipt');
  const was = await tpl.defaultCard(page);
  await tpl.showMore(app);
  const other = (await tpl.names(page, 'predef')).find((n) => n !== was?.name);
  await app.note(`Receipt default before ${JSON.stringify(was)}; new default ${other}`);
  expect(other, 'another Receipt template is offered').toBeTruthy();
  try {
    // 1. Set as Default on another template
    await tpl.setAsDefault(app, 'predef', other!);
    // 2. Ctrl+F5
    await tpl.ctrlF5(app);
    // 3. Voucher list > Print the receipt; Preview
    await app.openScreen('receipt');
    await app.waitText('Receipt Voucher List');
    await app.sleep(3);
    await app.click('xpath=(//div[@role="row"][@row-index="0"]//div[@col-id])[1]', { note: 'Newest receipt' });
    await app.sleep(1);
    await app.click('xpath=(//div[@role="row"][@row-index="0"]//button[contains(@class,"print") or @title="Print"])[1]', { optional: true, note: 'Print of the row' });
    if (!(await page.locator('ngb-modal-window select#format').isVisible().catch(() => false))) await app.press('p', { optional: true, note: 'P Print' });
    await app.waitText('Select Format');
    const got = await tpl.selectedFormat(page);
    await app.screenshot('FE_IT_052');
    expect(got, 'the receipt prints with the Receipt default').toBe(other!);
    const text = await tpl.previewSelected(app);
    expect(text.replace(/\s+/g, '').length, 'the preview prints').toBeGreaterThan(20);
    await id.closePrint(app);
  } finally {
    // 4. Restore
    await tpl.putBackDefault(page, 'Receipt', was, other ? [other] : []);
  }
});
