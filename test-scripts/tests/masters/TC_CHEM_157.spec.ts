// TC_CHEM_157: Prescription create: header fields and item grid columns
// Source: test-cases/trades/trade_chemist_pharma.yaml (manual case); written as a Playwright script on 11-Dec-2026.
// Reviewer remark (TestCase_withRemark.xlsx): "Correct" -> steps and expected result are taken as they are.
// Module: masters   Priority: p3
// Tags: trade:chemist, prescription, masters, view
// Preconditions:
//   - Company QA Chemist (business type 5); Control Room 'Prescription Master' = Yes (Chemist default); admin user
// Expected:
//   - Header: Pres. No., Pres. Date, Pres. for Days, Patient, Doctor
//   - Grid columns: Item Description, Pres. Days, Dose/ML, Quantity, Unit, Days, Rate, Amount
// Destructive: no
import { test, expect } from '../../lib/fixtures';

/** Every column heading of the prescription item grid (the grid is scrolled sideways so no column is missed). */
const GRID_HEADINGS = `() => {
  const seen = [];
  const read = () => document.querySelectorAll('.ag-header-cell').forEach(c => { const t = (c.innerText || '').trim(); if (t && !seen.includes(t)) seen.push(t); });
  read();
  document.querySelectorAll('.ag-center-cols-viewport, .ag-body-horizontal-scroll-viewport, .ag-header-viewport').forEach(v => { v.scrollLeft = 5000; });
  return new Promise(done => setTimeout(() => { read(); done(seen); }, 800));
}`;

test('Prescription Create Shows Header Fields And Grid Columns → Open Prescription List In QA Chemist → Create/F2 → Header Has Pres. No., Pres. Date, Pres. for Days, Patient, Doctor → Grid Has Item Description, Pres. Days, Dose/ML, Quantity, Unit, Days, Rate, Amount → Esc', { tag: ['@TC_CHEM_157', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_157', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Prescription Master = Yes'] });
  await app.ensureSetting('Prescription Master = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Master > Other Master > Prescription
  await app.goto('/chemist/prescription');
  await app.waitText('Prescription List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Prescription Master');
  await app.sleep(3);
  expect(app.page.url()).toContain('/prescription-create');
  // Header fields
  await app.assertVisible('#txtPrescriptionNo');
  await app.assertVisible('xpath=//label[normalize-space()="Pres. No."]');
  await app.assertVisible('xpath=//label[normalize-space()="Pres. Date"]');
  await app.assertVisible('xpath=//label[normalize-space()="Pres. for Days"]');
  await app.assertVisible('#txtPresForDay');
  await app.assertText('Patient Details');
  await app.assertVisible('button#txtPatientCode');
  await app.assertText('Doctor Details');
  await app.assertVisible('button#txtdoctorCode');
  // Grid columns
  const headings = (await app.page.evaluate(GRID_HEADINGS)) as string[];
  await app.note('Grid columns shown: ' + headings.join(' | '));
  await app.screenshot('TC_CHEM_157');
  const plain = headings.map((h) => h.replace(/^\*/, '').trim());
  for (const want of ['Item Description', 'Pres. Days', 'Dose/ML', 'Quantity', 'Unit', 'Days', 'Rate', 'Amount']) {
    expect.soft(plain, `grid column "${want}" (shown: ${headings.join(' | ')})`).toContain(want);
  }
  // Esc closes without saving
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Reviewer remark (14-Dec-2026): after Esc the Prescription list is shown
  await app.waitText('Prescription List', { note: 'after Esc the Prescription list is shown' });
  expect(app.page.url(), 'back on the Prescription list').not.toContain('/prescription-create');
  await app.press('Alt+h');
  await app.sleep(2);
});
