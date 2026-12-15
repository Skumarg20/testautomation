// FE_IT_009: Set as Default of a new template rewrites the template of parties that already had their own format   (P1, Edge)
// Expected: RECORD THE RESULT (Conflict). Code: SetDefaultTemplate updates ledgermaster.templateLinkId for the company /
//           report type where templateLinkId > 0 and InvoiceFormat1 = 1, so the party would now print with
//           'Pharma Full Page'. Jira MBC-12465 says the party format must win. Lead decides after the run.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Conflict). Module: utilities (Invoice Template)
// Company QA GST Chemist. Data: a NEW ledger QA_Party_Fmt_<run> with Invoice Format 'Full-Page' (precondition of the case,
// made here); new default 'Pharma Full Page'. Put back: the original default and the party's 'Full-Page'.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Set as Default vs a party format (record) → QA_Party_Fmt with Full-Page → Invoice Template → Sale Bill → Pharma Full Page Set as Default → Ctrl+F5 → ledger Others Invoice Format read → bill for QA_Party_Fmt: Select Format read → restore default and party format',
  { tag: ['@FE_IT_009', '@p1', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_009', createsData: true });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  const fmtParty = tpl.runName('QA_Party_Fmt');
  // Precondition: QA_Party_Fmt has Invoice Format 'Full-Page'
  await tpl.setPartyFormat(app, fmtParty, 'Full-Page', true);
  await tpl.openTemplates(app, 'Sale Bill');
  const was = await tpl.defaultCard(page);
  await app.note(`Sale Bill default before = ${JSON.stringify(was)}`);
  try {
    // 1. Set as Default on 'Pharma Full Page'
    await tpl.showMore(app);
    await tpl.setAsDefault(app, 'predef', 'Pharma Full Page');
    // 2. Ctrl+F5
    await tpl.ctrlF5(app);
    // 3. Ledger QA_Party_Fmt > Others > Invoice Format
    const ledgerFmt = await tpl.readPartyFormat(app, fmtParty);
    // 4. Bill for QA_Party_Fmt; Select Format
    await tpl.chemistBill(app, fmtParty);
    const printed = await tpl.selectedFormat(page);
    await app.screenshot('FE_IT_009_print');
    await tpl.leavePrint(app);
    // Conflict: no pass/fail on which format wins - the observed result is recorded for the lead
    const verdict = printed === 'Full-Page' ? 'party format kept (Jira MBC-12465 behaviour)'
      : printed === 'Pharma Full Page' ? 'party re-pointed to the new default (code doc 5.4 behaviour)' : `other format '${printed}'`;
    await app.note(`RESULT FE_IT_009: ledger Others shows '${ledgerFmt}', Print window preselects '${printed}': ${verdict}`);
    test.info().annotations.push({ type: 'conflict', description: `ledger '${ledgerFmt}', print '${printed}': ${verdict}` });
    expect(printed, 'a format is preselected').not.toBe('');
  } finally {
    // 5. Restore: default back to the original; QA_Party_Fmt back to 'Full-Page'
    await tpl.putBackDefault(page, 'Sale Bill', was, was?.name === 'Pharma Full Page' ? [] : ['Pharma Full Page']);
    await tpl.putBackPartyFormat(app, fmtParty, 'Full-Page');
  }
});
