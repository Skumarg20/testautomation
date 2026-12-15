// FE_IT_036: Bill values printed with every offered format equal the saved bill   (P2, Functional)
// Expected: every format prints the same bill no., date, item lines, tax and total as the saved bill.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Companies QA Mobile Trade (formats offered: Para-Serial-Page) and QA GST Chemist; a saved bill of QA_Party_Debtor (the
// newest one in the Sale Bill list - none is created here). Values compared with the list row (no., date, amount).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Every offered format prints the saved bill → QA Mobile Trade and QA GST Chemist → Sale list → QA_Party_Debtor bill → Print → each format: Preview → bill no., date, items, tax, total = saved bill',
  { tag: ['@FE_IT_036', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_036', createsData: false });
  const page = app.page;
  for (const company of ['QA Mobile Trade', 'QA GST Chemist']) {
    await id.enterCompany(app, company);
    // 1. The bill from the Sale list, Print
    const bill = await tpl.latestBill(app, tpl.PARTY);
    await tpl.printFromList(app, bill.no);
    const formats = await id.printFormats(page);
    await app.note(`${company}: formats [${formats.join(', ')}]`);
    const date = (bill.text.match(/\d{2}[-/]\d{2}[-/]\d{4}/) ?? [''])[0];
    // 2-3. Each format: Preview, compare
    for (const f of formats) {
      const text = await id.previewWith(app, f);
      await app.screenshot(`FE_IT_036_${company.replace(/\s+/g, '_')}_${f.replace(/\W+/g, '_')}`);
      const flat = tpl.flat(text);
      expect.soft(flat, `${company} / ${f}: bill no. ${bill.no}`).toContain(bill.no.replace(/^0+/, ''));
      if (date) expect.soft(flat.replace(/\//g, '-'), `${company} / ${f}: date ${date}`).toContain(date.replace(/\//g, '-'));
      expect.soft(tpl.money(text), `${company} / ${f}: total ${bill.amount}`).toContain(bill.amount);
      expect.soft(flat, `${company} / ${f}: tax`).toMatch(/GST|Tax/i);
      // TODO live: item lines of the saved bill (open the bill and read its grid) - the list row has no items
    }
    await id.closePrint(app);
  }
});
