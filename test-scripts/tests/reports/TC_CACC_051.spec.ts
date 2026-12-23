// TC_CACC_051: On Account party appears in outstanding with a single net balance, no bill rows   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: careportal:308672, jira:MBC-14488, jira:MBC-14261.
// Test data the script makes itself: a NEW Sundry Debtors ledger with Balancing Method = On Account (QA_Party_OnAcc_051_<time>,
// the sheet's QA_Party_OnAcc with the run time), two credit sale bills of 1,000 and 500 and one cash receipt of 300 (no
// adjustment window). Outstanding = 1,000 + 500 - 300 = 1,200 Dr.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). The ledger is made from the
// Select Party window of a sale bill (rs.newLedger, On Account option TODO live there) instead of Master > Ledger: same
// ledger form. Receipt: rs.receiptNoAdjust.
// QUESTION (sheet: UNVERIFIED): whether an On Account party shows as one net line or as bill rows; the case title expects
// one net balance line and no bill rows, so that is asserted.
// Destructive: creates one ledger, two sale bills and one receipt in the QA company (kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('On Account party appears in outstanding with a single net balance, no bill rows',
  { tag: ['@TC_CACC_051', '@p2', '@reports', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_051', createsData: true });
  const party = os.freshName('QA_Party_OnAcc_051');
  const NET = 1000 + 500 - 300;
  const bills: string[] = [];

  // precondition data
  await app.useCompany(os.COMPANY);
  await rs.newLedger(app, party, { onAccount: true });
  bills.push(await os.saleBill(app, party, 1000));
  bills.push(await os.saleBill(app, party, 500));
  expect(await rs.receiptNoAdjust(app, party, 300), 'the receipt of 300 opens no adjustment window').toBe(false);

  await test.step('1. Open Report > Outstanding Report > Receivable > Ledger Wise (Accounts tab)', async () => {
    await rs.openReport(app, 'receivable');
  });

  await test.step("2. Press Enter on the filter (F7 'Show All Ledger' if the list is empty)", async () => {
    await app.press('Enter', { optional: true, target: 'input#SearchBox >> visible=true', note: 'Enter on the filter' });
    await app.sleep(2);
  });

  await test.step('3. Find QA_Party_OnAcc in the list and open it (Enter)', async () => {
    expect(await rs.findParty(app, party), `${party} appears in Outstanding Receivable (it is not missing)`).toBe(true);
    const bal = await rs.listBalance(app, party);
    await app.note(`List balance of ${party}: '${bal}'`);
    expect(os.num(bal), `its outstanding = 1000 + 500 - 300 = ${NET}`).toBe(NET);
    expect(bal, 'on the Dr side').not.toMatch(/cr/i);
    const cellX = `xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="${party}"]`;
    await app.click(cellX, { note: `Party ${party}` });
    await app.press('Enter', { target: cellX, note: 'Open the party' });
    await app.waitText(`${party}- Outstanding`, { note: "the party's outstanding view (title as seen live, os.outstanding)" });
    await app.sleep(3);
  });

  await test.step('4. See whether the party shows one net balance line or separate bill rows', async () => {
    const g = await rs.readGrid(app);
    await app.screenshot('TC_CACC_051');
    const lines = g.rows.filter((r) => !/grand\s*total/i.test(Object.values(r).join(' ')) && os.num(r['col:Outstanding']) !== 0);
    await app.note(`Lines of ${party}: ${JSON.stringify(lines.map((r) => Object.values(r).join(' | ')))}`);
    expect(lines.length, 'one net balance line').toBe(1);
    expect(os.num(lines[0]['col:Outstanding']), `the line is the net ${NET}`).toBe(NET);
    for (const b of bills) expect(lines.some((r) => (r['col:BillNo'] || '').split(/\s+/)[0] === b), `no bill row for bill ${b}`).toBe(false);
  });

  await test.step('5. Open Master > Accounts Master > Ledger and note the party balance', async () => {
    const led = await om.ledgerBalance(app, party);
    await app.note(`Ledger balance of ${party}: '${led}'`);
    expect(os.num(led), `the ledger balance is ${NET}`).toBe(NET);
    expect(led, 'Dr').toMatch(/dr/i);
  });

  await os.home(app);
});
