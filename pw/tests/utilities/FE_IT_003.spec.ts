// FE_IT_003: Set as Default on a predefined Sale Bill template makes it the preselected format in the Print window after saving a bill; original default restored   (P1, Functional)
// Expected: Set as Default creates a company copy of 'Full-Page' marked default (Custom Template section). The Print window
//           after saving the bill preselects 'Full-Page'. After clean-up the original template is preselected again.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; party QA_Party_Debtor (precondition: no own Invoice Format in Ledger > Others), 1 x QA_Item_GST12.
// Tenant-wide state: the default noted at the start is set again in `finally` (also after a failure); the 'Full-Page'
// company copy made by this run is deleted when it is not the default.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Set as Default on a predefined template → Invoice Template → Sale Bill → Show More → Full-Page → Set as Default → custom copy marked default → Ctrl+F5 → save sale bill → Select Format = Full-Page → Esc → put back original default → next bill preselects it again',
  { tag: ['@FE_IT_003', '@p1', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_003', createsData: true });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  await tpl.openTemplates(app, 'Sale Bill');
  const was = await tpl.defaultCard(page);
  await app.note(`Precondition: Sale Bill default before the test = ${JSON.stringify(was)}`);
  expect(was, 'a Sale Bill default is marked (it is put back at the end)').not.toBeNull();
  try {
    // 1-2. Show More > 'Full-Page' > Set as Default
    await tpl.showMore(app);
    await tpl.setAsDefault(app, 'predef', 'Full-Page');
    // 3. Custom Template section: a company copy of Full-Page, marked default
    await tpl.openTemplates(app, 'Sale Bill');
    expect(await tpl.names(page, 'custom'), 'company copy of Full-Page under Custom Template').toContain('Full-Page');
    expect(await tpl.defaultCard(page), 'the copy is the default').toEqual({ area: 'custom', name: 'Full-Page' });
    await app.screenshot('FE_IT_003_default');
    // 4. Ctrl+F5
    await tpl.ctrlF5(app);
    // 5-6. Save a sale bill; Select Format
    await tpl.chemistBill(app, tpl.PARTY);
    expect(await tpl.selectedFormat(page), 'Print window preselects Full-Page').toBe('Full-Page');
    // 7. Esc (no print)
    await tpl.leavePrint(app);
  } finally {
    // 8. Clean-up: the original default again
    await tpl.putBackDefault(page, 'Sale Bill', was, was?.name === 'Full-Page' ? [] : ['Full-Page']);
  }
  // 8. ... save a bill again: the original template is preselected
  await tpl.ctrlF5(app);
  await tpl.chemistBill(app, tpl.PARTY);
  expect(await tpl.selectedFormat(page), 'after clean-up the original default is preselected').toBe(was!.name);
  await app.screenshot('FE_IT_003_restored');
  await tpl.leavePrint(app);
});
