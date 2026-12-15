// FE_IT_015: Edit a custom template's field and rename it; the list and the Print window show the new name   (P2, Functional)
// Expected: saved as an edit of the same template (ActionType 'e'); only QA_IT_Renamed_<run> is listed (no second copy) and it
//           is offered in Select Format.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist. Precondition QA_IT_Copy_<run> (made here from 'Chemist Billing'). Clean-up: both names deleted.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Edit and rename a custom template → Custom Template → QA_IT_Copy_<run> → Customise → Title QA BILL, name QA_IT_Renamed_<run> → Save → only the new name listed → save sale bill → new name in Select Format',
  { tag: ['@FE_IT_015', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_015', createsData: true });
  const page = app.page;
  const copy = tpl.runName('QA_IT_Copy');
  const renamed = copy.replace('QA_IT_Copy', 'QA_IT_Renamed');
  await id.enterCompany(app, tpl.COMPANY);
  try {
    await tpl.openTemplates(app, 'Sale Bill');
    await tpl.ensureCopy(app, 'Chemist Billing', copy, 'QA TAX INVOICE');   // precondition
    const countBefore = (await tpl.names(page, 'custom')).length;
    // 1. Custom Template > QA_IT_Copy_<run> > Customise
    await tpl.customise(app, 'custom', copy);
    // 2. Title 'QA BILL', name QA_IT_Renamed_<run>; Save
    await tpl.setTitle(app, 'QA BILL');
    await tpl.saveAs(app, renamed);
    // 3. Custom Template list
    const list = await tpl.names(page, 'custom');
    await app.note(`Custom Template: [${list.join(', ')}]`);
    await app.screenshot('FE_IT_015_list');
    expect(list.filter((n) => n.toLowerCase() === renamed.toLowerCase()).length, `${renamed} listed once`).toBe(1);
    expect(list.map((n) => n.toLowerCase()), 'the old name is gone (edit, not a second copy)').not.toContain(copy.toLowerCase());
    expect(list.length, 'no second copy').toBe(countBefore);
    // 4. Save a sale bill; Select Format
    await tpl.chemistBill(app, tpl.PARTY);
    const offered = (await id.printFormats(page)).map((s) => s.toLowerCase());
    expect(offered, `${renamed} offered`).toContain(renamed.toLowerCase());
    expect(offered, `${copy} no longer offered`).not.toContain(copy.toLowerCase());
    await tpl.leavePrint(app);
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', renamed);
    await tpl.dropCustom(page, 'Sale Bill', copy);
  }
});
