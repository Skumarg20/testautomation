// TC_CMAS_234: Create Item settings icon opens the item part of Control Room   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: tests/masters/TC_CMAS_070 (Item List Alt+I, Create/F2 'Create Item', the screen's own settings panel opened by the gear
//   #aControlRoomSetting, label 'Is Agency Required?', Company/Agency field #txtcompName) and lib/crUi.readFormSetting.
// Company: QA Billing General (sheet). Test data: none saved (Create Item is closed with Esc).
// Setting: 'Is Agency Required?' is changed and set back the same way (step 8); it is not journaled by the fixture, so the
//   clean-up sets the value read at the start back if a step failed first.
// QUESTION: the crawl (inventory.yaml) lists the panel as Packing Required?, Default search by in Item list, Is Print Name
//   Required?, Is Agency Required?, Is Agency Column Visible?, Salt Required?, HSN Requried? - not Category Required ?, Rename or
//   Product Name Duplicate allowed? that the sheet names; the sheet's labels are asserted.
// Not destructive (the setting is put back). Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ui from '../../lib/crUi';

const COMPANY = 'QA Billing General';
const AGENCY_REQ = 'Is Agency Required?';
const SEL = `xpath=//*[normalize-space(text())="${AGENCY_REQ}"]/ancestor::*[.//select][1]//select`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

async function createItemForm(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.click('xpath=//button[contains(normalize-space(.),"Create")][not(ancestor::ngb-modal-window)]', { note: "Click 'Create'" });
  await app.waitText('Create Item');
  await app.sleep(3);
}
async function companyFieldShown(app: App): Promise<boolean> {
  const l = app.page.locator('#txtcompName');
  const n = Math.min(await l.count().catch(() => 0), 5);
  for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) return true;
  return false;
}
/** Settings icon > 'Is Agency Required?' = value > Esc (the sheet's way), then read back. */
async function setByEsc(app: App, value: string): Promise<string> {
  await app.click('#aControlRoomSetting', { note: 'Settings icon' });
  await app.sleep(1.5);
  await app.select(SEL, value, { note: `${AGENCY_REQ} = ${value}` });
  await app.sleep(1);
  await app.press('Escape', { note: 'Esc saves and closes the settings' });
  await app.sleep(2);
  halt(app);
  return ui.readFormSetting(app.page, AGENCY_REQ);
}

test('Create Item settings icon opens the item part of Control Room',
  { tag: ['@TC_CMAS_234', '@p3', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_234', createsData: false });
  const page = app.page;
  let original = '';
  let other = '';
  try {
    await test.step("1. Open Master > Inventory Master > Item; 'Item List' opens", async () => {
      await app.useCompany(COMPANY);
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List (Alt+I)' });
      await app.waitText('Item List');
    });
    await test.step("2. Click 'Create'; 'Create Item' opens", async () => {
      await createItemForm(app);
      halt(app);
      original = await ui.readFormSetting(page, AGENCY_REQ);
      await app.note(`${AGENCY_REQ} was '${original}'`);
    });
    await test.step('3. Click the Settings icon on the Create Item window', async () => {
      await app.click('#aControlRoomSetting', { note: 'Settings icon' });
      await app.sleep(2);
    });
    await test.step('4. Read the settings listed', async () => {
      halt(app);
      const panel = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
      await app.screenshot('TC_CMAS_234_settings');
      for (const re of [/Agency Required\s*\?/i, /Category Required\s*\?/i, /Rename/i, /Product Name Duplicate allowed\s*\?/i]) {
        expect(panel, `item setting ${re.source} is shown`).toMatch(re);
      }
      const opts = (await page.locator(SEL).first().locator('option').allInnerTexts()).map((o) => o.trim()).filter(Boolean);
      other = opts.find((o) => o.toLowerCase() !== original.toLowerCase()) ?? '';
      expect(other, `${AGENCY_REQ} has another value`).not.toBe('');
      await page.evaluate(`() => { const b = [...document.querySelectorAll('button.itemcontrolClose')].find(e => {
        const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth; }); if (b) b.click(); }`);
      await app.sleep(1);
    });
    await test.step("5-6. Set 'Agency Required ?' to the other value; press Esc to save and close the settings", async () => {
      const now = await setByEsc(app, other);
      expect(now, 'Esc saved the setting').toBe(other);
    });
    await test.step('7. Look at the Create Item form for the Company / Agency field', async () => {
      await createItemForm(app);
      halt(app);
      expect(await companyFieldShown(app), `Company / Agency field ${/^yes/i.test(other) ? 'appears' : 'disappears'} (${AGENCY_REQ} = ${other})`)
        .toBe(/^yes/i.test(other));
    });
    await test.step('8. Restore the setting the same way and close Create Item with Esc', async () => {
      const now = await setByEsc(app, original);
      expect(now, 'restored').toBe(original);
      await createItemForm(app);
      halt(app);
      expect(await companyFieldShown(app), `Company / Agency field follows the restored value ${original}`).toBe(/^yes/i.test(original));
      await app.press('Escape', { note: 'Close Create Item' });
      await app.click('ngb-modal-window #btnYes >> visible=true', { optional: true, insideModal: true });
      await app.sleep(1);
    });
  } finally {
    await app.cleanup(async () => {
      if (original && app.pendingFailure) {
        await createItemForm(app);
        await app.formSetting(`${AGENCY_REQ} = ${original}`);
      }
      await os.home(app);
    });
  }
});
