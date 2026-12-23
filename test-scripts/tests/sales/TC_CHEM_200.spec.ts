// TC_CHEM_200: Sale Return configuration: Batch or Item wise Last Deal in Return & BRK/EXP and its Expiry & MFG block   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) read two settings by a guessed label and the third optionally.
// The four rows are read in the Control Room's 'Sale Return' row > Configure window (lib/controlRoom readSetting with the
// path 'Sale Return > <field>', the Configure-window reader). QUESTION: the sheet calls the group 'Sale Return
// configuration'; the Control Room row is assumed to be 'Sale Return' (label seen in backend/config/control_room.json).
// Read-only: nothing is changed or saved (sheet precondition: do not change values).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/controlRoom';
import { errText } from '../../lib/errors';

const CO = 'QA Chemist';
const GROUP = 'Sale Return';
const ROWS = ['Expiry & MFG', 'Free Quantity calculate in Sale Return & BRK/EXP', 'Batch or Item wise Last Deal in Return & BRK/EXP', 'Batch Window Index on'];

test('Sale Return configuration rows → QA Chemist → Control Room > Sale Return configuration → rows Expiry & MFG, Free Quantity calculate in Sale Return & BRK/EXP, Batch or Item wise Last Deal in Return & BRK/EXP, Batch Window Index on are present → Last Deal = Batchwise, Batch Window Index on = FIFO Date',
  { tag: ['@TC_CHEM_200', '@p3', '@sales', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_200', createsData: false });
  const got: Record<string, string> = {};
  const missing: string[] = [];

  await test.step('1-2. Open Settings > Control Room; open \'Sale Return configuration\' (or search \'Return\')', async () => {
    await app.useCompany(CO);
    await os.home(app);
  });

  await test.step("3-4. Find the rows 'Expiry & MFG', 'Free Quantity calculate in Sale Return & BRK/EXP', 'Batch or Item wise Last Deal in Return & BRK/EXP', 'Batch Window Index on'; read their values", async () => {
    for (const row of ROWS) {
      try {
        const r = await cr.readSetting(app.page, `${GROUP} > ${row}`);
        got[row] = r.value;
        await app.note(`Control Room ${GROUP} > ${r.label} = "${r.value}" (options ${JSON.stringify(r.options)})`);
      } catch (e) {
        missing.push(`${row}: ${errText(e).split('\n')[0]}`);
        await app.note(`Control Room ${GROUP} > ${row}: NOT FOUND (${errText(e).split('\n')[0]})`);
      }
    }
    expect(missing, 'All four rows are present').toEqual([]);
    expect(got['Batch or Item wise Last Deal in Return & BRK/EXP'], "'Batch or Item wise Last Deal in Return & BRK/EXP' = Batchwise (default)").toMatch(/^Batch\s*wise$/i);
    expect(got['Batch Window Index on'], "'Batch Window Index on' = FIFO Date (default)").toMatch(/^FIFO\s*Date$/i);
  });

  await test.step('5. Close with Esc without saving', async () => {
    await os.home(app);
  });
});
