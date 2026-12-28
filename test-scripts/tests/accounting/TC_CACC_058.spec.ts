// TC_CACC_058: Receipt from a patient adjusts the patient's outstanding bills by mobile number search   (P1)
// Source: reviewer sheet D:\Merged_Test_Cases.xlsx (S.No 178, Teena: Status Pass; Priyanka's copy) - its preconditions, steps
// and expected results are the test.steps below. Same case as FE_OS_063 (KB onedrive Patient_outstanding v1.0 Fig 1.5;
// bill.adjustment.new.component.ts: the mobile search shows when ManagePatientWiseOutstanding = 'T').
// Module: accounting   Priority: p1   Category: CORE   Tags: trade:chemist, accounting, outstanding, settings
// Company: QA GST Chemist (the sheet's 'QA Chemist'). Setting: Manage Patient/Customer Wise Outstanding = Yes (app.ensureSetting:
// the fixture puts it back).
// Test data the script makes itself (precondition 3): a NEW patient QA_PAT_C058_<run> (Patient master, a generated mobile -
// the sheet's fixed 9000000001 would collect every earlier run's bills), a NEW debtor QA_Party_C058_<run> ('General Ledger,
// the party used on the patient bills') and two credit sale bills for that party + patient: 1 and 2 x QA_Item_GST12 (the
// sheet's 300 and 500 bills; here about 134 and 269, the item's rate). Live 25-Dec-2026 (probe): picking the patient moves the
// party, so rs.chemistBillFor sets the party again after the patient (FE_OS_063/065 finding).
// Live 25-Dec-2026 (probe, app 4.3.617.b): Receipt > Cr party, amount, Enter -> Bill Adjustment lists both bills; its box
// 'Patient Mobile no..' (#SearchBox1) + Enter lists the patient's bills and ticks the first one for the amount; F10 Save,
// F10 receipt -> 'Receipt Voucher Saved Successfully'; Sale Bill list Status: bill 1 Paid, bill 2 UnPaid; Customer wise
// outstanding of the party: only bill 2 left, total 403 -> 269. (rs.patientMobile read '' from the bill's PATIENT LIST,
// so the mobile is read from the Patient master list here.)
// Destructive: creates a patient, a party, two sale bills and a receipt in the QA company (left there, as FE_OS_065).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

/** Mobile No of `patient` in Master > Other Master > Patient (/chemist/patient), read from its list row. */
async function mobileOf(app: App, patient: string): Promise<string> {
  await app.goto('/chemist/patient');
  await app.sleep(4);
  await app.click('#SearchBox', { note: 'Patient search' });
  for (const ch of patient) await app.press(ch);
  let mob = '';
  for (let t = 0; t < 30 && !mob && !app.failed; t++) {
    await app.sleep(0.5);
    mob = await app.page.evaluate((p) => {
      const r = [...document.querySelectorAll('[role=row]')].find((x) => ((x as HTMLElement).innerText || '').includes(p));
      const m = r && ((r as HTMLElement).innerText || '').match(/\b\d{10}\b/);
      return m ? m[0] : '';
    }, patient).catch(() => '');
  }
  await app.note(`${patient}: mobile ${mob || '(not found)'}`);
  await os.home(app);
  return mob;
}

test("Patient Receipt By Mobile Search → QA GST Chemist, Manage Patient/Customer Wise Outstanding = Yes → Patient With Two Credit Bills → Receipt (Cash Account) For The Bills' Party, Amount = Bill 1 → Bill Adjustment → Search The Patient Mobile → Both Bills Listed → Tick Bill 1 → Save → Bill 1 Paid, Bill 2 Remains, Total Falls By The Amount", { tag: ['@TC_CACC_058', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_058', createsData: true });
  const party = os.freshName('QA_Party_C058');
  const patient = os.freshName('QA_PAT_C058');
  let b1 = { no: '', value: 0 };
  let b2 = { no: '', value: 0 };
  let mobile = '';
  let bal1 = 0;
  let bal2 = 0;
  let totalBefore = 0;

  await test.step(`Preconditions: QA GST Chemist; Manage Patient/Customer Wise Outstanding = Yes; patient ${patient} (own mobile) with two credit bills of ${party}`, async () => {
    await app.useCompany(rs.CHEMIST);
    await app.ensureSetting('Manage Patient/Customer Wise Outstanding = Yes');
    await rs.ensurePatient(app, patient);
    b1 = await rs.chemistBillFor(app, party, patient, 1, { create: true });
    b2 = await rs.chemistBillFor(app, party, patient, 2);
    mobile = await mobileOf(app, patient);
    expect(mobile, 'the patient mobile is known').toMatch(/^\d{10}$/);
    const pre = await os.outstanding(app, party, 'TC_CACC_058_before');
    bal1 = pre.rows.find((r) => r.BillNo === b1.no)?.Outstanding ?? 0;
    bal2 = pre.rows.find((r) => r.BillNo === b2.no)?.Outstanding ?? 0;
    totalBefore = pre.total?.Outstanding ?? 0;
    await app.note(`bills ${b1.no} (${bal1}) and ${b2.no} (${bal2}); total outstanding ${totalBefore}`);
    expect(bal1, `bill ${b1.no} is outstanding`).toBeGreaterThan(0);
    expect(bal2, `bill ${b2.no} is outstanding`).toBeGreaterThan(0);
  });

  await test.step(`1-5. Accounting Trans. > Receipt (Alt+R) > Create; Receipt Mode Cash Account; Account = ${party}; Date today; Amount = bill 1 (${bal1}), Enter`, async () => {
    await os.receiptTo(app, party, bal1);
    await app.waitText('Bill Adjustment');
    await app.assertVisible('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox1"]', { note: "the adjustment popup has the 'Patient Mobile no..' search" });
  });

  await test.step(`6. In the adjustment popup type the patient mobile (here ${mobile}) in the 'Customer Mobile Number' search and press Enter`, async () => {
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox1"]', mobile, { insideModal: true, note: `Patient mobile ${mobile}` });
    await app.press('Enter', { note: 'Search the patient' });
    await app.sleep(3);
    const rows = await os.adjRows(app);
    await app.note(`Bill Adjustment after the mobile search: ${JSON.stringify(rows)}`);
    await app.screenshot('TC_CACC_058_patient_bills');
    // After the mobile search all outstanding bills of the patient are listed
    expect(rows.map((r) => r.ref), "all outstanding bills of the patient are listed").toEqual(expect.arrayContaining([b1.no, b2.no]));
  });

  await test.step(`7. Tick the bill 1 (${b1.no}) bill`, async () => {
    // live: the Enter of the search already ticks the first bill for the amount; tick it only when it is not ticked
    let rows = await os.adjRows(app);
    if (!rows.find((r) => r.ref === b1.no)?.selected) {
      await os.adjTick(app, b1.no);
      rows = await os.adjRows(app);
    }
    if (rows.find((r) => r.ref === b2.no)?.selected) {
      await os.adjTick(app, b2.no);
      rows = await os.adjRows(app);
    }
    expect(rows.find((r) => r.ref === b1.no)?.adjusted, `bill ${b1.no} is adjusted with ${bal1}`).toBeCloseTo(bal1, 0);
    expect(rows.find((r) => r.ref === b2.no)?.selected, `bill ${b2.no} is not ticked`).toBe(false);
  });

  await test.step('8. Click Save in the popup, then save the receipt (End)', async () => {
    await os.adjSave(app);
    await os.saveReceipt(app);
  });

  await test.step('9. Open Customer Wise Outstanding for the patient (its party) again', async () => {
    // After saving, bill 1 is settled (status Paid in the Sale Bill list) and bill 2 remains
    expect(await os.billStatus(app, b1.no), `bill ${b1.no} status in the Sale Bill list`).toBe('Paid');
    expect(await os.billStatus(app, b2.no), `bill ${b2.no} status in the Sale Bill list`).not.toBe('Paid');
    const post = await os.outstanding(app, party, 'TC_CACC_058_after');
    expect(post.rows.find((r) => r.BillNo === b1.no)?.Outstanding ?? 0, `bill ${b1.no} is settled`).toBe(0);
    expect(post.rows.find((r) => r.BillNo === b2.no)?.Outstanding, `bill ${b2.no} remains`).toBeCloseTo(bal2, 0);
    // The patient total falls by the received amount
    expect(post.total?.Outstanding ?? 0, `the total falls by ${bal1}`).toBeCloseTo(totalBefore - bal1, 0);
    await os.home(app);
  });
});
