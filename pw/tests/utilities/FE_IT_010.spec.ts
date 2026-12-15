// FE_IT_010: Series-wise format from Manage Invoice Layout is used before the company default but after the party format   (P2, Integration)
// Expected: QA_S2 bill: 'Full-Page'; other series: company default; QA_S2 bill of QA_Party_Fmt: the party format.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist with two sale series (Control Room 'Multi Series' = Yes, series QA_S2 - must exist; not created
// by the test). Company default e.g. 'Chemist Billing'; QA_Party_Fmt_<run> with party format 'Pharma Full Page' (made here).
// Manage Invoice Layout is opened from Control Room (row 'Manage Invoice Layout', #btn4567 - lib/invoiceDesign.ts); the
// row of series QA_S2 is looked up by its text. Put back: the series row as it was.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const SERIES = 'QA_S2';

test('Series format before default, after party → Manage Invoice Layout → Sale > Bill row of series QA_S2: Invoice Template, Format Full-Page → Save → Ctrl+F5 → QA_S2 bill: Full-Page → other series bill: default → QA_S2 bill of QA_Party_Fmt: party format → undo the row',
  { tag: ['@FE_IT_010', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_010', createsData: true });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  await app.ensureSetting('Multi Series = Yes');
  await tpl.openTemplates(app, 'Sale Bill');
  const def = await tpl.defaultCard(page);
  await app.note(`Company default = ${JSON.stringify(def)}`);
  const fmtParty = tpl.runName('QA_Party_Fmt');
  await tpl.setPartyFormat(app, fmtParty, 'Pharma Full Page', true);

  // 1. Manage Invoice Layout, Sale > the Bill row of series QA_S2
  // TODO live: how a series shows in the grid (Sub Modules text 'Bill - QA_S2'? a series column?)
  await id.openInvoiceLayout(app, 'Sale');
  const rowText = await page.locator('ngb-modal-window', { hasText: 'Manage Invoice Layout' }).last().locator('div[col-id="menutext"]').allInnerTexts();
  const sub = rowText.map((s) => s.trim()).find((s) => s.includes(SERIES));
  expect(sub, `precondition: a Sale row for series ${SERIES} in Manage Invoice Layout (rows: ${rowText.join(' | ')})`).toBeTruthy();
  const before = await id.readLayoutRow(page, sub!);
  try {
    await id.setLayoutRow(app, sub!, 'template', 'Full-Page');
    await id.closeLayout(page);
    // 2. Ctrl+F5
    await tpl.ctrlF5(app);
    // 3. QA_S2 bill for QA_Party_Debtor
    await tpl.chemistDoc(app, { series: SERIES });
    expect(await tpl.selectedFormat(page), `${SERIES} bill: Full-Page`).toBe('Full-Page');
    await tpl.leavePrint(app);
    // 4. Bill in the other series
    await tpl.chemistDoc(app, {});
    expect(await tpl.selectedFormat(page), 'other series: company default').toBe(def!.name);
    await tpl.leavePrint(app);
    // 5. QA_S2 bill of QA_Party_Fmt (party format 'Pharma Full Page')
    await tpl.chemistDoc(app, { series: SERIES, party: fmtParty });
    expect(await tpl.selectedFormat(page), `${SERIES} bill of ${fmtParty}: the party format`).toBe('Pharma Full Page');
    await app.screenshot('FE_IT_010');
    await tpl.leavePrint(app);
  } finally {
    // 6. Undo the layout row
    try {
      await id.openInvoiceLayout(app, 'Sale');
      await id.setLayoutRow(app, sub!, before.designer ? 'designer' : 'template', before.format);
      await id.closeLayout(page);
    } catch (e) {
      console.log(`  [put back] FAILED: Manage Invoice Layout row '${sub}' back to ${JSON.stringify(before)} by hand. ${String(e).slice(0, 160)}`);
    }
  }
});
