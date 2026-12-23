// TC_CHEM_088: M.R Required In Sale? = Yes shows the MR field on the sale bill; No hides it   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data: none is made (two bills are opened and left unsaved).
// Expected (sheet): Yes -> the M.R. field (mrName) is shown in the bill header; No -> the M.R. field is not shown.
// Settings: 'M.R.Master' = Yes and 'M.R Required In Sale?' = Yes, then No (QA Chemist baseline: both No); step 7 puts the
// values read at the start back and the fixture also puts the originals back (pass or fail).
// Party: the Cash ledger is not needed; the header is looked at as the bill opens.
// Destructive: changes two Control Room settings of QA Chemist and puts them back; no data.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CHEMIST = 'QA Chemist';
const MR = '[formcontrolname="mrName"]';

test('M.R Required In Sale? = Yes shows the MR field on the sale bill; No hides it',
  { tag: ['@TC_CHEM_088', '@p2', '@sales', '@mr'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_088', createsData: true });

  await test.step("1. Log in and open company QA Chemist (Control Room 'M.R.Master' = Yes; 'M.R Required In Sale?' = Yes)", async () => {
    await app.useCompany(CHEMIST);
    await app.setSetting('M.R.Master = Yes');
    await app.setSetting('M.R Required In Sale? = Yes');
    await app.assertSetting('M.R Required In Sale? = Yes');
  });

  await test.step('2. Open Sale > Bill and click Create (a new sale bill opens)', async () => {
    await newBill(app);
  });

  await test.step('3. Look at the bill header for the M.R. field (mrName)', async () => {
    await app.screenshot('TC_CHEM_088_yes');
    await app.assertVisible(MR, { note: 'Yes: the M.R. field is shown in the bill header' });
  });

  await test.step('4. Press Esc and discard', async () => {
    await os.home(app);
  });

  await test.step("5. Set 'M.R Required In Sale?' = No: Control Room: Dashboard > Settings icon > Control Room > Configure, type the setting name in the search box, set the value, press Esc and answer 'Yes' to Save Changes", async () => {
    await app.setSetting('M.R Required In Sale? = No');
    await app.assertSetting('M.R Required In Sale? = No');
  });

  await test.step('6. Open Sale > Bill > Create again and look for the M.R. field', async () => {
    await newBill(app);
    await app.screenshot('TC_CHEM_088_no');
    await app.assertNotVisible(MR, { note: 'No: the M.R. field is not shown' });
    await os.home(app);
  });

  await test.step('7. Restore the setting', async () => {
    await app.setSetting('M.R Required In Sale? = No');   // QA Chemist baseline
    await app.setSetting('M.R.Master = No');              // QA Chemist baseline
  });
});

/** Sale > Bill > Create (Alt+N): the new bill is open (header shown). */
async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
  await app.waitText('Party Name');
  await app.sleep(3);
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close Select Party, if it opened (the header is looked at)' });
  await app.sleep(1);
}
