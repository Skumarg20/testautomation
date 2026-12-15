// TC_CHEM_127: Schedule H1 item bill appears in the Schedule H1 register with patient, doctor and batch
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: QA_SCHH1_ITEM batch QA_H1_B1; patient QA_PAT_A; doctor QA_DOC_A
//   - Manual steps: Sale > Bill -> Cash -> patient/doctor -> QA_SCHH1_ITEM qty 2 -> Save; Report > Schedule H1 Report for today
//   - KB: registry:menu:707442216; ReportBLL.GetDrugReport; gRPC pending order list fields schedule_h1 / schedule_h / narcotic
// Expected:
//   - One row with bill no., date, QA_PAT_A, QA_DOC_A, QA_SCHH1_ITEM, batch QA_H1_B1, qty 2
// Sources: registry:menu:707442216, ReportBLL.GetDrugReport (from the case); TC_040
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Schedule H1 register → QA GST Chemist cash bill with patient and doctor → Schedule H1 item batch QA_H1_B1 qty 2 → save → Report > Schedule H1 Report for today → one row with bill, patient, doctor, item, batch, qty', { tag: ['@TC_CHEM_127', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'No Schedule H1 item (QA_SCHH1_ITEM / batch QA_H1_B1), patient QA_PAT_A or doctor QA_DOC_A in the QA data, and the Schedule H1 Report screen was never recorded');
  app.meta({ id: 'TC_CHEM_127', createsData: false });
  // Open the QA test company QA GST Chemist (the library puts it back to its baseline first)
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Close the item list if it opened by itself
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  // Patient Name (Patient & Doctor Name Must = Yes in QA GST Chemist)
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(2);
  await app.clickText('Sample Patient', { insideModal: true });
  await app.sleep(2);
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Not established (see the fixme reason):
  //   add the Schedule H1 item qty 2 and save (Mode of Payment)
  //   openScreen('report') > Schedule H1 Report, today
  //   row: bill no., date, patient, doctor, item, batch, qty 2
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
