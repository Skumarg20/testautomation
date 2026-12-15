// TC_CHEM_195: Chemist sale grid columns: Product, Packing, Batch, Exp. Date, Unit, M.R.P, Amount
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:chemist, ui, batch, expiry, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Sale > Bill -> Create in the Chemist company
//   - KB: onedrive Prescription_Master_v1.0.docx 2.4 (Sale Bill grid Product, Packing, Batch, Exp. Date, Unit-2, TAB, M.R.P, Amount; header Patient Mob./ID, Patient Name, Address, Doctor Mob./ID, Doctor Name)
// Expected:
//   - Header has Patient Mob./ID, Patient Name, Address, Doctor Mob./ID, Doctor Name; grid has Product, Packing, Batch, Exp. Date, unit columns, M.R.P, Amount
// Destructive: yes
// spec-hash: d9a014b1d5dc2d50
import { test, expect } from '../../lib/fixtures';

test('Chemist sale grid columns: Product, Packing, Batch, Exp. Date, Unit, M.R.P, Amo… → in QA Chemist → Header has Patient Mob./ID, Patient Name, Address, Doctor Mob./ID, Do…', { tag: ['@TC_CHEM_195', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_195', createsData: false });
  await app.useCompany('QA Chemist');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.waitText('Welcome To Marg Books');
  await app.sleep(2);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Bill Date (also closes Set Transaction Preferences)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept date; Cash Account fills in
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Header label Party Name
  await app.assertText('Party Name');
  // Header label Bill No.
  await app.assertText('Bill No.');
  // Header label Date
  await app.assertText('Date');
  // Header label Patient Mob
  await app.assertText('Patient Mob');
  // Header label Patient Name
  await app.assertText('Patient Name');
  // Header label Address
  await app.assertText('Address');
  // Header label Doctor Mob
  await app.assertText('Doctor Mob');
  // Header label Doctor Name
  await app.assertText('Doctor Name');
  // Grid column Product
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Product"]');
  // Grid column Packing
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Packing"]');
  // Grid column Batch
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Batch"]', { note: 'Grid column Batch' });
  // Grid column Exp. Date
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Exp. Date"]');
  // Grid column M.R.P
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="M.R.P"]');
  // Grid column Amount
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Amount"]');
  // Unit column(s)
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][starts-with(normalize-space(),"Unit")]');
  await app.screenshot('TC_CHEM_195');
  // Clear the unfinished line
  await app.press('Escape');
  await app.sleep(2);
  // Close the bill
  await app.press('Escape');
  await app.sleep(2);
  await app.waitText('without saving', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
