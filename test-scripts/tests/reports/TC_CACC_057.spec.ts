// TC_CACC_057: Patient-wise outstanding lists bills of a patient searched by mobile number   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW patient QA_Patient_CACC_057_<time> with a run-unique test mobile 9xxxxxxxxx
// (the sheet's dummy 9000000001 would collect the bills of every earlier run), a NEW credit party
// QA_Party_CACC_057_<time>, and two credit sale bills for that patient: 2 x and 1 x QA_Item_GST12 (rs.chemistBill, the
// steps of the live-passing sales/TC_038). Expected values are the two bills' own Invoice Values.
// Data notes: company QA GST Chemist (trade:chemist). Control Room 'Manage Patient/Customer Wise Outstanding' = Yes is set
// by ensureSetting and put back by the fixture. The sheet's party "General Ledger" is replaced by a new credit party so
// the bills stay unpaid. The report route /report/patientOutstandingReport/receivable is the one FE_OS_064 uses
// (code KB report.module.ts:197).
// QUESTION: the PATIENT LIST create window (F2) is not recorded: its Name / Mobile boxes are found by their captions.
// QUESTION: the report's patient list search by mobile and the bill-wise columns are not recorded live.
// Destructive: creates a patient, a party and two sale bills in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

const LAST = '(//ngb-modal-window)[last()]';
const field = (label: string) => `xpath=(${LAST}//*[starts-with(normalize-space(text()),"${label}")]/following::input[1])[1]`;

/** New sale bill -> close Select Party -> Patient Name: Space -> PATIENT LIST -> F2: a new patient with `name` and `mobile`. */
async function newPatient(app: App, name: string, mobile: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Select Party');
  await app.press('Escape', { note: 'Close Select Party' });
  await app.sleep(1);
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(2);
  await app.press('F2', { note: 'Create a patient (F2)' });
  await app.sleep(2.5);
  await app.fill(field('Name'), name, { insideModal: true, note: `Patient name ${name}` });
  await app.fill(field('Mobile'), mobile, { insideModal: true, note: `Mobile ${mobile}` });
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'Save the patient' });
  await app.sleep(3);
  await app.note(`Patient save: ${(await toasts()) || '(no toast)'}`);
  await os.home(app);
}

/** The bill-wise rows of the report after searching `mobile` and opening the patient. */
async function patientBills(app: App, mobile: string, patient: string, shot: string): Promise<rs.Grid> {
  await os.home(app);
  await app.goto('/report/patientOutstandingReport/receivable');
  await app.sleep(5);
  await app.fill('input#SearchBox >> visible=true', mobile, { note: `Search the patient by mobile ${mobile}` });
  await app.sleep(3);
  await app.click(`xpath=(//div[@role="row"][.//div[@col-id][contains(normalize-space(),"${patient}") or contains(normalize-space(),"${mobile}")]]//div[@col-id])[1]`, { note: `Patient ${patient}` });
  await app.press('Enter', { note: 'Bill-wise list of the patient' });
  await app.sleep(4);
  const g = await rs.readGrid(app);
  await app.screenshot(shot);
  await app.note(`Patient bills: ${JSON.stringify(g.rows).slice(0, 1500)}`);
  return g;
}

const rowOf = (g: rs.Grid, no: string) => g.rows.find((x) => Object.values(x).some((v) => v.split(/\s+/)[0] === no));
const balOf = (r: rs.GridRow | undefined): number => {
  const k = r && Object.keys(r).filter((h) => /outstanding|balance/i.test(h)).pop();
  return r && k ? os.num(r[k]) : NaN;
};

test('Patient-wise outstanding lists bills of a patient searched by mobile number',
  { tag: ['@TC_CACC_057', '@p2', '@reports', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_057', createsData: true });
  const patient = os.freshName('QA_Patient_CACC_057');
  const party = os.freshName('QA_Party_CACC_057');
  const mobile = `9${Date.now().toString().slice(-9)}`;
  let a = { no: '', value: 0 };
  let b = { no: '', value: 0 };
  let g: rs.Grid = { heads: [], rows: [] };

  await test.step("Precondition: 'Manage Patient/Customer Wise Outstanding' = Yes; a test patient with two credit sale bills of QA_Item_GST12", async () => {
    await app.useCompany(rs.CHEMIST);
    await app.ensureSetting('Manage Patient/Customer Wise Outstanding = Yes');
    await newPatient(app, patient, mobile);
    a = await rs.chemistBill(app, party, 2, { create: true, patient });
    b = await rs.chemistBill(app, party, 1, { patient });
    expect(a.no && b.no, 'both bills are saved with a number').toBeTruthy();
  });

  await test.step('1-2. Open Report > Accounts Report > Customer Wise Outstanding; search the patient by mobile 9000000001', async () => {
    g = await patientBills(app, mobile, patient, 'TC_CACC_057_list');
  });

  await test.step('3. Read the bills listed and the total', async () => {
    const ra = rowOf(g, a.no);
    const rb = rowOf(g, b.no);
    expect(ra, `bill ${a.no} is listed`).toBeTruthy();
    expect(rb, `bill ${b.no} is listed`).toBeTruthy();
    for (const [r, bill] of [[ra!, a], [rb!, b]] as const) {
      const text = Object.values(r).join(' ');
      expect(text, `bill ${bill.no} shows its date (today)`).toContain(os.todayDash());
      expect(balOf(r), `bill ${bill.no} balance = its Invoice Value ${bill.value}`).toBeCloseTo(bill.value, 2);
    }
    const bills = rs.billRows(g).length ? rs.billRows(g) : g.rows.filter((r) => !/total/i.test(Object.values(r).join(' ')));
    expect(bills.length, "only the patient's two pending bills are listed").toBe(2);
    const total = rs.totalRow(g);
    const shownTotal = total ? balOf(total) : balOf(ra) + balOf(rb);
    expect(shownTotal, 'the patient total = sum of the two bills').toBeCloseTo(a.value + b.value, 2);
  });

  await test.step('4. Click one Bill Number; the Sale Bill opens; press Esc to come back', async () => {
    await app.click(`xpath=(//div[@role="row"]//div[@col-id][normalize-space()="${a.no}" or starts-with(normalize-space(),"${a.no} ")])[1]`, { note: `Bill Number ${a.no}` });
    await app.sleep(4);
    await os.okAlerts(app);
    await app.assertValue('[formcontrolname="entryNo"]', a.no, { note: 'clicking the bill opens that sale bill' });
    await app.press('Escape', { note: 'Esc: back to the report' });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave the bill unchanged (when asked)' });
    await app.sleep(2);
    await app.assertNotVisible('[formcontrolname="entryNo"]', { note: 'the bill is closed' });
  });

  await os.home(app);
});
