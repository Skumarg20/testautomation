// FE_OS_065: Patient balance shown on the next bill   (P3, Functional; was TC_CHEM_071, absorbs TC_CACC_059)
// Expected: balance 500 (the first credit bill) shown on the next bill of the same patient
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Chemist; 'Manage Patient/Customer Wise Outstanding' (4128) = Yes and 'Showing Customer/Patient Wise Balance in
// Transaction' = Yes (put back automatically). Data fix: the credit bill of 'about 500' is 4 x QA_Item_GST12; its Invoice Value is
// the expected balance. The second bill is left unsaved.
// TODO live: where the balance is shown on the bill (a 'Balance' text on the bill is assumed).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Patient balance on the next bill → 4128 = Yes, Showing Customer/Patient Wise Balance = Yes → credit bill for Sample Patient → new bill, same patient → its balance (the first bill value) shown',
  { tag: ['@FE_OS_065', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_065', createsData: true });
  await app.useCompany(rs.CHEMIST);
  await app.ensureSetting('Manage Patient/Customer Wise Outstanding = Yes');
  await app.ensureSetting('Showing Customer/Patient Wise Balance in Transaction = Yes');
  const party = os.freshName('QA_Party_OS_065');

  // 1. Credit bill to the patient
  const first = await rs.chemistBill(app, party, 4, { create: true });

  // 2. New bill -> same patient
  await rs.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Select Party');
  await os.pickParty(app, party);
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(2);
  await app.clickText(rs.PATIENT, { insideModal: true });
  await app.sleep(3);
  await app.screenshot('FE_OS_065');
  const body = (await app.page.innerText('body')).replace(/,/g, '');
  await app.note(`First bill ${first.no} value ${first.value}`);
  expect(body, 'a balance is shown').toMatch(/balance/i);
  expect(body, 'the balance equals the first bill').toContain(first.value.toFixed(2));
  await os.leave(app);
});
