// FE_IT_005: Default template is per document type: setting a Sale Challan default does not change the Sale Bill default   (P2, Functional)
// Expected: Sale Challan print preselects 'Full-Page'; Sale Bill print still preselects its own default (unchanged).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; party QA_Party_Debtor, 1 x QA_Item_GST12. The Sale Challan default is put back in `finally`.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Default template per document type → Invoice Template → Sale Challan → Show More → Full-Page → Set as Default → Ctrl+F5 → sale bill: its own default preselected → sale challan: Full-Page preselected → restore challan default',
  { tag: ['@FE_IT_005', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_005', createsData: true });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  // Precondition: current Sale Bill and Sale Challan defaults noted
  await tpl.openTemplates(app, 'Sale Bill');
  const billWas = await tpl.defaultCard(page);
  await tpl.openTemplates(app, 'Sale Challan');   // TODO live: document type label 'Sale Challan'
  const challanWas = await tpl.defaultCard(page);
  await app.note(`Defaults before: Sale Bill ${JSON.stringify(billWas)}, Sale Challan ${JSON.stringify(challanWas)}`);
  expect(billWas, 'a Sale Bill default is marked').not.toBeNull();
  try {
    // 1. Sale Challan > Set as Default on 'Full-Page'
    await tpl.showMore(app);
    await tpl.setAsDefault(app, 'predef', 'Full-Page');
    // 2. Ctrl+F5
    await tpl.ctrlF5(app);
    // 3. Sale bill: Select Format
    await tpl.chemistBill(app, tpl.PARTY);
    const bill = await tpl.selectedFormat(page);
    await app.note(`Sale bill print: ${bill}`);
    expect(bill, 'Sale Bill still preselects its own default').toBe(billWas!.name);
    await tpl.leavePrint(app);
    // 4. Sale challan (Alt+C): Select Format
    // live 17-Dec-2026: Alt+C does nothing while Control Room 'Sale Challan' is off (as FE_OS_081); put back by the fixture
    await app.ensureSetting('Sale Challan = Yes');
    await tpl.chemistDoc(app, { key: 'Alt+c' });
    const challan = await tpl.selectedFormat(page);
    await app.note(`Sale challan print: ${challan}`);
    await app.screenshot('FE_IT_005_challan');
    expect(challan, 'Sale Challan preselects Full-Page').toBe('Full-Page');
    await tpl.leavePrint(app);
  } finally {
    // 5. Restore the Sale Challan default
    // live 17-Dec-2026: Sale Challan had no card marked default before the test; then the company copy 'Full-Page' made by
    // Set as Default is deleted, which leaves Sale Challan with no default again
    if (challanWas) await tpl.putBackDefault(page, 'Sale Challan', challanWas, challanWas.name === 'Full-Page' ? [] : ['Full-Page']);
    else await tpl.dropCustom(page, 'Sale Challan', 'Full-Page');
  }
});
