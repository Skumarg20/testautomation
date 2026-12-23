// TC_CHEM_010: Rename DL heading in Control Room changes the label on the ledger form   (P3; QA Pharma Distribution)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Screens: Control Room through lib/crUi (gear > Configure > search > Esc > 'Save Changes ?' Save > OK, live 14-Dec-2026);
// the licence heading sub-window is ContRoomSettingLedgerHeading with the form field DLHeading (sheet refs:
// UtililityComponent/ControlRoom/ledger.subsetting.ts, registry:setting:85 'T^^^DL. No.^^^').
// QUESTION: how the heading sub-window opens from the 'D.L. No. Required?' row is UNVERIFIED (sheet ref 3). The script clicks
// the row's configure control (a link / button / icon titled or reading 'Configure' / 'Setting'); its save button is
// taken by its text 'Save'. Confirm both on the first run.
// Test data: none saved. The heading is renamed to QA_DLNO and put back to the noted value ('DL. No.') in the clean-up too.
// Setting: 'D.L. No. Required?' = Yes is the precondition (ensureSetting, journaled, put back by the fixture).
// Destructive: changes the DL heading of the company (put back); no ledger saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ui from '../../lib/crUi';

const LABEL = 'D.L. No. Required?';
const ROW = `//*[normalize-space(text())="${LABEL}"]/ancestor::*[.//select][1]`;
const CONFIGURE = `xpath=(${ROW}//*[self::a or self::button or self::i or self::span or self::img][contains(translate(normalize-space(.),"CONFIGURESTING","configuresting"),"configure") or contains(translate(@title,"CONFIGURESTING","configuresting"),"configure") or contains(translate(@title,"CONFIGURESTING","configuresting"),"setting")])[1]`;
const HEADING = 'xpath=//ngb-modal-window//*[@formcontrolname="DLHeading"]';
const HEADING_SAVE = 'xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(.),"Save")]';
const NEW_HEADING = 'QA_DLNO';
const OLD_HEADING = 'DL. No.';
const dlLabel = (text: string) => `xpath=//label[normalize-space()="${text}"]`;

/** Control Room screen: search 'D.L.', open the licence heading window of 'D.L. No. Required?'. */
async function openHeadingWindow(app: App): Promise<void> {
  await ui.openControlRoom(app);
  await ui.search(app, 'D.L.');
  await app.click(CONFIGURE, { note: `configure / sub-setting window of '${LABEL}'` });
  await app.sleep(2);
  await app.assertVisible(HEADING, { note: "'DL Heading' box" });
}

/** In the heading window: DL Heading = text; save the window; Esc > 'Save Changes' Save > OK. */
async function setHeading(app: App, text: string): Promise<void> {
  await app.press('Control+a', { target: HEADING });
  await app.fill(HEADING, text, { insideModal: true, note: `DL Heading = ${text}` });
  await app.click(HEADING_SAVE, { insideModal: true, note: 'Save the heading window' });
  await app.sleep(2);
  await ui.escSave(app);
}

/** Alt+L, F2 (Create Party), Licence Info tab. */
async function licenceInfo(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create Party' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.click('xpath=//a[normalize-space()="Licence Info"]', { note: 'Licence Info tab' });
  await app.sleep(1.5);
}

async function leaveForm(app: App): Promise<void> {
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave without saving: Yes' });
  await app.sleep(2);
  await os.home(app);
}

test('Rename DL heading in Control Room changes the label on the ledger form',
  { tag: ['@TC_CHEM_010', '@p3', '@masters', '@drug-licence'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_010', createsData: false });
  let renamed = false;
  let noted = '';

  try {
    await test.step('1-2. Open the dashboard (Alt+H) and click the Settings (gear) icon at the right; on the \'Control Room\' card click Configure', async () => {
      await app.useCompany('QA Pharma Distribution');
      await app.ensureSetting(`${LABEL} = Yes`);
      await ui.openControlRoom(app);
    });

    await test.step("3. Search 'D.L.' and open the configure / sub-setting window of 'D.L. No. Required?' (licence heading window)", async () => {
      await ui.search(app, 'D.L.');
      await app.click(CONFIGURE, { note: `configure / sub-setting window of '${LABEL}'` });
      await app.sleep(2);
      await app.assertVisible(HEADING, { note: "'DL Heading' box" });
      noted = (await app.readValue(HEADING, 'dlHeading', { note: 'the current DL heading (noted)' })).trim();
      if (!app.failed) expect(noted, `the current DL heading is '${OLD_HEADING}'`).toBe(OLD_HEADING);
    });

    await test.step("4-5. In 'DL Heading' replace 'DL. No.' with QA_DLNO and save the window; press Esc and answer Yes to 'Save Changes'", async () => {
      renamed = true;
      await setHeading(app, NEW_HEADING);
    });

    await test.step('6-7. Press Alt+L, then F2 (Create Party); open the Licence Info tab; read the label of the DL number field', async () => {
      await licenceInfo(app);
      await app.assertVisible(dlLabel(NEW_HEADING), { note: `Licence Info shows the label '${NEW_HEADING}'` });
      await app.assertNotVisible(dlLabel(OLD_HEADING), { note: `... instead of '${OLD_HEADING}'` });
      await app.screenshot('TC_CHEM_010_renamed');
    });

    await test.step("8. Press Esc; restore DL Heading to 'DL. No.' in Control Room", async () => {
      await leaveForm(app);
      await openHeadingWindow(app);
      await setHeading(app, OLD_HEADING);
      renamed = false;
      // Expected 2: after the restore the label is 'DL. No.' again
      await licenceInfo(app);
      await app.assertVisible(dlLabel(OLD_HEADING), { note: `the label is '${OLD_HEADING}' again` });
      await app.screenshot('TC_CHEM_010_restored');
      await leaveForm(app);
    });
  } finally {
    await app.cleanup(async () => {
      await leaveForm(app);
      if (renamed) {
        await openHeadingWindow(app);
        await setHeading(app, OLD_HEADING);
      }
      await os.home(app);
    });
  }
});
