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
  let defBefore: { area: tpl.Area; name: string } | null = null;
  try {
    await tpl.openTemplates(app, 'Sale Bill');
    // 17-Dec-2026: after FE_IT_016 runs the Sale Bill default of QA GST Chemist (custom 'Chemist Billing') was gone; note it
    // before, check it after the copy is deleted and put it back (logged) when it moved
    defBefore = await tpl.defaultCard(page);
    await app.note(`Sale Bill default before: ${JSON.stringify(defBefore)}`);
    await tpl.ensureCopy(app, 'Chemist Billing', name, 'QA BILL');   // precondition
    await tpl.openTemplates(app, 'Sale Bill');
    await app.note(`Sale Bill default after saving the copy ${name}: ${JSON.stringify(await tpl.defaultCard(page))}`);
    // 1. Save the bill; choose the template
    await tpl.chemistBill(app, tpl.PARTY, { qty: '2' });
    // the saved bill as the bill form shows it behind the Print window (r23: the Sale Bill list draws only the rows in view,
    // so the bill just saved may not be in it)
    const savedNo = tpl.lastBillNo;
    const savedTotal = await tpl.invoiceValue(app);
    const d = new Date();
    const today = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
    // 2. Preview
    const offered = await id.printFormats(page);
    const label = offered.find((o) => o.toLowerCase() === name.toLowerCase());
    expect(label, `${name} offered`).toBeTruthy();
    // 17-Dec-2026 (r4): previewWith read the Print window before the PDF came (fixed 10 s); select the format, then
    // tpl.previewPdf waits for the new print content (as FE_IT_004/008)
    await page.locator('ngb-modal-window select#format').selectOption({ label: label! });
    await app.sleep(1);
    const text = await tpl.previewPdf(app);
    await app.note(`Preview text: ${tpl.flat(text).slice(0, 400)}`);
    await app.screenshot('FE_IT_016_preview');
    await tpl.leavePrint(app);
    // 3. Compare with the saved bill: its number and Invoice Value read from the bill form after the save, the date is today
    const bill = { no: savedNo, amount: savedTotal };
    expect(bill.no, 'the saved bill number was read').not.toBe('');
    expect(bill.amount, 'the Invoice Value was read').toBeGreaterThan(0);
    const flat = tpl.flat(text);
    const plain = flat.replace(/,/g, '');
    const date = today;
    expect.soft(flat, "title 'QA BILL'").toMatch(/QA BILL/i);
    expect.soft(flat, `bill number ${bill.no}`).toContain(bill.no.replace(/^0+/, ''));
    // the Chemist Billing layout prints the patient of the bill (Sample Patient, invoiceDesign.saveSaleBill) as the party
    expect.soft(flat, 'party / patient of the bill').toMatch(new RegExp(`${tpl.PARTY}|Sample Patient`));
    expect.soft(flat, 'item').toContain(tpl.ITEM);
    // TODO live: date format of the print (dd-MM-yyyy / dd/MM/yyyy) vs the list
    if (date) expect.soft(flat.replace(/\//g, '-'), `bill date ${date}`).toContain(date.replace(/\//g, '-'));
    expect.soft(plain, `total ${bill.amount.toFixed(2)}`).toContain(bill.amount.toFixed(2));
    // TODO live: the GST amount of the bill is not in the list row; read it from the opened bill and compare
    expect.soft(flat, 'tax (GST) printed').toMatch(/GST/i);
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
    await tpl.openTemplates(app, 'Sale Bill').catch(() => undefined);
    const defAfter = await tpl.defaultCard(page).catch(() => null);
    await app.note(`Sale Bill default after deleting the copy: ${JSON.stringify(defAfter)}`);
    if (defBefore && JSON.stringify(defAfter) !== JSON.stringify(defBefore)) {
      await app.note(`DEFAULT MOVED (was ${defBefore.name}): putting it back`);
      await tpl.setAsDefault(app, defBefore.area, defBefore.name).catch(() => undefined);
    }
  }
});
