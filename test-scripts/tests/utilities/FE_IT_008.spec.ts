// FE_IT_008: Party-wise Invoice Format on the ledger overrides the company default in the Print window   (P1, Integration)
// Expected: QA_Party_Fmt's bills preselect 'Full-Page' (after save and from the list); QA_Party_Debtor's bills preselect the
//           company default. Priority Ledger > Series > Default (jira MBC-12465).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist. Data: a NEW Sundry Debtors ledger QA_Party_Fmt_<run> per run with Others > Invoice Format =
// 'Full-Page'; QA_Party_Debtor without own format. Code: trxnprint.component.ts:131-156 (party format first for trxnType 2,
// account group 218524649 - assumed Sundry Debtors); ledger sub window sub.window.other.ts (InvoiceFormat1/2, templateLinkId).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Party format overrides the default → new ledger QA_Party_Fmt (Sundry Debtors) → Others → Invoice Format Full-Page → Save → bill for QA_Party_Fmt: Select Format Full-Page → bill for QA_Party_Debtor: company default → from the Sale Bill list the same',
  { tag: ['@FE_IT_008', '@p1', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_008', createsData: true });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  await tpl.openTemplates(app, 'Sale Bill');
  const def = await tpl.defaultCard(page);
  await app.note(`Company Sale Bill default = ${JSON.stringify(def)}`);
  expect(def, 'precondition: a company default is marked').not.toBeNull();
  expect(def!.name, "precondition: the default is not 'Full-Page' (else the case proves nothing)").not.toBe('Full-Page');
  const fmtParty = tpl.runName('QA_Party_Fmt');

  // Test data (live 17-Dec-2026): Invoice Format offers only company (Custom) templates - a 'Full-Page' copy is made when absent
  await tpl.ensureCustomTemplate(app, 'Sale Bill', 'Full-Page');
  // 1-2. Master > Ledger > create QA_Party_Fmt under Sundry Debtors; Others > Invoice Format = Full-Page; Save
  await tpl.setPartyFormat(app, fmtParty, 'Full-Page', true);

  // 3. Bill for QA_Party_Fmt (its after-save preview is kept to compare with the list print)
  await tpl.chemistBill(app, fmtParty);
  expect(await tpl.selectedFormat(page), `${fmtParty}: Full-Page after save`).toBe('Full-Page');
  const no1 = tpl.lastBillNo;
  const prev1 = await tpl.previewPdf(app);
  expect(tpl.flat(prev1), `the after-save preview is the print of bill ${no1}`).toContain(no1);
  await tpl.leavePrint(app);
  // 4. Bill for QA_Party_Debtor
  await tpl.chemistBill(app, tpl.PARTY);
  expect(await tpl.selectedFormat(page), `${tpl.PARTY}: company default after save`).toBe(def!.name);
  const no2 = tpl.lastBillNo;
  const prev2 = await tpl.previewPdf(app);
  expect(tpl.flat(prev2), `the after-save preview is the print of bill ${no2}`).toContain(no2);
  await tpl.leavePrint(app);

  // 5. From the Sale Bill list. Live 17-Dec-2026: the list prints straight away (no Select Format window), so when no
  // window comes the printed content must be the after-save preview of the same bill (same format, same values)
  let first = true;
  for (const [party, want, prev, no, shot] of [[fmtParty, 'Full-Page', prev1, no1, 'FE_IT_008_list_fmt'], [tpl.PARTY, def!.name, prev2, no2, 'FE_IT_008_list_debtor']] as const) {
    // live 18-Dec-2026 (r8): after the first list print the list stayed on the first bill (still selected) and the second
    // row's Print icon printed nothing - reload so the second list print starts from a fresh Sale Bill list
    if (!first) await tpl.ctrlF5(app);
    first = false;
    const b = await tpl.latestBill(app, party, no);
    const lp = await tpl.listPrint(app, b.no);
    await app.screenshot(shot);
    if (lp.format !== null) {
      expect(lp.format, `${party}: ${want} from the list`).toBe(want);
      await id.closePrint(app);
    } else {
      expect(prev.trim(), `${party}: the after-save preview of ${want} was read`).not.toBe('');
      expect(tpl.flat(lp.text), `${party}: the list print is the ${want} print of the bill (same as its after-save preview)`).toBe(tpl.flat(prev));
    }
  }
});
