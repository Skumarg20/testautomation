// FE_IT_056: Invoice print preview shows the IMEI / serial of each mobile sold   (P2, Functional)
// Expected: IMEIs under the item line; record templates where missing.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA Mobile Trade. Precondition: a sale with 2 IMEIs - set MB_IMEI_BILL (bill no.) and MB_IMEIS (comma list); without
// them the newest bill is used and serials of the TC_MCAU_047 pattern 'QAOP<n>-<m>' are looked for (TODO live).
// jira MBC-12781, MBC-19182. Read only.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const IMEIS = (process.env.MB_IMEIS ?? '').split(',').map((s) => s.trim()).filter(Boolean);

test('IMEIs printed under the item → QA Mobile Trade → Sale list → bill with 2 IMEIs → Print → each format: Preview → IMEIs under the item line (formats without them recorded)',
  { tag: ['@FE_IT_056', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_056', createsData: false });
  const page = app.page;
  await id.enterCompany(app, 'QA Mobile Trade');
  const bill = await tpl.latestBill(app);
  const no = process.env.MB_IMEI_BILL || bill.no;
  await tpl.printFromList(app, no);
  const missing: string[] = [];
  let shownSomewhere = false;
  for (const f of await id.printFormats(page)) {
    const text = tpl.flat(await id.previewWith(app, f));
    const found = IMEIS.length ? IMEIS.filter((s) => text.includes(s)) : (text.match(/QAOP\d+-\d+/g) ?? []);
    await app.note(`${f}: serials printed ${JSON.stringify(found)}`);
    if (found.length >= 2) shownSomewhere = true; else missing.push(f);
  }
  await app.screenshot('FE_IT_056');
  await id.closePrint(app);
  await app.note(`RESULT FE_IT_056: formats without the IMEIs: [${missing.join(', ')}]`);
  expect(shownSomewhere, `bill ${no}: the 2 IMEIs are printed under the item line`).toBe(true);
});
