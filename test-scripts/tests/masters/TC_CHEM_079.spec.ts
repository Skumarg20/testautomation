// TC_CHEM_079: Patient master list columns include Abha Status   (P3; QA Chemist)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Screen: route /chemist/patient (ai-projects e2e/pages/abha/patient_master.py; patientmaster.component.ts).
// Test data: none (read only). Setting: Control Room 'Patient Master' = Yes (ensureSetting).
// Data note: header texts are compared after trimming and folding spaces; 'Mobile No' also matches 'Mobile No.'.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const COLUMNS: [string, RegExp][] = [
  ['Mobile No', /^Mobile No\.?$/i], ['ID', /^ID$/i], ['Name', /^Name$/i], ['Gender', /^Gender$/i], ['Age', /^Age$/i],
  ['Address', /^Address$/i], ['Abha Status', /^Abha Status$/i], ['Status', /^Status$/i],
];

test('Patient master list columns include Abha Status',
  { tag: ['@TC_CHEM_079', '@p3', '@masters', '@patient'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_079', createsData: false });

  await test.step('1. Open Master > Other Master > Patient (URL /chemist/patient)', async () => {
    await app.useCompany('QA Chemist');
    await app.ensureSetting('Patient Master = Yes');
    await os.home(app);
    await app.goto('/chemist/patient', { note: 'Master > Other Master > Patient' });
    await app.sleep(4);
    await app.assertVisible('.ag-header-cell >> nth=0', { note: 'the patient grid is shown' });
  });

  await test.step('2. Read the column headers of the patient grid', async () => {
    const heads = (await app.page.locator('.ag-header-cell').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
    await app.note(`patient grid columns: ${JSON.stringify(heads)}`);
    await app.screenshot('TC_CHEM_079');
    for (const [name, re] of COLUMNS) expect(heads.some((h) => re.test(h)), `grid column '${name}'`).toBe(true);
    expect(heads.some((h) => /^Abha Status$/i.test(h)), 'the Abha Status column is present').toBe(true);
    await os.home(app);
  });
});
