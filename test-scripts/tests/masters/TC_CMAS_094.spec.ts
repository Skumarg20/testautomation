// TC_CMAS_094: Agency 'Expiry Receive Upto' field appears only when the expiry setting is on   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA Chemist (sheet; the repeat in QA Pharma Distribution is not scripted here).
// The expiry setting CR 116 (isExpiaryDate): the sheet says Control Room > Configure > search 'Expiry'. The way that passed
// live (sales/TC_CHEM_017, 20-Nov-2026) is the same setting on the bill's gear: Sale bill > gear #aControlRoomSetting >
// Advance Setting (last tab) > 'Expiry & MFG4' > Configure > 'Expiry Date Required?' (select #isExpiaryDate) > Save
// #btn-Save. That window is not a Control Room row the fixture puts back, so this spec reads the value first and puts it
// back in a finally block. The bill itself is left without saving (no party is picked: the party list is closed).
// Agency screen: side-menu search 'Agency' > 'Master / Inventory Master / Agency', F2 Create (masters/TC_CMAS_090, 092).
// TODO live: the 'Expiry Receive Upto' box has no known id (KB: control expirereceiveupto); it is found by its label.
// Test data: none. Not destructive (nothing is saved; the setting is put back).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';

const COMPANY = 'QA Chemist';
const EXP_LABEL = 'xpath=(//*[not(self::script)][contains(normalize-space(text()),"Expiry Receive")])[1]';
const EXP_BOX = 'xpath=(//*[not(self::script)][contains(normalize-space(text()),"Expiry Receive")]/following::input[1])[1]';
const EXP_SELECT = '#isExpiaryDate >> visible=true';

async function home(app: App): Promise<void> {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Side-menu search (masters/TC_CMAS_124, passed): hover the menu, type, click the full menu path. */
async function menu(app: App, search: string, path: string): Promise<void> {
  await home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true });
  await app.sleep(3);
}

/** Sale bill gear > Advance Setting > 'Expiry & MFG4' > Configure (sales/TC_CHEM_017, passed 20-Nov-2026). */
async function openExpirySetting(app: App): Promise<void> {
  await home(app);
  await app.press('Alt+N', { note: 'New Sale Bill (its gear holds the expiry setting)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.press('Escape', { note: 'Close the party list: no party is needed to open the gear' });
  await app.sleep(1.5);
  await app.click('#aControlRoomSetting', { note: 'Bill Settings (gear)' });
  await app.sleep(2.5);
  await app.click('xpath=(//tabs//ul/li)[last()]', { note: 'Advance Setting tab' });
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space()=\'Expiry & MFG4\']/ancestor::*[.//button[normalize-space()=\'Configure\']][1]//button[normalize-space()=\'Configure\']', { note: "Configure on 'Expiry & MFG4'" });
  await app.waitText('Expiry Date Required?');
  await app.sleep(1.5);
}

/** The text of the option shown in a select ('' when not read). */
async function shownOption(app: App, sel: string): Promise<string> {
  if (app.failed) return '';
  return app.page.locator(sel).first().evaluate((e) => {
    const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim();
  }).catch(() => '');
}

/** Set 'Expiry Date Required?' (CR 116) to `want`, save, close the panel and leave the unsaved bill. Returns the value
 *  shown before the change. */
async function setExpiry(app: App, want: 'Yes' | 'No'): Promise<string> {
  await openExpirySetting(app);
  const was = await shownOption(app, EXP_SELECT);
  await app.note(`Expiry Date Required? was '${was}'`);
  await app.select('#isExpiaryDate', want, { note: `Expiry Date Required? = ${want}` });
  await app.sleep(2);
  await app.assertValue(EXP_SELECT, want);
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true, note: 'Save the Expiry & MFG settings' });
  await app.sleep(3);
  await app.press('Escape', { optional: true, note: 'Close the settings panel' });
  await app.sleep(2);
  await home(app);
  return was;
}

test("Agency 'Expiry Receive Upto' field appears only when the expiry setting is on → QA Chemist → CR 116 = Yes → Agency Create shows 'Expiry Receive Upto' = 90 → CR 116 = No → the field is not shown",
  { tag: ['@TC_CMAS_094', '@p3', '@masters', '@agency'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_094', createsData: false });
  let before = '';

  try {
    await test.step('1. Log in and open QA Chemist', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step("2. Settings > Control Room > Configure, search 'Expiry', set the CR 116 expiry setting to Yes, Esc, Save, Ok", async () => {
      before = await setExpiry(app, 'Yes');   // the value before is kept and put back at the end
    });

    await test.step("3-4. Open Master > Inventory Master > Agency; click 'Create' - the 'Create Agency' window opens", async () => {
      await menu(app, 'Agency', 'Master / Inventory Master / Agency');
      await app.waitText('List');
      await app.press('F2', { note: 'Create' });
      await app.waitText('Create');
      await app.sleep(2);
    });

    await test.step("5. Look for the field 'Expiry Receive Upto' and read its value", async () => {
      await app.assertVisible(EXP_LABEL, { note: "With the setting on, 'Expiry Receive Upto' is shown" });
      const v = await app.readValue(EXP_BOX, 'expiryUpto');
      if (!app.failed) expect(Number(v.replace(/,/g, '')), "'Expiry Receive Upto' default is 90").toBe(90);
    });

    await test.step('6. Press Esc', async () => {
      await app.press('Escape');
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving: Yes' });
      await app.sleep(2);
    });

    await test.step('7. Set the CR 116 setting to No and save', async () => {
      await setExpiry(app, 'No');
    });

    await test.step("8. Open Agency > Create again and look for 'Expiry Receive Upto'", async () => {
      await menu(app, 'Agency', 'Master / Inventory Master / Agency');
      await app.waitText('List');
      await app.press('F2', { note: 'Create' });
      await app.waitText('Create');
      await app.sleep(3);
      // the same form is open (its name box is there), so a missing label means the field is hidden, not that the form is gone
      await app.assertVisible('#txtCName', { note: 'Create Agency form is open' });
      await app.assertNotVisible(EXP_LABEL, { note: "With the setting off, 'Expiry Receive Upto' is not shown" });
      await app.press('Escape');
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving (nothing is saved)' });
      await app.sleep(2);
    });
  } finally {
    await app.cleanup(async () => {
      // put 'Expiry Date Required?' back to what it was (the fixture puts back only Control Room rows)
      await home(app);
      if (/^(yes|no)$/i.test(before.trim())) await setExpiry(app, (/^yes$/i.test(before.trim()) ? 'Yes' : 'No'));
      await home(app);
    });
  }
});
