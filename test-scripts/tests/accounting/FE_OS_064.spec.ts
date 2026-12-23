// FE_OS_064: Patient outstanding bill-wise list with Receive   (P2, Functional; was TC_CHEM_197, absorbs TC_CACC_057)
// Expected: before the receive the patient's two credit bills are outstanding (sheet: 500 + 300 = 800); after bill A
//           (sheet: 500) is received in full its balance is 0 and only bill B (sheet: 300) is left
// Review: TestCases (4).xlsx (17-Dec-2026, Status BY SANYOG "Verified with remark", Remark "not understand the case").
// Applied: the one-line sheet step is rewritten as plain numbered steps (company + setting, how the two bills are made,
// which report, what to click, what to read) in case_details.json FE_OS_064; each is a test.step below with the same
// number and words. Checks are unchanged.
// Company QA GST Chemist; 'Manage Patient/Customer Wise Outstanding' (4128) = Yes (put back automatically).
// Data fix: the chemist item QA_Item_GST12 (rate + 12% GST) cannot make exactly 500 and 300, so the bills are 2 x and 1 x
// QA_Item_GST12 (bill A, bill B) and the expected values come from their Invoice Values: before A + B; after A 0, total B.
// Data fix (live 17-Dec-2026): choosing a patient sets the bill's party to the patient's ledger (shared 'Sample Patient' ->
// 'Sample Ledger', whose bills never reach Patient Wise Outstanding; a new patient -> 'Cash Account'). So each run makes its own
// patient QA_PAT_OS064_<run> (Master > Other Master > Patient) and bills it with the party the app sets (rs.patientBill).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Patient outstanding with Receive → 4128 = Yes → two credit bills for a new patient QA_PAT_OS064 → Patient Wise Outstanding → patient: total = both bills → bill A → Receive in full → bill A balance 0, total = bill B',
  { tag: ['@FE_OS_064', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_064', createsData: true });
  const patient = os.freshName('QA_PAT_OS064');
  let a = { no: '', value: 0, party: '' };
  let b = { no: '', value: 0, party: '' };

  const open = async (shot: string): Promise<rs.Grid> => {
    await rs.home(app);
    await app.goto('/report/patientOutstandingReport/receivable');
    await app.sleep(5);
    await app.fill('input#SearchBox >> visible=true', patient, { optional: true, note: `Search ${patient}` });
    await app.sleep(2.5);
    await app.click(`xpath=(//div[@role="row"]//div[@col-id][normalize-space()="${patient}"])[1]`, { note: patient });
    await app.press('Enter', { note: 'Bill-wise list of the patient' });
    await app.sleep(4);
    const g = await rs.readGrid(app);
    await app.screenshot(shot);
    return g;
  };
  const bal = (g: rs.Grid, no: string): number => {
    const r = g.rows.find((x) => Object.values(x).some((v) => v.split(/\s+/)[0] === no));
    const k = r && Object.keys(r).filter((h) => /outstanding|balance/i.test(h)).pop();
    return r && k ? os.num(r[k]) : NaN;
  };
  let g: rs.Grid;

  await test.step("1. Open company QA GST Chemist; in Control Room set 'Manage Patient/Customer Wise Outstanding' = Yes; in Master > Other Master > Patient create the patient QA_PAT_OS064_<run> (mobile, name)", async () => {
    await app.useCompany(rs.CHEMIST);
    await app.ensureSetting('Manage Patient/Customer Wise Outstanding = Yes');
    await rs.ensurePatient(app, patient);   // the run's own patient (Master > Other Master > Patient > Create/F2)
  });

  await test.step('2. Sale > Bill > Create (Alt+N): close Select Party (Esc), Patient = QA_PAT_OS064_<run> (the party becomes the patient ledger), item QA_Item_GST12 Qty 2 > F10 > Mode Of Payment: SAVE with no cash. Note Bill A No. and its Invoice Value', async () => {
    a = await rs.patientBill(app, patient, 2);
  });

  await test.step('3. Sale > Bill > Create again: close Select Party, Patient = QA_PAT_OS064_<run>, QA_Item_GST12 Qty 1 > F10 > SAVE with no cash. Note Bill B No. and its Invoice Value', async () => {
    b = await rs.patientBill(app, patient, 1);
  });

  await test.step('4. Report > Patient Wise Outstanding (Receivable): search QA_PAT_OS064_<run>, select it, press Enter for its bill-wise list', async () => {
    g = await open('FE_OS_064_before');
  });

  await test.step('5. Check before the receive: Bill A balance + Bill B balance = Invoice Value A + Invoice Value B', async () => {
    expect(bal(g, a.no) + bal(g, b.no), 'before: total of both bills').toBeCloseTo(a.value + b.value, 0);
  });

  await test.step('6. Select the Bill A row > Receive > Save (receive Bill A in full)', async () => {
    await app.click(`xpath=(//div[@role="row"][.//div[contains(normalize-space(.),"${a.no}")]])[1]`, { note: `Bill ${a.no}` });
    await app.click('xpath=(//button[contains(normalize-space(),"Receive")])[1]', { note: 'Receive' });
    await app.sleep(3);
    await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save") or normalize-space()="SAVE" or normalize-space()="OK"])[last()]', { insideModal: true, note: `Receive ${a.value}: save` });
    await app.sleep(4);
  });

  await test.step('7. Open Patient Wise Outstanding for QA_PAT_OS064_<run> again: Bill A balance 0 (or not listed), Bill B balance = Invoice Value B', async () => {
    g = await open('FE_OS_064_after');
    expect(Number.isNaN(bal(g, a.no)) ? 0 : bal(g, a.no), 'bill A balance 0').toBe(0);
    expect(bal(g, b.no), 'total = bill B').toBeCloseTo(b.value, 0);
    await rs.home(app);
  });
});
