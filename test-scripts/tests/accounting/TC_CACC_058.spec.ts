// TC_CACC_058: Receipt from a patient adjusts the patient's outstanding bills by mobile number search
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:chemist, accounting, outstanding, settings, hand-written, not-run-yet
// Preconditions:
//   - Settings: Control Room > Manage Patient/Customer Wise Outstanding = Yes
//   - Data: patient (mobile known) with two outstanding bills
//   - Manual steps: Receipt -> amount -> adjustment popup -> search patient mobile -> Enter -> tick one bill -> Save
//   - KB: onedrive Patient_outstanding v1.0 Fig 1.5
// Expected:
//   - All outstanding bills of the patient are listed; the selected bill's balance falls by the received amount
// Sources: backend/knowledge/control_room.yaml (Manage Patient/Customer Wise Outstanding, qa all No); TC_COTH_177 (receipt start)
// FIXME: No QA patient with a known mobile and two outstanding bills exists, and the patient adjustment popup / mobile search of Receipt is not recorded (only a document figure: Patient_outstanding v1.0 Fig 1.5)
import { test, expect } from '../../lib/fixtures';

test('Patient receipt by mobile search → QA GST Chemist, Manage Patient/Customer Wise Outstanding = Yes → Receipt → amount → adjustment popup → search the patient mobile → tick one bill → save → that bill falls by the amount', { tag: ['@TC_CACC_058', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'No QA patient with a known mobile and two outstanding bills exists, and the patient adjustment popup / mobile search of Receipt is not recorded (only a document figure: Patient_outstanding v1.0 Fig 1.5)');
  app.meta({ id: 'TC_CACC_058', createsData: true });
  await app.useCompany('QA GST Chemist');
  await app.ensureSetting('Manage Patient/Customer Wise Outstanding = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.press('Alt+R');
  await app.waitText('Receipt Voucher');
});
