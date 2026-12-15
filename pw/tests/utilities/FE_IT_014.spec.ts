// FE_IT_014: Customise a predefined template, save under a QA_ name; it appears under Custom Template and in the Print window   (P1, Functional)
// Expected: the template is saved as a company copy (predefined source -> ActionType 'a'); QA_IT_Copy_<run> is listed under
//           Custom Template and offered in the Print window's Select Format list.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; name QA_IT_Copy_<run>; title 'QA TAX INVOICE'. Clean-up: the copy is deleted in `finally`.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Customise a predefined template → Invoice Template → Sale Bill → Chemist Billing → Customise → Title QA TAX INVOICE → name QA_IT_Copy_<run> → Save → listed under Custom Template → save sale bill → offered in Select Format',
  { tag: ['@FE_IT_014', '@p1', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_014', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Copy');
  await id.enterCompany(app, tpl.COMPANY);
  try {
    // 1. Sale Bill > 'Chemist Billing' > Customise (pencil)
    await tpl.openTemplates(app, 'Sale Bill');
    await tpl.customise(app, 'predef', 'Chemist Billing');
    // 2. Title text 'QA TAX INVOICE'
    await tpl.setTitle(app, 'QA TAX INVOICE');
    // 3. Name and Save
    await tpl.saveAs(app, name);
    // 4. Custom Template section
    expect(await tpl.names(page, 'custom'), `${name} under Custom Template`).toEqual(expect.arrayContaining([expect.stringMatching(new RegExp(`^${name}$`, 'i'))]));
    await app.screenshot('FE_IT_014_list');
    // 5. Save a sale bill; Select Format list; Esc
    await tpl.chemistBill(app, tpl.PARTY);
    const offered = await id.printFormats(page);
    await app.note(`Select Format offers [${offered.join(', ')}]`);
    expect(offered.map((s) => s.toLowerCase()), `${name} offered in Select Format`).toContain(name.toLowerCase());
    await tpl.leavePrint(app);
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
