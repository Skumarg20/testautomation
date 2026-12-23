// TC_CHEM_003: Chemist and Pharma: Rates Pick from Item Master or Batch defaults to Batchwise   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/crUi.ts (live 14-Dec-2026: Settings gear > Control Room Configure > Search; Esc with nothing changed
// goes straight to the dashboard).
// Rows: 'Rates Pick from Item Master or Batch' appears twice, select#ddl3045 (options Batchwise / ItemWise) and
// select#ddl3066 (Batchwise / ItemWise / No) (backend/config/control_room.json, qa_baseline live capture 20-Nov-2026).
// QUESTION: which of the two rows is the Sale Bill one is not recorded (no section title in the capture); the test
// asserts Batchwise on BOTH (KB row 160: types 5 and 13 seed Batchwise; the QA baseline shows Batchwise in both rows).
// Companies: QA Chemist (type 5), QA Pharma Distribution (type 13). Read only, opened without the baseline put-back.
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as crUi from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const ROWS = ['select#ddl3045', 'select#ddl3066'];

/** Steps 2-5: Alt+H > Settings gear > Control Room > Configure, search 'Rates Pick'; the value of each row. */
async function readRatesPick(app: App): Promise<string[]> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'Rates Pick');
  const out: string[] = [];
  for (const css of ROWS) {
    await app.assertVisible(css, { note: `'Rates Pick from Item Master or Batch' row ${css}` });
    const v = await crUi.shown(app.page, css);
    await app.note(`Rates Pick from Item Master or Batch (${css}) = ${v}`);
    out.push(v);
  }
  return out;
}

/** Step 6: Esc without saving; nothing changed, so no 'Save Changes ?' alert. */
async function escNoSave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc without saving' });
  await app.sleep(2);
  const asked = await app.page.getByText('Save Changes ?').first().isVisible().catch(() => false);
  if (asked) await app.click(crUi.DONT_SAVE_BTN, { insideModal: true, note: "Don't Save" });
  expect(asked, 'nothing is changed: no "Save Changes ?" alert on Esc').toBe(false);
}

test('Chemist and Pharma: Rates Pick from Item Master or Batch defaults to Batchwise',
  { tag: ['@TC_CHEM_003', '@p2', '@company', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_003', createsData: false });

  await test.step('1. Open QA Chemist', async () => {
    await app.useCompany('QA Chemist', { noBaseline: true });
  });

  await test.step("2-5. Open the dashboard (Alt+H), Settings (gear) > 'Control Room' Configure, type 'Rates Pick' and read 'Rates Pick from Item Master or Batch'", async () => {
    const v = await readRatesPick(app);
    for (let i = 0; i < ROWS.length; i++) expect(v[i], `QA Chemist: Rates Pick from Item Master or Batch (${ROWS[i]}) = Batchwise`).toBe('Batchwise');
  });

  await test.step('6. Press Esc without saving', async () => {
    await escNoSave(app);
  });

  await test.step('7. Repeat steps 2-6 in QA Pharma Distribution', async () => {
    await app.useCompany('QA Pharma Distribution', { noBaseline: true });
    const v = await readRatesPick(app);
    for (let i = 0; i < ROWS.length; i++) expect(v[i], `QA Pharma Distribution: Rates Pick from Item Master or Batch (${ROWS[i]}) = Batchwise`).toBe('Batchwise');
    await escNoSave(app);
  });

  await os.home(app);
});
