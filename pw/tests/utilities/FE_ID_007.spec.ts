// FE_ID_007: Invoice Format = Invoice Design offers only designed formats at print; Invoice Template offers only templates   (P2, Integration)
// Expected: Invoice Template: only invoice templates are offered; Invoice Design: only designed formats are offered; the
//           change applies after Ctrl+F5.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer)
// 'Control Room > Configure > Invoice Format' is now Control Room > Manage Invoice Layout > Sale > Bill = Invoice
// Template / Invoice Designer + Format Name (put back at the end, also after a failure). Ctrl+F5 = page reload.
// Company: the sheet names QA GST Grocery; the run uses QA GST Chemist, where the design QA_ID_Sale_01 and the template
// 'Chemist Billing' are known live (TODO live: Grocery's template name, then switch the company if the lead wants it).
// Any saved sale bill of the company is printed from the Sale Bill list (newest row).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const TEMPLATE = 'Chemist Billing';

test('Print offers only the chosen kind of format → Bill layout = Invoice Template → Ctrl+F5 → Sale Bill list → bill → Print → Select Format lists templates only → Bill layout = Invoice Designer → Ctrl+F5 → Print again → designed formats only → put back',
  { tag: ['@FE_ID_007', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_007', createsData: false });
  const page = app.page;
  await id.enterCompany(app);
  try {
    // the designed formats of Sale Bill (Manage Template Report list)
    await id.openManageTemplate(app);
    await id.chooseSaleBill(app);
    await id.ensureDesign(app, id.DESIGN);
    const designs = (await id.reportNames(page)).filter((n) => !/select|create new/i.test(n));
    await app.note(`Designed Sale Bill formats: [${designs.join(', ')}]`);

    // 1. Invoice Format = Invoice Template; Ctrl+F5
    await id.useBillLayout(app, 'template', TEMPLATE);
    await app.reload();
    // 2. Sale Bill list > the bill > Print > Select Format
    const t = await ids.printFromSaleList(app);
    await app.screenshot('FE_ID_007_template');
    expect(t.formats.length, 'Select Format is shown').toBeGreaterThan(0);
    expect(t.formats, 'the template is offered').toContain(TEMPLATE);
    for (const d of designs) expect(t.formats, `design ${d} is not offered with Invoice Template`).not.toContain(d);
    await id.closePrint(app);

    // 3. Invoice Format = Invoice Design; Ctrl+F5; print again
    await id.useBillLayout(app, 'designer', id.DESIGN);
    await app.reload();
    const d = await ids.printFromSaleList(app, t.billNo);
    await app.screenshot('FE_ID_007_designer');
    expect(d.formats, 'the design is offered').toContain(id.DESIGN);
    for (const o of d.formats) expect(designs, `${o} is a designed format`).toContain(o);
    await id.closePrint(app);
  } finally {
    // 4. Restore the original Invoice Format
    await id.putBackBillLayout(app);
  }
});
