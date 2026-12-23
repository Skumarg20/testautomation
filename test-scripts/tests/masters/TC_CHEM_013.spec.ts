// TC_CHEM_013: Narco/Sch-H Item Billing option is visible on the ledger only when the setting is Yes   (P2; QA Pharma Distribution)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run); its selectors are kept: 'Others' tab, '+ Add Details' #btnOthers,
// dropdown #ddlNarcoSchHItemBilling (sheet ref: TC_CHEM_014 flow).
// Test data: none (the ledger form is left without saving).
// Setting: 'Narco/Sch-H Item Billing Required?' is made sure Yes (ensureSetting = the backup), set to No (step 6) and back
// to Yes (step 8) with app.setSetting; journaled, so the fixture also puts it back if the test stops half way.
// Destructive: changes a Control Room setting (put back); no data saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const LABEL = 'Narco/Sch-H Item Billing Required?';
const NARCO = '#ddlNarcoSchHItemBilling';

/** Steps 2-3: Alt+L, F2 (Create Party), 'Others' tab, '+ Add Details' (Other Info). */
async function otherInfo(app: App, addDetailsOptional: boolean): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create Party' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.assertVisible('#txtlegername', { note: 'the ledger form is open' });
  await app.click('xpath=//a[normalize-space()="Others"]', { note: "'Others' tab" });
  await app.sleep(2);
  await app.click('#btnOthers', { optional: addDetailsOptional, note: "'+ Add Details' (Other Info)" });
  await app.sleep(2);
}

/** Step 5: Esc twice and leave without saving. */
async function leave(app: App): Promise<void> {
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Escape');
  await app.sleep(1);
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true, note: 'Close without saving' });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Discard? Yes (when asked)' });
  await app.sleep(2);
  await os.home(app);
}

test('Narco/Sch-H Item Billing option is visible on the ledger only when the setting is Yes',
  { tag: ['@TC_CHEM_013', '@p2', '@masters', '@narcotic'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_013', createsData: false });

  try {
    await test.step("1. Check Control Room 'Narco/Sch-H Item Billing Required?' = Yes", async () => {
      await app.useCompany('QA Pharma Distribution');
      await app.ensureSetting(`${LABEL} = Yes`);   // backup = the value put back at the end
      await app.assertSetting(`${LABEL} = Yes`);
    });

    await test.step("2-3. Press Alt+L and F2 (Create Party); click the 'Others' tab, then '+ Add Details' (Other Info)", async () => {
      await otherInfo(app, false);
    });

    await test.step("4. Look for 'Narco/Sch-H Item Billing' and open its dropdown", async () => {
      await app.waitText('Narco/Sch-H Item Billing', { note: "With Yes: Other Info shows 'Narco/Sch-H Item Billing'" });
      await app.assertOptions(NARCO, 'Allow All | Ban Both | Ban Narco | Ban Sch-H1 | Ban Sch-H2',
        { note: 'options Allow All / Ban Both / Ban Narco / Ban Sch-H1 / Ban Sch-H2' });
      await app.screenshot('TC_CHEM_013_yes');
    });

    await test.step('5. Press Esc twice and leave without saving', async () => {
      await leave(app);
    });

    await test.step("6. Set 'Narco/Sch-H Item Billing Required?' = No in Control Room (Esc > Save Changes Yes)", async () => {
      await app.setSetting(`${LABEL} = No`);
      await app.assertSetting(`${LABEL} = No`);
    });

    await test.step('7. Repeat steps 2-4', async () => {
      // '+ Add Details' may itself be gone with No: it is clicked when it is there
      await otherInfo(app, true);
      await app.assertNotVisible(NARCO, { note: "With No: the 'Narco/Sch-H Item Billing' dropdown is not shown" });
      await app.assertNoText('Narco/Sch-H Item Billing', { note: "With No: the 'Narco/Sch-H Item Billing' field is not shown" });
      await app.screenshot('TC_CHEM_013_no');
      await leave(app);
    });

    await test.step('8. Restore the setting to Yes', async () => {
      await app.setSetting(`${LABEL} = Yes`);
      await app.assertSetting(`${LABEL} = Yes`);
    });
  } finally {
    await app.cleanup(async () => {
      await leave(app);
    });
  }
});
