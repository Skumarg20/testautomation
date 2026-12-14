// FE_ID_007: Invoice Template offers only templates at print; Invoice Designer offers only designed formats
// Source: Downloads/invoice_design_2_reviewed.xlsx - reviewer: "Not proper - we have now invoice layout option": the
//   'Control Room > Configure > search Invoice > Invoice Format' steps are Control Room > Manage Invoice Layout > Sale >
//   Bill > Invoice Template / Invoice Designer + Format Name.
// Module: utilities (Invoice Designer)   Priority: p2   Type: Functional
// Preconditions: at least one invoice design (QA_ID_Sale_01) and one invoice template (Chemist Billing) for Sale Bill
// Expected: Invoice Template: only templates are offered at Select Format; Invoice Designer: only designed formats.
//           Put back: the Bill row as it was.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

test('Print offers only the chosen kind of format → Manage Invoice Layout Bill = Invoice Template → save sale bill → Select Format lists templates only → Bill = Invoice Designer QA_ID_Sale_01 → save sale bill → Select Format lists designs only → put back',
  { tag: ['@FE_ID_007', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_007', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  try {
    await id.openManageTemplate(app);
    await id.chooseSaleBill(app);
    await id.ensureDesign(app, id.DESIGN);
    const designs = (await id.reportNames(page)).filter((n) => !/select|create new/i.test(n));

    // 1. Manage Invoice Layout: Bill = Invoice Template; the Format Name list offers the templates
    await id.openInvoiceLayout(app, 'Sale');
    const r = await id.readLayoutRow(page, 'Bill');
    await app.note(`Bill row before: ${JSON.stringify(r)}`);
    await id.closeLayout(page);
    await id.useBillLayout(app, 'template', 'Chemist Billing');

    // 2. Save a bill; Select Format
    await id.saveSaleBill(app, 'QA_Party_Debtor');
    const offeredT = await id.printFormats(page);
    await app.note(`Invoice Template: Select Format offers [${offeredT.join(', ')}]`);
    await app.screenshot('FE_ID_007_template');
    expect(offeredT, 'the template is offered').toContain('Chemist Billing');
    for (const d of designs) expect(offeredT, `design ${d} is not offered with Invoice Template`).not.toContain(d);
    await id.closePrint(app);
    await id.leaveSaleBill(app);

    // 3. Bill = Invoice Designer; repeat the print
    await id.useBillLayout(app, 'designer', id.DESIGN);
    await id.saveSaleBill(app, 'QA_Party_Debtor');
    const offeredD = await id.printFormats(page);
    await app.note(`Invoice Designer: Select Format offers [${offeredD.join(', ')}]`);
    await app.screenshot('FE_ID_007_designer');
    expect(offeredD, 'the design is offered').toContain(id.DESIGN);
    expect(offeredD, 'the template is not offered with Invoice Designer').not.toContain('Chemist Billing');
    for (const o of offeredD) expect(designs, `${o} is a designed format`).toContain(o);
    await id.closePrint(app);
    await id.leaveSaleBill(app);
  } finally {
    // 4. Put back
    await id.putBackBillLayout(app);
  }
});
