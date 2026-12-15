// FE_IT_031: Deleting the custom template that is the current default: the Print window falls back to another format   (P1, Edge)
// Expected: Delete is allowed (no default check). The Print window preselects the format marked default if any, else the first
//           format in the list; Preview works (no blank/failed print).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist. Precondition QA_IT_Def2_<run> created (copy of 'Full-Page') and Set as Default (done here). Which
// format comes first is not in the sources: it is recorded. Put back: the original default (`finally`).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Delete the default custom template → QA_IT_Def2_<run> default → Delete → Yes (allowed) → Ctrl+F5 → sale bill: marked default else first format preselected → Preview not blank → list print the same → restore default',
  { tag: ['@FE_IT_031', '@p1', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_031', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Def2');
  await id.enterCompany(app, tpl.COMPANY);
  await tpl.openTemplates(app, 'Sale Bill');
  const was = await tpl.defaultCard(page);
  await app.note(`Original default = ${JSON.stringify(was)}`);
  try {
    // Precondition: QA_IT_Def2_<run> created and Set as Default
    await tpl.showMore(app);
    await tpl.ensureCopy(app, 'Full-Page', name, 'QA DEFAULT 2');
    await tpl.openTemplates(app, 'Sale Bill');
    await tpl.setAsDefault(app, 'custom', name);
    await tpl.openTemplates(app, 'Sale Bill');
    expect((await tpl.defaultCard(page))?.name.toLowerCase(), 'precondition: the copy is the default').toBe(name.toLowerCase());
    // 1. Delete > Yes
    const c = tpl.card(page, 'custom', name).first();
    await c.hover();
    await c.locator('button[title="Delete"]').click({ force: true });
    await app.waitText('Are you sure you want to delete');
    await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
    await app.sleep(4);
    await tpl.openTemplates(app, 'Sale Bill');
    expect((await tpl.names(page, 'custom')).map((n) => n.toLowerCase()), 'delete is allowed (no default check)').not.toContain(name.toLowerCase());
    const marked = await tpl.defaultCard(page);
    await app.note(`After the delete the card marked default is ${JSON.stringify(marked)}`);
    // 2. Ctrl+F5
    await tpl.ctrlF5(app);
    // 3. Save a sale bill; Select Format; Preview
    await tpl.chemistBill(app, tpl.PARTY);
    const offered = await id.printFormats(page);
    const pre = await tpl.selectedFormat(page);
    const want = marked?.name ?? offered[0];
    await app.note(`RESULT FE_IT_031: offered [${offered.join(', ')}], preselected '${pre}'`);
    expect(pre, marked ? 'the format marked default is preselected' : 'the first format is preselected').toBe(want);
    const text = await tpl.previewSelected(app);
    await app.screenshot('FE_IT_031_after_save');
    expect(text.replace(/\s+/g, '').length, 'Preview works (not blank)').toBeGreaterThan(20);
    await tpl.leavePrint(app);
    // 4. Print from the Sale Bill list
    const bill = await tpl.latestBill(app, tpl.PARTY);
    await tpl.printFromList(app, bill.no);
    expect(await tpl.selectedFormat(page), 'list print: the same fallback').toBe(want);
    await app.screenshot('FE_IT_031_list');
    await id.closePrint(app);
  } finally {
    // 5. Restore the original default
    await tpl.putBackDefault(page, 'Sale Bill', was, ['Full-Page']);
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
