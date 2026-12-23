// TC_CACC_054: Edit Outstanding = Yes allows re-spreading bill balances without changing the total   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: careportal:308192 (1000/1000 -> 1200/800 example), system-kb transaction.md Outstanding.
// Test data the script makes itself: a NEW Bill-By-Bill debtor (QA_Party_CACC_054_<time>, in place of the shared
// QA_Party_Debtor) with two credit sale bills of 1,000 each (Bill 1, Bill 2): total 2,000 = ledger balance.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). Control Room 'Edit Outstanding' =
// Yes (the QA default is No, backend/knowledge/control_room.yaml ddl4448): set with ensureSetting and put back after the
// test by the fixture. Edit Outstanding steps of lib/outstandingReportSteps (editBalance / editBalanceShown /
// saveEditOutstanding; TODO live there); the screen is opened from Utilities & Tools as the sheet says.
// QUESTION (sheet: UNVERIFIED): the save key / button of the Edit Outstanding window (F10 and a Save button are tried).
// Destructive: creates one ledger and two sale bills and edits their outstanding in the QA company (kept); a setting is
// changed and put back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Edit Outstanding = Yes allows re-spreading bill balances without changing the total',
  { tag: ['@TC_CACC_054', '@p2', '@reports', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_054', createsData: true });
  const party = os.freshName('QA_Party_CACC_054');
  let bill1 = '';
  let bill2 = '';

  // precondition: setting and data
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Edit Outstanding = Yes');
  bill1 = await os.saleBill(app, party, 1000, { create: true });
  bill2 = await os.saleBill(app, party, 1000);
  expect(os.num(await om.ledgerBalance(app, party)), 'ledger balance before = 2,000').toBe(2000);

  await test.step("1. Open Utilities & Tools; in Data Management click 'Edit Outstanding'", async () => {
    await os.home(app);
    await app.goto('/mb/utillity-menu');
    await app.waitText('Data Management');
    await app.sleep(2);
    await app.click('xpath=//*[normalize-space(text())="Data Management"]/following::*[normalize-space(text())="Edit Outstanding"]', { note: 'Data Management > Edit Outstanding' });
    await app.waitText('Edit Outstanding');
    await app.sleep(3);
  });

  await test.step("2. In the 'Select Party' window select QA_Party_Debtor and press Enter", async () => {
    await app.fill('xpath=(//ngb-modal-window//input[@id="SearchBox"] | //input[@id="SearchBox"])[last()]', party, { note: `Search ${party}` });
    await app.sleep(2.5);
    await app.click(`xpath=(//div[@col-id][normalize-space()="${party}"])[1]`, { note: `Party ${party}` });
    await app.press('Enter');
    await app.sleep(3);
    await app.waitText(bill1, { note: "the party's bills ('Selected Party Outstanding')" });
    expect(await rs.editBalanceShown(app, bill1), 'Bill 1 balance 1,000 before').toBe(1000);
    expect(await rs.editBalanceShown(app, bill2), 'Bill 2 balance 1,000 before').toBe(1000);
  });

  await test.step("3. In 'Selected Party Outstanding' select Bill 1 and change its balance to 1200", async () => {
    const said = await rs.editBalance(app, bill1, 1200);
    expect(said, 'the change is accepted').not.toMatch(/error|not allowed|can'?t/i);
  });

  await test.step('4. Select Bill 2 and change its balance to 800', async () => {
    const said = await rs.editBalance(app, bill2, 800);
    expect(said, 'the change is accepted').not.toMatch(/error|not allowed|can'?t/i);
    expect(await rs.editBalanceShown(app, bill1), 'Bill 1 shows 1200').toBe(1200);
    expect(await rs.editBalanceShown(app, bill2), 'Bill 2 shows 800').toBe(800);
  });

  await test.step('5. Save', async () => {
    const said = await rs.saveEditOutstanding(app);
    await app.note(`Save: ${said}`);
    expect(said, 'the edit is saved').toMatch(/success/i);
  });

  await test.step('6. Open Report > Outstanding Report > Receivable > Ledger Wise and open the party', async () => {
    const r = await os.outstanding(app, party, 'TC_CACC_054_outstanding');
    expect(r.listed, `${party} is listed`).toBe(true);
    expect(r.rows.find((x) => x.BillNo === bill1)?.Outstanding, 'Bill 1 shows 1200').toBe(1200);
    expect(r.rows.find((x) => x.BillNo === bill2)?.Outstanding, 'Bill 2 shows 800').toBe(800);
    expect(r.total ? r.total.Outstanding : os.num(r.balance), 'total outstanding stays 2000').toBe(2000);
    expect(r.rows.find((x) => x.BillNo === bill1)?.BillAmt, 'Bill 1 itself is unchanged (BillAmt 1,000)').toBe(1000);
    expect(r.rows.find((x) => x.BillNo === bill2)?.BillAmt, 'Bill 2 itself is unchanged (BillAmt 1,000)').toBe(1000);
  });

  await test.step('7. Open the party ledger and note the balance', async () => {
    const led = await om.ledgerBalance(app, party);
    await app.note(`Ledger balance of ${party}: '${led}'`);
    expect(os.num(led), 'the ledger balance is 2000').toBe(2000);
    expect(led, 'Dr').toMatch(/dr/i);
    // the sale bills themselves (transaction history) are unchanged
    await os.saleBillList(app);
    for (const b of [bill1, bill2]) {
      expect(await rs.listRowText(app, b), `sale bill ${b} still shows 1,000.00 in the Sale Bill list`).toMatch(/1,?000\.00/);
    }
  });

  await os.home(app);
});
