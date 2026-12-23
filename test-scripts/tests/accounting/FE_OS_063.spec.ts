// FE_OS_063: Receipt adjusts a patient's bills found by mobile number   (P2, Functional; was TC_CACC_058)
// Expected: the patient's bills are listed; the selected bill is reduced
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Chemist; Control Room 'Manage Patient/Customer Wise Outstanding' (4128) = Yes (put back automatically).
// Data: a NEW debtor per run, two credit bills (1 and 2 x QA_Item_GST12) for the patient 'Sample Patient' (steps of the passing
// tests/sales/TC_038). The patient's mobile is read from its PATIENT LIST row.
// TODO live: the mobile search box of the receipt's Bill Adjustment window (SearchBox1 per backend/knowledge/accounts.yaml), how the
// patient's bills are offered, and the patient mobile column.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Patient receipt by mobile → Manage Patient/Customer Wise Outstanding = Yes → two credit bills for Sample Patient → Receipt → amount → Bill Adjustment → mobile search → Enter → patient bills listed → tick one → Save → that bill reduced',
  { tag: ['@FE_OS_063', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_063', createsData: true });
  await app.useCompany(rs.CHEMIST);
  await app.ensureSetting('Manage Patient/Customer Wise Outstanding = Yes');
  const party = os.freshName('QA_Party_OS_063');
  // live 22-Dec-2026 (FE_OS_063-3): with the shared 'Sample Patient' the bills went to Sample Ledger (the patient's
  // party), so the receipt of QA_Party_OS_063 had no bills and its mobile 9999999999 was 'Not Found' (screenshot
  // FE_OS_063_patient_bills). The run's own patient is used and the party is set again after it (as FE_OS_065).
  const patient = os.freshName('QA_PAT_OS063');
  await rs.ensurePatient(app, patient);
  const b1 = await rs.chemistBillFor(app, party, patient, 1, { create: true });
  const b2 = await rs.chemistBillFor(app, party, patient, 2);
  const mobile = await rs.patientMobile(app, patient);
  expect(mobile, 'patient mobile known').toMatch(/^\d{10}$/);

  // 1. Receipt -> amount -> Bill Adjustment -> mobile search -> Enter -> tick one bill -> Save
  const amount = Math.round(b1.value / 2);
  await os.receiptTo(app, party, amount);
  await app.fill('xpath=((//ngb-modal-window)[last()]//input[@id="SearchBox1" or contains(@placeholder,"obile")])[1]', mobile, { insideModal: true, note: `Mobile ${mobile}` });
  await app.press('Enter', { note: 'Search the patient' });
  await app.sleep(3);
  const rows = await os.adjRows(app);
  await app.screenshot('FE_OS_063_patient_bills');
  expect(rows.map((r) => r.ref), "the patient's bills are listed").toEqual(expect.arrayContaining([b1.no, b2.no]));
  await os.adjTick(app, b1.no);
  await os.adjSave(app);
  await os.saveReceipt(app);

  // the selected bill is reduced, the other is not
  const r = await os.outstanding(app, party, 'FE_OS_063');
  expect(r.rows.find((x) => x.BillNo === b1.no)?.Outstanding, 'bill 1 reduced').toBeCloseTo(b1.value - amount, 0);
  expect(r.rows.find((x) => x.BillNo === b2.no)?.Outstanding, 'bill 2 unchanged').toBeCloseTo(b2.value, 0);
  await rs.home(app);
});
