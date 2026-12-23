// TC_CPUR_145: Purchase Type field in Brk/Exp Issue via its settings   (P3; careportal 307481#0)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it tried to set
// 'Ask Purchase Type at the time of Billing?' as a Control Room row, but the sheet sets it in the window's own settings).
// Company: QA Chemist (sheet). Control Room: Brk/Exp Entry = Yes, BRK/EXP Issue = Yes (put back by the fixture).
// Test data the script makes itself: a NEW supplier (QA_Supp_CPUR_145_<time>), created from 'Select Party' of an unsaved
// purchase bill, so the Brk/Exp Issue header can be filled.
// Selectors: settings cog #aControlRoomSetting, 'Advance Setting' tab and the settings window Save (#btn-Save) as in
// sales/TC_CHEM_017 (passed) and purchase/TC_CPUR_036; Brk/Exp Issue entry from purchase/TC_CHEM_052 (live 11-Dec).
// The 'Brk/Exp Issue Setting' panel and the 'Ask Purchase Type at the time of Billing?' box are TODO live.
// Destructive: no entry is saved. The window setting is not a Control Room row (the fixture does not put it back): the
// spec reads it first and puts the old value back in a finally block (sheet step 7).
import { test } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SEARCH = 'xpath=//ngb-modal-window//input[@id="SearchBox"]';
const ASK = 'Ask Purchase Type at the time of Billing';
const ASK_BOX = `xpath=(//*[contains(normalize-space(text()),"${ASK}")]/following::select[1])[1]`;
/** A 'Purchase Type' field on the entry (not the settings text 'Ask Purchase Type ...'). */
const PURCHASE_TYPE = 'xpath=(//*[not(ancestor-or-self::*[contains(normalize-space(text()),"Ask Purchase Type")])][normalize-space(text())="Purchase Type" or starts-with(normalize-space(text()),"Purchase Type")] | //*[contains(@formcontrolname,"urchaseType") or contains(@id,"urchaseType")])[1]';

/** Purchase > Brk/Exp Issue > (+): the entry opens ('Brk/Exp Issue'). */
async function openIssue(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('purchase_brk_exp');
  await app.sleep(2);
  await app.assertText('Brk/Exp Issue');
}

/** Settings button of the window -> 'Brk/Exp Issue Setting' > 'Advance Setting' -> ASK = `value` -> save. Returns the value it had. */
async function setAsk(app: App, value: 'Yes' | 'No'): Promise<string> {
  await app.click('#aControlRoomSetting', { note: 'Settings button of the window' });
  await app.waitText('Brk/Exp Issue Setting');
  await app.sleep(1.5);
  await app.clickText('Advance Setting', { note: "'Advance Setting' tab" });
  await app.sleep(1.5);
  const was = await app.page.locator(ASK_BOX).first().evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text?.trim() ?? '').catch(() => '');
  await app.note(`${ASK}? was '${was}'`);
  await app.select(ASK_BOX, value, { note: `${ASK}? = ${value}` });
  await app.assertValue(ASK_BOX, value);
  // TODO live: the save button of the panel (#btn-Save in the Expiry & MFG window of TC_CHEM_017)
  await app.click('xpath=(//button[@id="btn-Save" or normalize-space()="Save" or normalize-space()="F10 Save"][not(ancestor::*[contains(@class,"d-none")])])[last()]', { note: 'Save the setting' });
  await app.sleep(2.5);
  return was;
}

/** Close the window with Esc (and its party list / 'leave?' question). */
async function closeIssue(app: App): Promise<void> {
  await app.press('Escape', { optional: true, note: 'Esc' });
  await app.sleep(1.5);
  await pur.leaveBill(app);
}

/** Entry Date (Enter) and the party of this run in 'Select Party'. */
async function header(app: App, supplier: string): Promise<void> {
  await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
  await app.waitText('Select Party');
  await app.fill(SEARCH, supplier, { insideModal: true });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window//div[@col-id][${pur.sameText(supplier)}])[1]`, { insideModal: true, note: `Party ${supplier}` });
  await app.press('Enter');
  await app.sleep(3);
}

test('Purchase Type field in Brk/Exp Issue via its settings',
  { tag: ['@TC_CPUR_145', '@p3', '@purchase', '@brkexp'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_145', createsData: false });
  const supplier = os.freshName('QA_Supp_CPUR_145');
  let original = '';
  let now = '';

  try {
    // Preconditions 1-3: company, Control Room settings, a supplier for the header (default Purchase Types are kept)
    await app.useCompany('QA Chemist');
    await app.ensureSetting('Brk/Exp Entry = Yes');
    await app.ensureSetting('BRK/EXP Issue = Yes');
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, supplier);
    await pur.leaveBill(app);

    await test.step('1. Open Purchase > Brk / Exp Issue and click (+)', async () => {
      await openIssue(app);
      await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list (the settings button is on the window)' });
      await app.sleep(1);
    });

    await test.step('2-4. Click the Settings button of the window; open \'Brk/Exp Issue Setting\' > \'Advance Setting\'; set \'Ask Purchase Type at the time of Billing?\' = Yes and save the setting', async () => {
      original = await setAsk(app, 'Yes');
      now = 'Yes';
    });

    await test.step('5. Close the window with Esc and open Purchase > Brk / Exp Issue (+) again', async () => {
      await closeIssue(app);
      await openIssue(app);
    });

    await test.step('6. Read the header fields after Entry Date / party', async () => {
      await header(app, supplier);
      await app.screenshot('TC_CPUR_145_yes');
      await app.assertVisible(PURCHASE_TYPE, { note: "Setting Yes: a 'Purchase Type' field is in the Brk/Exp Issue window" });
    });

    await test.step('7. Set the setting back to No afterwards', async () => {
      await closeIssue(app);
      await openIssue(app);
      await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list' });
      await setAsk(app, 'No');
      now = 'No';
      // Expected 2: with the setting No the field is not shown
      await closeIssue(app);
      await openIssue(app);
      await header(app, supplier);
      await app.screenshot('TC_CPUR_145_no');
      await app.assertNotVisible(PURCHASE_TYPE, { note: "Setting No: no 'Purchase Type' field" });
      await closeIssue(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (original && now && original !== now) {
        // the window setting goes back to the value it had before the test
        await openIssue(app);
        await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list' });
        await setAsk(app, original === 'Yes' ? 'Yes' : 'No');
        await closeIssue(app);
      }
      await os.home(app);
    });
  }
});
