// FE_IT_013: Invoice Format = Invoice Template vs Invoice Design decides which formats the Print window offers   (P2, Integration)
// Expected: Invoice Template - only invoice templates offered. Invoice Design - only designed formats offered. The change
//           applies after Ctrl+F5.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Billing General; a FastReport design QA_ID_Sale_01 (made when missing) and the templates of the company.
// The old Control Room 'Invoice Format' is now Manage Invoice Layout > Sale > Bill = Invoice Template / Invoice Designer
// (reviewer, FE_ID_003; lib/invoiceDesign.useBillLayout). Put back: the Bill row as it was (`finally`).
// Bills: a NEW debtor per run, QA_Item_Exempt (lib/outstandingSteps, live-verified in this company).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const COMPANY = 'QA GST Billing General';

test('Invoice Format decides the offered formats → Invoice Template (Full-Page) → Ctrl+F5 → save bill → only templates offered → Invoice Design (QA_ID_Sale_01) → Ctrl+F5 → save bill → only designs offered → restore',
  { tag: ['@FE_IT_013', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_013', createsData: true });
  const page = app.page;
  await id.enterCompany(app, COMPANY);
  // Precondition: a design exists and the template names are known
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  await id.ensureDesign(app, id.DESIGN);
  const designs = (await id.reportNames(page)).filter((n) => n && !/create new/i.test(n));
  await tpl.openTemplates(app, 'Sale Bill');
  await tpl.showMore(app);
  const templates = [...await tpl.names(page, 'predef'), ...await tpl.names(page, 'custom')];
  await app.note(`Designs: [${designs.join(', ')}]; templates: [${templates.join(', ')}]`);
  try {
    // 1. Invoice Format = Invoice Template; Ctrl+F5
    await id.useBillLayout(app, 'template', 'Full-Page');
    await tpl.ctrlF5(app);
    // 2. Save a sale bill; the Select Format options
    await tpl.billingBill(app);
    const t = await id.printFormats(page);
    await app.note(`Invoice Template: offered [${t.join(', ')}]`);
    await app.screenshot('FE_IT_013_template');
    expect(t.length, 'formats offered').toBeGreaterThan(0);
    for (const f of t) expect.soft(templates, `'${f}' is an invoice template`).toContain(f);
    await tpl.leavePrint(app);
    // 3. Invoice Format = Invoice Design; Ctrl+F5
    await id.useBillLayout(app, 'designer', id.DESIGN);
    await tpl.ctrlF5(app);
    // 4. Save a sale bill; the options
    await tpl.billingBill(app);
    const d = await id.printFormats(page);
    await app.note(`Invoice Design: offered [${d.join(', ')}]`);
    await app.screenshot('FE_IT_013_design');
    expect(d.length, 'formats offered').toBeGreaterThan(0);
    for (const f of d) expect.soft(designs, `'${f}' is a designed format`).toContain(f);
    await tpl.leavePrint(app);
  } finally {
    // 5. Restore the setting
    await id.putBackBillLayout(app);
  }
});
