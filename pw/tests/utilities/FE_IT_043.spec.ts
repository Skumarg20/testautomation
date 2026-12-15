// FE_IT_043: Reprinting an older bill after the default template changed prints the new layout with the bill's original values   (P2, Integration)
// Expected: Full-Page is preselected; printed values (items, tax, total) are the ones saved on QA_old.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist. Precondition 'bill QA_old saved with default Chemist Billing': a bill is saved here first (default
// must be 'Chemist Billing'), its list row is QA_old. Put back: the original default (`finally`).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Old bill reprinted after the default changed → bill QA_old saved with Chemist Billing → Full-Page Set as Default → Sale list → QA_old → Print → Full-Page preselected → Preview: QA_old items, tax, total → restore default',
  { tag: ['@FE_IT_043', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_043', createsData: true });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  await tpl.openTemplates(app, 'Sale Bill');
  const was = await tpl.defaultCard(page);
  expect(was?.name, "precondition: the default is 'Chemist Billing'").toBe('Chemist Billing');
  // Precondition: QA_old
  await tpl.chemistBill(app, tpl.PARTY);
  expect(await tpl.selectedFormat(page)).toBe('Chemist Billing');
  const oldText = await tpl.previewSelected(app);
  await tpl.leavePrint(app);
  const old = await tpl.latestBill(app, tpl.PARTY);
  try {
    // 1. Set 'Full-Page' as default
    await tpl.openTemplates(app, 'Sale Bill');
    await tpl.showMore(app);
    await tpl.setAsDefault(app, 'predef', 'Full-Page');
    await tpl.ctrlF5(app);
    // 2. Sale list > QA_old > Print > Preview
    await tpl.latestBill(app, tpl.PARTY);
    await tpl.printFromList(app, old.no);
    expect(await tpl.selectedFormat(page), 'Full-Page is preselected').toBe('Full-Page');
    const text = await tpl.previewSelected(app);
    await app.screenshot('FE_IT_043');
    await id.closePrint(app);
    const flat = tpl.flat(text);
    expect.soft(flat, `bill ${old.no}`).toContain(old.no.replace(/^0+/, ''));
    expect.soft(flat, 'item').toContain(tpl.ITEM);
    expect.soft(tpl.money(text), `total ${old.amount} as saved`).toContain(old.amount);
    // tax: the GST money values of the old print appear in the new one
    // TODO live: label the tax values in both layouts; here every money value of the old print must be in the new one
    for (const v of new Set(tpl.money(oldText))) expect.soft(tpl.money(text), `value ${v} of QA_old printed again`).toContain(v);
  } finally {
    // 3. Restore default
    await tpl.putBackDefault(page, 'Sale Bill', was, ['Full-Page']);
  }
});
