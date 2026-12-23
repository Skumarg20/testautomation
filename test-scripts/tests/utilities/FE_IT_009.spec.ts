// FE_IT_009: Set as Default of a new template keeps the Invoice Format of a party that has its own format   (P1, Edge)
// Reviewer (templates cases.xlsx, 'Not Proper'): the expected result was not fixed ('Record the result'). By the priority rule
// (Jira MBC-12465: Ledger > Series > Default) the party format must win. Corrected steps below, word for word.
// Expected: after 'Pharma Full Page' is set as the Sale Bill default, ledger QA_Party_Fmt > Others still shows 'Full-Page' and
//           its bill preselects 'Full-Page' in Select Format. (Code doc 5.4 says SetDefaultTemplate re-points such parties to
//           the new default: if the app does that, this test fails and it is an app bug against MBC-12465.)
// Company QA GST Chemist. Data: ledger QA_Party_Fmt (Sundry Debtors) - created when absent (ensure step), its Invoice Format set
// to 'Full-Page' in step 1. Put back: the original Sale Bill default (finally) and QA_Party_Fmt's 'Full-Page'.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const PARTY_FMT = 'QA_Party_Fmt';

test("Party format wins over a new default → QA_Party_Fmt Others Invoice Format Full-Page → Invoice Template → Sale Bill → Show More → Pharma Full Page Set As Default → Ctrl+F5 → QA_Party_Fmt Others still Full-Page → bill for QA_Party_Fmt: Select Format Full-Page → old default set again",
  { tag: ['@FE_IT_009', '@p1', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_009', createsData: true });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  let was: { area: tpl.Area; name: string } | null = null;

  await test.step("1. Open ledger QA_Party_Fmt > Others, set Invoice Format = 'Full-Page' and save", async () => {
    // test data (live 17-Dec-2026): Invoice Format offers only company (Custom) templates - a 'Full-Page' copy is made when absent
    await tpl.ensureCustomTemplate(app, 'Sale Bill', 'Full-Page');
    await tpl.ensurePartyFormat(app, PARTY_FMT, 'Full-Page');
    expect(await tpl.readPartyFormat(app, PARTY_FMT), `${PARTY_FMT} > Others > Invoice Format saved as Full-Page`).toBe('Full-Page');
  });

  try {
    await test.step("2. Dashboard > Utilities & Tools > Invoice Template > Sale Bill > Show More > click 'Set As Default' on 'Pharma Full Page', then press Ctrl+F5", async () => {
      await tpl.openTemplates(app, 'Sale Bill');
      was = await tpl.defaultCard(page);
      await app.note(`Sale Bill default before = ${JSON.stringify(was)}`);
      expect(was, 'a Sale Bill default is marked (it is set again in step 5)').not.toBeNull();
      expect(was!.name, "precondition: the default is not already 'Pharma Full Page'").not.toBe('Pharma Full Page');
      await tpl.showMore(app);
      await tpl.setAsDefault(app, 'predef', 'Pharma Full Page');
      await tpl.openTemplates(app, 'Sale Bill');
      expect((await tpl.defaultCard(page))?.name, 'Pharma Full Page is now the Sale Bill default').toBe('Pharma Full Page');
      await tpl.ctrlF5(app);
    });

    await test.step("3. Open QA_Party_Fmt > Others: Invoice Format should still be 'Full-Page'", async () => {
      const ledgerFmt = await tpl.readPartyFormat(app, PARTY_FMT);
      expect(ledgerFmt, `${PARTY_FMT} > Others > Invoice Format stays Full-Page after a new default`).toBe('Full-Page');
    });

    await test.step("4. Save a bill for QA_Party_Fmt: Select Format should be 'Full-Page'", async () => {
      await tpl.chemistBill(app, PARTY_FMT);
      const printed = await tpl.selectedFormat(page);
      await app.screenshot('FE_IT_009_print');
      await tpl.leavePrint(app);
      expect(printed, `bill of ${PARTY_FMT}: Select Format is the party format Full-Page (MBC-12465)`).toBe('Full-Page');
    });
  } finally {
    await test.step('5. Set the old default again', async () => {
      await tpl.putBackDefault(page, 'Sale Bill', was, was && (was as { name: string }).name === 'Pharma Full Page' ? [] : ['Pharma Full Page']);
      await tpl.putBackPartyFormat(app, PARTY_FMT, 'Full-Page');
    });
  }
});
