// FE_ID_049: Hindi item names print as text, not boxes, in an invoice design (MBC-16180)   (P2, Edge)
// Expected: the Hindi name prints as readable text (boxes = the MBC-16180 defect).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer)
// Company QA GST Chemist. Preconditions: item QA_Item_Hindi whose name / print name is 'क्यूए चावल' (company data, not
// made here); Invoice Format = Invoice Design (Manage Invoice Layout > Sale > Bill = Invoice Designer / QA_ID_Sale_01,
// put back). Test data: sale bill 1 x QA_Item_Hindi to QA_Party_Debtor.
// 'Readable text' = the PDF text layer of the preview holds the Hindi string (boxes / tofu would not extract as it).
// TODO live: whether QA_ID_Sale_01 prints the item name field (ItemsData name) - add it like FE_ID_047 if not.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const HINDI = 'क्यूए चावल';

test('Hindi item name in a design → Bill layout = Invoice Designer QA_ID_Sale_01 → sale bill 1 x QA_Item_Hindi → Preview with QA_ID_Sale_01 → क्यूए चावल printed as text, not boxes',
  { tag: ['@FE_ID_049', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_049', createsData: true });
  await id.enterCompany(app);
  try {
    await ids.openSaleDesign(app, id.DESIGN);
    await id.useBillLayout(app, 'designer', id.DESIGN);
    await ids.saleBillLines(app, ids.PARTY, [{ item: 'QA_Item_Hindi', qty: 1 }]);
    await app.waitText('Select Format');
    const text = await id.previewWith(app, id.DESIGN);
    await app.screenshot('FE_ID_049');
    await id.closePrint(app);
    await id.leaveSaleBill(app);
    await app.note(`Printed text around the item: ${text.replace(/\s+/g, ' ').slice(0, 300)}`);
    expect(text.normalize('NFC'), 'the Hindi name prints as readable text').toContain(HINDI.normalize('NFC'));
    expect(text, 'no replacement boxes in the print').not.toMatch(/[□�]/);
  } finally {
    await id.putBackBillLayout(app);
  }
});
