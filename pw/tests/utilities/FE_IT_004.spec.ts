// FE_IT_004: Bill printed from the Sale Bill list uses the same default template as the Print window after save   (P1, Integration)
// Expected: the list print preselects the same template as the after-save Print window, and the preview shows the same
//           layout (no design format shown when a template is default).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; precondition 'Full-Page' set as the Sale Bill default (done here, put back in `finally`);
// party QA_Party_Debtor (no own Invoice Format). Regression: MBC-7326, MBC-12359, MBC-16252.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('List print uses the after-save default → Full-Page default → save sale bill → Select Format noted → Preview → Esc → Alt+M → the bill → Print → same Select Format → Preview same layout → restore default',
  { tag: ['@FE_IT_004', '@p1', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_004', createsData: true });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  await tpl.openTemplates(app, 'Sale Bill');
  const was = await tpl.defaultCard(page);
  await app.note(`Sale Bill default before the test = ${JSON.stringify(was)}`);
  try {
    // Precondition: a default other than the trade default ('Full-Page')
    if (was?.name !== 'Full-Page') {
      await tpl.showMore(app);
      await tpl.setAsDefault(app, 'predef', 'Full-Page');
      await tpl.ctrlF5(app);
    }
    // 1. Save a sale bill; the preselected format; Preview (for step 4); Esc
    await tpl.chemistBill(app, tpl.PARTY);
    const afterSave = await tpl.selectedFormat(page);
    await app.note(`After save: Select Format = ${afterSave}`);
    const designs = (await id.printFormats(page)).filter((f) => /^QA_ID_/.test(f));
    const text1 = await tpl.previewSelected(app);
    await app.screenshot('FE_IT_004_after_save');
    await tpl.leavePrint(app);
    // 2. Alt+M, the bill row, Print
    const bill = await tpl.latestBill(app, tpl.PARTY);
    await tpl.printFromList(app, bill.no);
    // 3. Preselected format from the list
    const fromList = await tpl.selectedFormat(page);
    await app.note(`From the list (bill ${bill.no}): Select Format = ${fromList}`);
    expect(fromList, 'the list print preselects the same template as after save').toBe(afterSave);
    expect(fromList, 'a template (not a design) is preselected').toBe('Full-Page');
    // 4. Preview and compare the layout with the after-save preview (same bill, same template)
    const text2 = await tpl.previewSelected(app);
    await app.screenshot('FE_IT_004_list');
    // TODO live: the after-save bill and the list row are the same bill only when the list is newest first
    expect(tpl.flat(text2), 'the list preview shows the same layout and values as the after-save preview').toBe(tpl.flat(text1));
    await app.note(`Design formats offered (should not be preselected): [${designs.join(', ')}]`);
    await id.closePrint(app);
  } finally {
    // 5. Restore the original default
    if (was?.name !== 'Full-Page') await tpl.putBackDefault(page, 'Sale Bill', was, ['Full-Page']);
  }
});
