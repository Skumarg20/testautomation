// FE_OS_065: Patient balance shown on the next bill   (P3, Functional; was TC_CHEM_071, absorbs TC_CACC_059)
// Expected: on a new bill for the same customer and patient, the patient's balance from the first credit bill (sheet: 500)
//           is shown
// Review: TestCases (4).xlsx (17-Dec-2026, Status BY SANYOG "Verified with remark", Remark "not understand the case").
// Applied: the two-line sheet steps are rewritten as plain numbered steps (company + both settings, the first bill and
// its value, the new bill, where to read the balance) in case_details.json FE_OS_065; each is a test.step below with the
// same number and words. Checks are unchanged.
// Company QA GST Chemist; 'Manage Patient/Customer Wise Outstanding' (4128) = Yes and 'Showing Customer/Patient Wise Balance in
// Transaction' = Yes (put back automatically). Data fix: the credit bill of 'about 500' is 4 x QA_Item_GST12; its Invoice Value is
// the expected balance. The second bill is left unsaved.
// Data fix (live 17-Dec-2026): choosing a patient sets the bill's party to the patient's ledger (shared 'Sample Patient' ->
// 'Sample Ledger', balance 8,65,785 shown; a new patient -> 'Cash Account'). So each run makes its own patient QA_PAT_OS065_<run>
// and both bills are for that patient with the party the app sets (rs.ensurePatient, rs.patientBill, rs.pickPatient).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Patient balance on the next bill → 4128 = Yes, Showing Customer/Patient Wise Balance = Yes → credit bill for a new patient QA_PAT_OS065 → new bill, same patient → its balance (the first bill value) shown',
  { tag: ['@FE_OS_065', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_065', createsData: true });
  const patient = os.freshName('QA_PAT_OS065');
  const party = os.freshName('QA_Party_OS065');
  let first = { no: '', value: 0, party: '' };

  await test.step("1. Open company QA GST Chemist; in Control Room set 'Manage Patient/Customer Wise Outstanding' = Yes and 'Showing Customer/Patient Wise Balance in Transaction' = Yes; create the patient QA_PAT_OS065_<run> in Master > Other Master > Patient", async () => {
    await app.useCompany(rs.CHEMIST);
    await app.ensureSetting('Manage Patient/Customer Wise Outstanding = Yes');
    await app.ensureSetting('Showing Customer/Patient Wise Balance in Transaction = Yes');
    await rs.ensurePatient(app, patient);   // the run's own patient (Master > Other Master > Patient > Create/F2)
  });

  await test.step('2. Sale > Bill > Create (Alt+N): close Select Party (Esc), Patient = QA_PAT_OS065_<run> (the party becomes the patient ledger), item QA_Item_GST12 Qty 4 > F10 > Mode Of Payment: SAVE with no cash. Note the Invoice Value', async () => {
    // Live 22-Dec-2026 (login 2, run 1): a new patient alone made the bill's party 'Cash Account'; a cash-party bill
    // cannot stay unpaid (FE_OS_038: tender must equal the bill), so the next bill showed 'Balance : 0.00 Dr'. The
    // credit bill is made for a NEW debtor of this run with the patient (rs.chemistBillFor: party, then patient).
    const r1 = await rs.chemistBillFor(app, party, patient, 4, { create: true });
    first = { ...r1, party };
  });

  await test.step('3. Sale > Bill > Create (Alt+N) again: close Select Party, then Patient (Space) > QA_PAT_OS065_<run>', async () => {
    await rs.home(app);
    await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
    await app.waitText('Select Party');
    await app.sleep(2);
    await os.pickParty(app, party);
    await rs.partyThenPatient(app, party, patient);
    await app.sleep(3);
  });

  await test.step('4. Check: the new bill shows a Balance equal to the Invoice Value of the first bill; leave the new bill without saving', async () => {
    await app.screenshot('FE_OS_065');
    const body = (await app.page.innerText('body')).replace(/,/g, '');
    await app.note(`First bill ${first.no} value ${first.value}`);
    expect(body, 'a balance is shown').toMatch(/balance/i);
    expect(body, 'the balance equals the first bill').toContain(first.value.toFixed(2));
    await os.leave(app);
  });
});
