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

  // 1-2. Master > Ledger > create QA_Party_Fmt under Sundry Debtors; Others > Invoice Format = Full-Page; Save
  await tpl.setPartyFormat(app, fmtParty, 'Full-Page', true);

  // 3. Bill for QA_Party_Fmt
  await tpl.chemistBill(app, fmtParty);
  expect(await tpl.selectedFormat(page), `${fmtParty}: Full-Page after save`).toBe('Full-Page');
  await tpl.leavePrint(app);
  // 4. Bill for QA_Party_Debtor
  await tpl.chemistBill(app, tpl.PARTY);
  expect(await tpl.selectedFormat(page), `${tpl.PARTY}: company default after save`).toBe(def!.name);
  await tpl.leavePrint(app);

  // 5. From the Sale Bill list
  const b1 = await tpl.latestBill(app, fmtParty);
  await tpl.printFromList(app, b1.no);
  expect(await tpl.selectedFormat(page), `${fmtParty}: Full-Page from the list`).toBe('Full-Page');
  await app.screenshot('FE_IT_008_list_fmt');
  await id.closePrint(app);
  const b2 = await tpl.latestBill(app, tpl.PARTY);
  await tpl.printFromList(app, b2.no);
  expect(await tpl.selectedFormat(page), `${tpl.PARTY}: company default from the list`).toBe(def!.name);
  await app.screenshot('FE_IT_008_list_debtor');
  await id.closePrint(app);
});
