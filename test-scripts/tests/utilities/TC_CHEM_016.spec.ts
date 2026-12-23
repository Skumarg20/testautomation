// TC_CHEM_016: Control Room expiry window opens only when Expiry Date or MFG Date is on   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Bill steps as sales/TC_CHEM_017 (passed 20-Nov-2026 in QA Pharma Distribution): Alt+N, Enter on Date, 'Select Party'
// row QA_Party_Debtor, Enter; Bill Settings gear #aControlRoomSetting; Advance Setting = the last tab; card
// 'Expiry & MFG4' > Configure; Expiry Date Required? = select #isExpiaryDate; Save = #btn-Save in the window. Other ids
// of the window: #txtcalculateNearExpiryDays, #nearExpiredItemsonBilling, #allowRateZERORateorBanIndicateforExpiredItems
// (TC_CHEM_019/020/021). The MFG select is the first select after the caption containing 'MFG Date'.
// Settings: 'Expiry Date Required' is first made Yes with ensureSetting (the baseline the fixture puts back) and the UI
// change is told to the App (crUi.changedInUi). Step 8 puts it back with app.setSetting (Control Room), then the MFG
// select is put back to the value read in step 4 in the same window.
// QUESTION: the sheet's expected 2 says the expiry window is not offered with both off, but 'Expiry Date Required?'
// itself lives in that window (sheet ref: UNVERIFIED) - asserted as the sheet expects (Configure of 'Expiry & MFG' not
// offered).
// QUESTION: the sheet lists the expired-items options as Ask / Ban / Indicate, the YAML as zero rate / ban / indicate:
// the sheet's Ask / Ban / Indicate is asserted.
// Company: QA Pharma Distribution (the sheet's). Data: party QA_Party_Debtor (used live by TC_CHEM_017).
// Destructive: changes two expiry settings for a moment and puts them back; the bill is left without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ui from '../../lib/crUi';

const CONFIGURE = "xpath=//*[normalize-space()='Expiry & MFG4']/ancestor::*[.//button[normalize-space()='Configure']][1]//button[normalize-space()='Configure']";
const MFG = 'xpath=(//ngb-modal-window//*[contains(normalize-space(text()),"MFG Date")]/following::select[1])[1]';
const SAVE = 'xpath=//ngb-modal-window//button[@id="btn-Save"]';
const LISTED: [string, RegExp][] = [
  ['Expiry Date Required?', /Expiry Date Required\?/i], ['MFG Date required', /MFG Date required/i],
  ['Expiry date format', /Expiry date format/i], ['Calculate Near Expiry Days', /Calculate Near Expiry Days/i],
  ['Near By On Sale & Purchase Bill Setting', /Near By On Sale & Purchase Bill Setting/i],
];

async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+N', { note: 'New Sale Bill' });
  await app.waitText('Party Name');
  await app.sleep(4);
  await app.press('Enter', { note: 'Enter on Date' });
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
}

async function advanceSetting(app: App): Promise<void> {
  await app.click('#aControlRoomSetting', { note: 'Bill Settings gear' });
  await app.sleep(2.5);
  await app.click('xpath=(//tabs//ul/li)[last()]', { note: "'Advance Setting' tab" });
  await app.sleep(2);
}

const shownOption = (app: App, sel: string) => app.page.locator(sel).first().evaluate((e) => {
  const s = e as HTMLSelectElement; return s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : '';
});

test('Control Room expiry window opens only when Expiry Date or MFG Date is on',
  { tag: ['@TC_CHEM_016', '@p3', '@utilities', '@expiry'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_016', createsData: true });
  let mfgBefore = '';
  let changed = false;

  try {
    await test.step("1. Press Alt+N (new Sale Bill); press Enter on Date and pick party QA_Party_Debtor in 'Select Party'", async () => {
      await app.useCompany('QA Pharma Distribution');
      await app.ensureSetting('Expiry Date Required = Yes');   // baseline put back by the fixture
      await newBill(app);
    });

    await test.step('2. Click the Bill Settings gear icon on the bill (top right)', async () => {
      await app.click('#aControlRoomSetting', { note: 'Bill Settings gear' });
      await app.sleep(2.5);
    });

    await test.step("3. Open the 'Advance Setting' tab and click Configure on the 'Expiry & MFG' card", async () => {
      await app.click('xpath=(//tabs//ul/li)[last()]', { note: "'Advance Setting' tab" });
      await app.sleep(2);
      await app.click(CONFIGURE, { note: "'Expiry & MFG' Configure" });
      await app.waitText('Expiry Date Required?');
      await app.sleep(1.5);
    });

    await test.step('4. Read every setting listed in the Expiry & MFG window', async () => {
      const text = ((await app.page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
      await app.note(`Expiry & MFG window: ${text.slice(0, 500)}`);
      await app.screenshot('TC_CHEM_016_window');
      for (const [name, re] of LISTED) expect(text, `the window lists '${name}'`).toMatch(re);
      await app.assertOptions('#allowRateZERORateorBanIndicateforExpiredItems >> visible=true', 'Ask|Ban|Indicate', { note: 'expired items: Ask / Ban / Indicate' });
      mfgBefore = await shownOption(app, MFG);
      await app.note(`MFG Date required before: ${mfgBefore}`);
    });

    await test.step("5. Set 'Expiry Date Required?' = No and MFG Date required = No; save the window", async () => {
      changed = true;
      await app.select('#isExpiaryDate', 'No', { note: 'Expiry Date Required? = No' });
      ui.changedInUi(app, 'Expiry Date Required', 'No');
      await app.sleep(1);
      await app.select(MFG, 'No', { note: 'MFG Date required = No' });
      await app.sleep(1);
      await app.click(SAVE, { insideModal: true, note: 'Save the Expiry & MFG window' });
      await app.sleep(3);
    });

    await test.step('6. Close the settings panel and reopen Bill Settings > Advance Setting', async () => {
      await app.press('Escape', { note: 'Close the settings panel' });
      await app.sleep(2);
      await advanceSetting(app);
    });

    await test.step('7. Look whether the Expiry & MFG Configure window is still offered and which fields it shows', async () => {
      await app.screenshot('TC_CHEM_016_both_off');
      await app.assertNotVisible(CONFIGURE, { note: 'with Expiry Date and MFG Date off the expiry window is not offered' });
    });

    await test.step("8. Put 'Expiry Date Required?' back to Yes; press Esc on the bill and leave without saving", async () => {
      await app.press('Escape', { optional: true, note: 'Close the settings panel' });
      await os.home(app);
      await app.setSetting('Expiry Date Required = Yes', { note: "Expiry Date Required? back to Yes" });
      if (mfgBefore && mfgBefore !== 'No') {
        await newBill(app);
        await advanceSetting(app);
        await app.click(CONFIGURE, { note: "'Expiry & MFG' Configure" });
        await app.waitText('Expiry Date Required?');
        await app.select(MFG, mfgBefore, { note: `MFG Date required back to ${mfgBefore}` });
        await app.click(SAVE, { insideModal: true, note: 'Save' });
        await app.sleep(3);
      }
      changed = false;
      await os.home(app);
    });
  } finally {
    if (changed) {
      await app.cleanup(async () => {
        await os.home(app);
        await app.setSetting('Expiry Date Required = Yes');
        if (mfgBefore && mfgBefore !== 'No') {
          await newBill(app);
          await advanceSetting(app);
          await app.click(CONFIGURE);
          await app.waitText('Expiry Date Required?');
          await app.select(MFG, mfgBefore);
          await app.click(SAVE, { insideModal: true });
          await app.sleep(3);
          await os.home(app);
        }
      });
    }
  }
});
