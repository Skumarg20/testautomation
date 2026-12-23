// FE_IT_013: Invoice Format = Invoice Template vs Invoice Design decides which formats the Print window offers   (P2, Integration)
// Expected: Invoice Template - only invoice templates offered. Invoice Design - only designed formats offered. The change
//           applies after Ctrl+F5.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template". Module: utilities (Invoice Template)
// Reviewer (Template 2.xlsx, 'Not Proper'): 'control room setting changed ( layout option )' - the Control Room 'Invoice Format'
// is now Control Room > Manage Invoice Layout (the layout option): Sale > Bill = Invoice Template / Invoice Designer + Format
// Name (lib/invoiceDesign.useBillLayout). The steps below say so. Put back: the Bill row as it was (step 5, also after a failure).
// Company QA GST Billing General; a FastReport design QA_ID_Sale_01 (made when missing) and the templates of the company.
// Bills: a NEW debtor per run, QA_Item_Exempt (lib/outstandingSteps, live-verified in this company).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const COMPANY = 'QA GST Billing General';

test('Invoice layout decides the offered formats → Control Room > Manage Invoice Layout > Sale > Bill = Invoice Template (Full-Page) → Ctrl+F5 → save bill → only templates offered → Invoice Designer (QA_ID_Sale_01) → Ctrl+F5 → save bill → only designs offered → restore',
  { tag: ['@FE_IT_013', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_013', createsData: true });
  const page = app.page;
  let designs: string[] = [];
  let templates: string[] = [];
  let madeCopy = false;   // the 'Full-Page' company copy was made by this run (deleted at the end)

  await test.step('Precondition: QA GST Billing General; a FastReport design exists and the template names are known', async () => {
    await id.enterCompany(app, COMPANY);
    await id.openManageTemplate(app);
    await id.chooseSaleBill(app);
    await id.ensureDesign(app, id.DESIGN);
    designs = (await id.reportNames(page)).filter((n) => n && !/create new/i.test(n));
    // 17-Dec-2026 (r4: 'Full-Page' not offered in the Bill row's Format Name): the layout list offers only company copies;
    // make the 'Full-Page' company copy when absent (as FE_IT_008/009/010)
    madeCopy = await tpl.ensureCustomTemplate(app, 'Sale Bill', 'Full-Page');
    await tpl.openTemplates(app, 'Sale Bill');
    await tpl.showMore(app);
    templates = [...await tpl.names(page, 'predef'), ...await tpl.names(page, 'custom')];
    await app.note(`Designs: [${designs.join(', ')}]; templates: [${templates.join(', ')}]`);
  });

  try {
    await test.step('1. Control Room > Manage Invoice Layout (layout option) > Sale > Bill = Invoice Template; save; Ctrl+F5', async () => {
      await id.useBillLayout(app, 'template', 'Full-Page');
      await tpl.ctrlF5(app);
    });

    await test.step('2. Save a sale bill; list the Select Format options; Esc', async () => {
      await tpl.billingBill(app);
      const t = await id.printFormats(page);
      await app.note(`Invoice Template: offered [${t.join(', ')}]`);
      await app.screenshot('FE_IT_013_template');
      await tpl.leavePrint(app);
      expect(t.length, 'formats offered').toBeGreaterThan(0);
      for (const f of t) expect.soft(templates, `'${f}' is an invoice template`).toContain(f);
    });

    await test.step('3. Control Room > Manage Invoice Layout > Sale > Bill = Invoice Designer; save; Ctrl+F5', async () => {
      await id.useBillLayout(app, 'designer', id.DESIGN);
      await tpl.ctrlF5(app);
    });

    await test.step('4. Save a sale bill; list the options; Esc', async () => {
      await tpl.billingBill(app);
      const d = await id.printFormats(page);
      await app.note(`Invoice Design: offered [${d.join(', ')}]`);
      await app.screenshot('FE_IT_013_design');
      await tpl.leavePrint(app);
      expect(d.length, 'formats offered').toBeGreaterThan(0);
      for (const f of d) expect.soft(designs, `'${f}' is a designed format`).toContain(f);
    });
  } finally {
    await test.step('5. Restore the setting', async () => {
      await id.putBackBillLayout(app);
      if (madeCopy) await tpl.dropCustom(page, 'Sale Bill', 'Full-Page');   // made here: it became default, so remove it
    });
  }
});
