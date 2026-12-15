// FE_ID_035: Saving any Sale Bill design re-points parties that have a ledger-wise format   (P1, Integration; CONFLICT)
// Expected (business rule MBC-12465): the ledger-wise format has top priority and should stay QA_ID_PartyFmt; report a
//           defect if the party format changes (code: SaveUpdateprint always runs SetDefaultTemplate, which moves every
//           ledger with a ledger-wise format of that report type to the saved template, i.e. to QA_ID_Other).
// CONFLICT (Summary sheet): Jira MBC-12465 vs code (KB D2). This spec asserts the business rule (party keeps
//   QA_ID_PartyFmt); a failure = the suspected bug, to report.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist. Preconditions (test data of the company): ledger QA_Party_LedgerFmt whose ledger-wise Sale Bill
// format is QA_ID_PartyFmt (Ledger > Other > format); custom design QA_ID_Other; bills print with templates (Manage
// Invoice Layout > Sale > Bill = Invoice Template, put back). The precondition is checked through the print (step 1).
// TODO live: step 3 'open the ledger, check its invoice format' is read through the print of a new bill (the ledger
// screen's format field is not in the KB); the ledger's format must be set by hand once (QA_ID_PartyFmt is made here if
// missing, the ledger assignment is not).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const PARTY = 'QA_Party_LedgerFmt';
const PARTY_FMT = 'QA_ID_PartyFmt';
const OTHER = 'QA_ID_Other';

test('Design save keeps a ledger-wise format → print a bill of QA_Party_LedgerFmt → QA_ID_PartyFmt → Invoice Template → Sale Bill → pencil on QA_ID_Other → change Title Text → Save (no Save as Template) → new bill of QA_Party_LedgerFmt → still QA_ID_PartyFmt',
  { tag: ['@FE_ID_035', '@p1', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_035', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  try {
    await id.openSaleBillTemplates(app);
    await ids.ensureCustom(app, PARTY_FMT);
    await ids.ensureCustom(app, OTHER);
    await id.useBillLayout(app, 'template', OTHER);

    // 1. A sale bill of QA_Party_LedgerFmt: the format used is the ledger-wise one
    await id.saveSaleBill(app, PARTY);
    const before = await ids.selectedFormat(page);
    await id.closePrint(app);
    await id.leaveSaleBill(app);
    expect(before, `precondition: ${PARTY} prints with its ledger-wise format ${PARTY_FMT} (set it on the ledger first)`).toBe(PARTY_FMT);

    // 2. Pencil on QA_ID_Other; change Title Text; Save without 'Save as Template'
    await id.openSaleBillTemplates(app);
    await ids.editCustom(app, OTHER);
    await ids.setTitle(app, `QA Other ${String(Date.now()).slice(-4)}`);
    expect(await page.locator(ids.SAVE_AS_TEMPLATE).isChecked().catch(() => false), "'Save as Template' is not ticked").toBe(false);
    await ids.saveButton(page).click({ timeout: 90000 });
    await app.waitText('Template Saved Successfully');
    await page.locator(ids.TITLE).waitFor({ state: 'hidden', timeout: 30000 });

    // 3. A new sale bill of the party: the format used
    await id.saveSaleBill(app, PARTY);
    const after = await ids.selectedFormat(page);
    await app.screenshot('FE_ID_035');
    await id.closePrint(app);
    await id.leaveSaleBill(app);
    await app.note(`Ledger-wise format of ${PARTY}: before ${before}, after saving ${OTHER}: ${after}`);
    expect(after, `the ledger-wise format stays ${PARTY_FMT} (moved to ${OTHER} = defect, KB D2)`).toBe(PARTY_FMT);
  } finally {
    await id.putBackBillLayout(app);
  }
});
