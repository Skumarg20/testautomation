// FE_ID_025: Delete the custom design that is the Sale Bill default and print a bill   (P1, Edge; risk case)
// Expected: the client and the delete procedure do not check whether the design is the default (soft delete only).
//           Which template prints afterwards is not documented - record it; a blank or failed print is a defect.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist. Preconditions: Invoice Format = Invoice Template (= Manage Invoice Layout > Sale > Bill =
// Invoice Template; put back at the end); custom design QA_ID_Def_HTML (made when missing) set as Sale Bill default
// with its card's 'Set as Default'; a saved sale bill (the newest bill of the Sale Bill list).
// Step 3 'restore a default template': the card that was default before the test is set as default again.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const NAME = 'QA_ID_Def_HTML';

test('Delete the default custom design → Invoice Template → Sale Bill → QA_ID_Def_HTML Set as Default → Bill layout = Invoice Template → trash → Yes → deleted → Sale Bill list → Print → Select Format → Preview → format recorded, print not blank → restore default',
  { tag: ['@FE_ID_025', '@p1', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_025', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  let original = '';
  try {
    await id.openSaleBillTemplates(app);
    original = await ids.defaultCard(page);
    await app.note(`Sale Bill default before the test: "${original || '(not found - TODO live: default mark)'}"`);
    await ids.ensureCustom(app, NAME);
    await id.useBillLayout(app, 'template', NAME);
    await id.openSaleBillTemplates(app);
    await ids.setCardDefault(app, NAME);
    expect(await ids.defaultCard(page), 'precondition: QA_ID_Def_HTML is the default').toBe(NAME);

    // 1. Trash on the default design > Yes: accepted (no default check)
    const said = await ids.trashCard(app, NAME, 'Yes');
    expect(said, 'the delete of the default design is accepted').toMatch(/Record deleted successfully/i);
    expect(await id.customNames(page), 'the card is gone').not.toContain(NAME);

    // 2. Print the saved bill from the Sale Bill list > Select Format > Preview
    const p = await ids.printFromSaleList(app);
    await app.note(`After deleting the default: formats offered [${p.formats.join(', ')}], pre-selected "${p.selected}"`);
    expect(p.formats, 'the deleted design is not offered').not.toContain(NAME);
    const text = await ids.previewOpen(app);
    await app.screenshot('FE_ID_025_print');
    await app.note(`Printed text starts: ${text.replace(/\s+/g, ' ').slice(0, 200)}`);
    expect(text.replace(/\s+/g, '').length, 'the print is not blank (blank/failed = defect)').toBeGreaterThan(20);
    await id.closePrint(app);
  } finally {
    // 3. Restore a default template, then the Bill layout
    if (original && original !== NAME) await ids.restoreDefaultCard(page, original);
    await id.putBackBillLayout(app);
  }
});
