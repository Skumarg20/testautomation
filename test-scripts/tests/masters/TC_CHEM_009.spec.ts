// TC_CHEM_009: D.L. No. Required? = No hides the drug licence fields on Create Ledger   (P2; QA Pharma Distribution)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it changed the setting through the quick API path; the sheet
// walks the Control Room screen (gear > Configure > search 'D.L.' > set > Esc > Save Changes), done here with lib/crUi
// (live 14-Dec-2026). The row's select is found by its label 'D.L. No. Required?' (its id differs between crawls).
// Test data: none (the ledger form is left without saving).
// Setting: the precondition value Yes is made sure first (ensureSetting, journaled), set to No on the screen and put back
// to Yes on the screen (step 9); the fixture also puts it back if the test stops half way.
// Field selectors: headings 'DL. No.' / 'Exp. Date' (sheet words), expiry box #txtDLExpiryDate (sheet ref, e2e TC-0426).
// Destructive: changes a Control Room setting (put back); no data saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ui from '../../lib/crUi';

const LABEL = 'D.L. No. Required?';
const DL_SELECT = `xpath=//*[normalize-space(text())="${LABEL}"]/ancestor::*[.//select][1]//select`;
const DL_NO = 'xpath=//label[contains(normalize-space(),"DL. No.")]';
const EXP = 'xpath=//label[contains(normalize-space(),"Exp. Date")]';

/** Control Room screen: search 'D.L.', set 'D.L. No. Required?' = value, Esc > Save > OK. */
async function dlRequired(app: App, value: 'Yes' | 'No'): Promise<void> {
  await ui.openControlRoom(app);
  await ui.search(app, 'D.L.');
  await app.select(DL_SELECT, value, { note: `${LABEL} = ${value}` });
  await app.sleep(1);
  ui.changedInUi(app, LABEL, value);
  await ui.escSave(app);
}

/** Alt+L, F2 (Create Party), Group Sundry Debtors, Licence Info tab clicked when it is there. */
async function createPartyForm(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create Party' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Group Sundry Debtors' });
  await app.assertVisible('#txtlegername', { note: 'the ledger form is open' });
  await app.click('xpath=//a[normalize-space()="Licence Info"]', { optional: true, note: 'Licence Info tab (when shown)' });
  await app.sleep(1.5);
}

async function leaveForm(app: App): Promise<void> {
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave without saving: Yes' });
  await app.sleep(2);
  await os.home(app);
}

test('D.L. No. Required? = No hides the drug licence fields on Create Ledger',
  { tag: ['@TC_CHEM_009', '@p2', '@masters', '@drug-licence'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_009', createsData: false });

  try {
    await test.step('1-2. Open the dashboard (Alt+H) and click the Settings (gear) icon at the right; on the \'Control Room\' card click Configure', async () => {
      await app.useCompany('QA Pharma Distribution');
      await app.ensureSetting(`${LABEL} = Yes`);   // backup: the value put back at the end
      await ui.openControlRoom(app);
    });

    await test.step("3. Type 'D.L.' in the Control Room search box", async () => {
      await ui.search(app, 'D.L.');
      if (!app.failed) expect(await ui.shown(app.page, DL_SELECT), `${LABEL} is Yes before the change`).toBe('Yes');
    });

    await test.step("4. Set 'D.L. No. Required?' = No", async () => {
      await app.select(DL_SELECT, 'No', { note: `${LABEL} = No` });
      await app.sleep(1);
      ui.changedInUi(app, LABEL, 'No');
    });

    await test.step("5. Press Esc and answer Yes to 'Save Changes'", async () => {
      await ui.escSave(app, 'TC_CHEM_009_cr');
      await app.assertSetting(`${LABEL} = No`);
    });

    await test.step('6-7. Press Alt+L (Ledger list) and F2 (Create Party); set Group Sundry Debtors and look at the tabs and fields', async () => {
      await createPartyForm(app);
      await app.assertNotVisible(DL_NO, { note: 'With No: no DL No. field' });
      await app.assertNotVisible(`${DL_NO}/following::input[1]`, { note: 'With No: no DL number box' });
      await app.assertNotVisible(EXP, { note: 'With No: no DL expiry date field' });
      await app.assertNotVisible('#txtDLExpiryDate', { note: 'With No: no DL expiry date box' });
      await app.screenshot('TC_CHEM_009_no');
    });

    await test.step('8. Press Esc without saving', async () => {
      await leaveForm(app);
    });

    await test.step("9. Put 'D.L. No. Required?' back to Yes in Control Room", async () => {
      await dlRequired(app, 'Yes');
      await app.assertSetting(`${LABEL} = Yes`);
      // Expected 2: after restoring Yes the fields come back
      await createPartyForm(app);
      await app.assertVisible(DL_NO, { note: 'After Yes: the DL No. field is back' });
      await app.assertVisible('#txtDLExpiryDate', { note: 'After Yes: the DL expiry date box is back' });
      await app.screenshot('TC_CHEM_009_yes');
    });
  } finally {
    await app.cleanup(async () => {
      await leaveForm(app);
    });
  }
});
