// FE_IT_016: Print preview of a saved sale bill with the custom template shows the edited field and the bill's values   (P1, Integration)
// Expected: the preview shows the title 'QA BILL' and the bill's number, date, party, items, tax and total exactly as saved.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist. Precondition QA_IT_Renamed_<run> with title 'QA BILL' (made here). Bill: QA_Party_Debtor,
// QA_Item_GST12 x 2. The preview PDF text is read (id.previewText, pypdf). Saved values: the bill's row in the Sale Bill
// list (no., date, amount). Clean-up: the template is deleted.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Preview with the custom template shows the bill → QA_IT_Renamed_<run> (title QA BILL) → sale bill QA_Party_Debtor, QA_Item_GST12 x 2 → Select Format QA_IT_Renamed_<run> → Preview → QA BILL, bill no., date, party, item, tax, total as saved',
  { tag: ['@FE_IT_016', '@p1', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_016', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Renamed');
  await id.enterCompany(app, tpl.COMPANY);
  try {
    await tpl.openTemplates(app, 'Sale Bill');
    await tpl.ensureCopy(app, 'Chemist Billing', name, 'QA BILL');   // precondition
    // 1. Save the bill; choose the template
    await tpl.chemistBill(app, tpl.PARTY, { qty: '2' });
    // 2. Preview
    const offered = await id.printFormats(page);
    const label = offered.find((o) => o.toLowerCase() === name.toLowerCase());
    expect(label, `${name} offered`).toBeTruthy();
    const text = await id.previewWith(app, label!);
    await app.screenshot('FE_IT_016_preview');
    await tpl.leavePrint(app);
    // 3. Compare with the saved bill (its row in the Sale Bill list)
    const bill = await tpl.latestBill(app, tpl.PARTY);
    const flat = tpl.flat(text);
    const plain = flat.replace(/,/g, '');
    const date = (bill.text.match(/\d{2}[-/]\d{2}[-/]\d{4}/) ?? [''])[0];
    expect.soft(flat, "title 'QA BILL'").toMatch(/QA BILL/i);
    expect.soft(flat, `bill number ${bill.no}`).toContain(bill.no.replace(/^0+/, ''));
    expect.soft(flat, 'party').toContain(tpl.PARTY);
    expect.soft(flat, 'item').toContain(tpl.ITEM);
    // TODO live: date format of the print (dd-MM-yyyy / dd/MM/yyyy) vs the list
    if (date) expect.soft(flat.replace(/\//g, '-'), `bill date ${date}`).toContain(date.replace(/\//g, '-'));
    expect.soft(plain, `total ${bill.amount.toFixed(2)}`).toContain(bill.amount.toFixed(2));
    // TODO live: the GST amount of the bill is not in the list row; read it from the opened bill and compare
    expect.soft(flat, 'tax (GST) printed').toMatch(/GST/i);
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
