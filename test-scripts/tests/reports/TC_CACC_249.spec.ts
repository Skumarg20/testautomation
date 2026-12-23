// TC_CACC_249: Outstanding report With / Without P.D.C. changes whether PDC amounts reduce the outstanding   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_Party_CACC_249_<time> (the sheet's QA_Party_Debtor) with
// a credit bill of 1,000 (QA_Item_Exempt 20 x 50) and an undeposited P.D.Cheques receipt of 400 Agst that bill
// (rs.pdcReceipt). Expected: With P.D.C.: PDC 400, net 600; Without: the bill shows 1,000.
// Data notes: company QA GST Billing General (os.COMPANY). 'PDC Management System' = Yes (needed for the PDC receipt screen,
// as accounting/FE_OS_057) and the Configure setting 'Outstanding Report Configuration > With/Without P.D.C.' (262) are set
// by the test and put back by the fixture.
// QUESTION: the sheet says 262 = Yes / No; FE_OS_057 assumes the options 'With' / 'Without'. The option is taken from the
// setting's own list: 'Yes' or 'With' for Yes, 'No' or 'Without' for No.
// QUESTION: the PDC receipt screen (/transaction/voucher/pdc-receipt/63) cheque cells and the PDC / net column headers are
// not recorded live (found by header text /P.D.C/ and /actual|net/).
// Destructive: creates a party, a sale bill and a PDC receipt in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';
import * as cr from '../../lib/controlRoom';

const PDC = 'Outstanding Report Configuration > With/Without P.D.C.';
const pdcHead = (h: string) => /p\.?\s*d\.?\s*c|post\s*dated/i.test(h);
const netHead = (h: string) => /actual|net/i.test(h);

/** The option of the PDC setting that means Yes (With) or No (Without). */
async function option(app: App, yes: boolean): Promise<string> {
  const opts = (await cr.readSetting(app.page, PDC)).options;
  await app.note(`${PDC} options: ${JSON.stringify(opts)}`);
  const re = yes ? /^(yes|with)$/i : /^(no|without)$/i;
  return opts.find((o) => re.test(o.trim())) ?? (yes ? 'Yes' : 'No');
}

test('Outstanding report With / Without P.D.C. changes whether PDC amounts reduce the outstanding',
  { tag: ['@TC_CACC_249', '@p2', '@reports', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_249', createsData: true });
  const party = os.freshName('QA_Party_CACC_249');
  let bill = '';

  await test.step('Precondition: QA_Party_Debtor: a bill of 1000 and an undeposited (uncleared) PDC receipt of 400 against it', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('PDC Management System = Yes');
    bill = await os.saleBill(app, party, 1000, { create: true });
    await rs.pdcReceipt(app, party, 400, bill);
  });

  await test.step("1-2. Open Settings > Control Room > Configure and search 'Outstanding Report Configuration'; set 'With/Without P.D.C.' (262) = Yes; Save.", async () => {
    await app.setSetting(`${PDC} = ${await option(app, true)}`);
  });

  await test.step('3. Open Report > Combined Report > Accounts tab > Outstanding Report > Receivable > Ledger Wise for QA_Party_Debtor; note the bill amount and the PDC column.', async () => {
    await rs.billWise(app, party);
    const g = await rs.readGrid(app);
    await app.screenshot('TC_CACC_249_with');
    await app.note(`Columns: ${JSON.stringify(g.heads)}`);
    const row = rs.billRows(g).find((r) => r.BillNo === bill);
    expect(row, 'the bill is listed').toBeTruthy();
    const hp = g.heads.find(pdcHead);
    const hn = g.heads.find((h) => netHead(h) && !pdcHead(h));
    expect(hp, 'With P.D.C: a PDC column is shown').toBeTruthy();
    expect(os.num(row![hp!]), 'With P.D.C: PDC column shows 400').toBe(400);
    expect(hn, 'With P.D.C: the net outstanding is shown').toBeTruthy();
    expect(os.num(row![hn!]), "With P.D.C: the bill's outstanding is 600 net").toBe(600);
  });

  await test.step('4. Set 262 = No; Save; reopen the report.', async () => {
    await app.setSetting(`${PDC} = ${await option(app, false)}`);
    await rs.billWise(app, party);
    const g = await rs.readGrid(app);
    await app.screenshot('TC_CACC_249_without');
    const row = rs.billRows(g).find((r) => r.BillNo === bill);
    expect(row, 'the bill is listed').toBeTruthy();
    expect(os.num(row!['col:Outstanding']), 'Without P.D.C: the bill shows 1000').toBe(1000);
    expect(g.heads.filter(pdcHead), 'Without P.D.C: no PDC column reduces it').toEqual([]);
  });

  await rs.home(app);
});
