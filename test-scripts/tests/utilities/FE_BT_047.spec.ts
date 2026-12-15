// FE_BT_047: Current Date and Current Time on the label are today in dd/MM/yyyy and Indian time   (P3, Functional)
// Expected: Date = today dd/MM/yyyy; time = current IST time.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 48; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; template with Current Date, Current Time
// Test data (sheet): -
// Sheet notes: Code adds 5.5 h to server time: right only if the server clock is UTC. A 5:30 offset means the bug is back.
// Company QA GST Chemist; data: template with Current Date and Current Time made per run and deleted; QA_Item_GST12 Print Qty 1
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: field captions 'Current Date' / 'Current Time'; time compared within 10 minutes, 12/24 h both accepted
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Current Date and Current Time on the label are today dd/MM/yyyy and IST → template with Item Name, Current Date, Current Time → print one label → Preview → date = today dd/MM/yyyy, time = now in IST (a 5:30 offset = bug back)',
  { tag: ['@FE_BT_047', '@p3', '@utilities', '@barcode', '@label-content-date-time'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_047', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Now');
  try {
    await bc.ensureTemplate(app, name, ['Item Name', 'Current Date', 'Current Time']);
    await bc.openPrintBarcode(app);
    await bc.itemWise(app, [bc.ITEM1]);
    await bc.setPrintQty(app, bc.rowOf(await bc.gridRows(app), bc.ITEM1)!._row, 1);
    await bc.pressPrint(app);
    await bc.chooseFormat(app, name);
    const pdf = await bc.preview(app, 'FE_BT_047');
    const ist = new Date(Date.now() + (330 + new Date().getTimezoneOffset()) * 60000);
    const p2 = (n: number) => String(n).padStart(2, '0');
    const today = `${p2(ist.getDate())}/${p2(ist.getMonth() + 1)}/${ist.getFullYear()}`;
    expect(pdf.text, `Current Date ${today}`).toContain(today);
    const m = pdf.text.match(/\b(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i);
    expect(m, 'a time is printed').toBeTruthy();
    let h = Number(m![1]) % 12;
    if (!m![3]) h = Number(m![1]);
    else if (/pm/i.test(m![3])) h += 12;
    const printed = h * 60 + Number(m![2]);
    const now = ist.getHours() * 60 + ist.getMinutes();
    const diff = Math.min(Math.abs(printed - now), 1440 - Math.abs(printed - now));
    await app.note(`printed ${m![0]}, IST now ${p2(ist.getHours())}:${p2(ist.getMinutes())}, difference ${diff} min`);
    expect(diff, 'Current Time = IST now (not 5:30 off)').toBeLessThanOrEqual(10);
    await bc.closeWindows(app, 4);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Now_'); });
  }
});
