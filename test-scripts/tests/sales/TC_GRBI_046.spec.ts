// TC_GRBI_046: Mobile No. / Name fill each other from Customer master; typing a new number opens Create Customer
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, crm, passed
// Preconditions:
//   - Data: customer 'QA_Ravi' with mobile 9000000001
//   - Manual steps: Sale > Bill -> Mobile No. -> Space (list) -> pick QA_Ravi; new bill -> type 9000000002
//   - KB: Sale_Bill_1.0.0.xls#3 Conditions (Mobile Number / Name), #1 (Mobile N 10, Name C 40)
//   - Data: each run creates one customer QA_Rv_<mobile> with a random 10-digit mobile (Cash Account ledger) instead of a fixed QA_Ravi
// Expected:
//   - Picking Ravi fills Name automatically
//   - Typing an unknown number opens the Create Customer window
// Destructive: yes
// spec-hash: c1abc9e6e6643874
import { test, expect } from '../../lib/fixtures';

test('Mobile No. / Name fill each other from Customer master; typing a new number ope… → in QA Grocery → pick QA_Rv_ → save → Picking Ravi fills Name automatically', { tag: ['@TC_GRBI_046', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_046', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // Mobile No.
  await app.click('[formcontrolname="patientMobileNo"]');
  // A new (unknown) 10-digit number
  await app.fill('[formcontrolname="patientMobileNo"]', '{{mobile}}');
  await app.readValue('[formcontrolname="patientMobileNo"]', 'mob');
  await app.press('Enter', { target: '[formcontrolname="patientMobileNo"]' });
  await app.sleep(2);
  // Unknown number opens Create Customer
  await app.waitText('Create Customer');
  // Mobile carried into the window
  await app.assertValue('#txtMobileNo', '{ctx.mob}');
  await app.screenshot('TC_GRBI_046_create');
  // Customer name
  await app.fill('#txtName', 'QA_Rv_{ctx.mob}', { insideModal: true });
  // Save customer
  await app.press('F10', { target: '#txtName' });
  await app.sleep(3);
  // Create Customer closed
  await app.assertNotVisible('#txtMobileNo');
  // New customer is on the bill
  await app.assertValue('[formcontrolname="PatientName"]', 'QA_Rv_{ctx.mob}');
  // Esc Close the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // Mobile No.
  await app.click('[formcontrolname="patientMobileNo"]');
  // Space opens the customer list
  await app.press('Space', { target: '[formcontrolname="patientMobileNo"]' });
  await app.waitText('Customer List');
  await app.sleep(1.5);
  await app.fill('input#SearchBox', '{ctx.mob}', { insideModal: true });
  await app.sleep(2.5);
  // Customer found by mobile
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.mob}")][contains(.,"QA_Rv_{ctx.mob}")]');
  // Pick it
  await app.press('Enter', { target: 'input#SearchBox', note: 'Pick it' });
  await app.sleep(2.5);
  await app.assertValue('[formcontrolname="patientMobileNo"]', '{ctx.mob}');
  // Name filled automatically from the customer master
  await app.assertValue('[formcontrolname="PatientName"]', 'QA_Rv_{ctx.mob}');
  await app.screenshot('TC_GRBI_046_pick');
  await app.cleanup(async () => {
    // Esc Close the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Again Esc if a Select Store popup came first
    await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
    await app.waitText('Getting Started');
  });
});
