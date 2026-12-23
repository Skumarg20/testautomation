// TC_INV_029: Stock Transfer option is disabled until enabled in Control Room (Stock Transfer = Yes, Save, OK on the refresh alert)   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet).
// Setting: 'Stock Transfer' (select#ddl4129, backend/config/control_room.json; not a one-way setting). Step 1 sets it No
// with app.setSetting (journaled); steps 3-7 set it Yes on the Control Room screen (lib/crUi: gear > Configure > search >
// select > Esc > 'Save Changes ?' Save > refresh alert OK, live 14-Dec-2026) and tell the App (changedInUi). The fixture
// puts the ORIGINAL value back at the end, pass or fail (sheet: restore the original value).
// QUESTION: sheet alert 'Changes in Control Room Setting, Page Needs to be Refresh' vs the live text 'Changes in control
// room setting, page need to refresh.' (lib/crUi, TC_CPUR_127): the sheet's words are matched (case, "Needs"/"need",
// "to be" optional).
// TODO live: the side menu group 'Stock Management' and its 'Stock Transfer' entry are found by text / title.
// Destructive: changes one setting (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ui from '../../lib/crUi';

const CO = 'QA Billing General';
const SETTING = 'select#ddl4129';
const REFRESH_ALERT = /Changes in Control Room Setting,?\s*Page Needs? to (be )?Refresh/i;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

/** Opens the Stock Management side-menu group; returns whether a 'Stock Transfer' entry is shown and usable. */
async function stockMenu(app: App): Promise<{ shown: boolean; disabled: boolean }> {
  await os.home(app);
  await app.click('xpath=(//a[contains(@class,"dropdown-toggle")][contains(normalize-space(.),"Stock Management") or contains(@title,"Stock Management")])[1]', { note: 'Side menu: Stock Management' });
  await app.sleep(2);
  halt(app);
  return app.page.evaluate(() => {
    const links = [...document.querySelectorAll('a, li, button')].filter((e) => {
      const t = ((e as HTMLElement).innerText || e.getAttribute('title') || '').trim();
      return /^Stock Transfer$/i.test(t) && (e as HTMLElement).getClientRects().length > 0;
    }) as HTMLElement[];
    const disabled = links.length > 0 && links.every((e) => /disabled/i.test(e.className) || e.getAttribute('aria-disabled') === 'true'
      || e.hasAttribute('disabled') || getComputedStyle(e).pointerEvents === 'none');
    return { shown: links.length > 0, disabled };
  });
}

test('Stock Transfer option is disabled until enabled in Control Room → QA Billing General → Stock Transfer = No: no usable Stock Management > Stock Transfer → Control Room: search "Transfer", Stock Transfer = Yes, Save, OK on the refresh alert → Stock Transfer opens the transfer list → original value restored',
  { tag: ['@TC_INV_029', '@p2', '@inventory', '@stock-transfer', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_029', createsData: false });

  try {
    await app.useCompany(CO);

    await test.step("1. Set Control Room 'Stock Transfer' = No (Settings icon > Control Room > Configure > search 'Transfer'), Save, OK on the refresh alert", async () => {
      await app.setSetting('Stock Transfer = No');
      await app.assertSetting('Stock Transfer = No');
      await app.reload();
    });

    await test.step('2. Open the Stock Management menu and look for Stock Transfer', async () => {
      const m = await stockMenu(app);
      await app.note(`With No: Stock Transfer shown ${m.shown}, disabled ${m.disabled}`);
      expect(!m.shown || m.disabled, 'with No: the Stock Transfer option is not available / disabled').toBe(true);
    });

    await test.step('3. Open Settings icon > Control Room > Configure', async () => {
      await ui.openControlRoom(app);
    });

    await test.step("4. Search 'Transfer'", async () => {
      await ui.search(app, 'Transfer');
      await app.assertVisible(SETTING, { note: "the 'Stock Transfer' row" });
    });

    await test.step('5. Stock Transfer: select Yes', async () => {
      await app.select(SETTING, 'Yes', { note: 'Stock Transfer = Yes' });
      await app.sleep(1);
      ui.changedInUi(app, 'Stock Transfer', 'Yes');
    });

    await test.step('6. Click Save', async () => {
      // live (lib/crUi): Esc > 'Save Changes ?' > Save
      await app.press('Escape');
      await app.waitText('Save Changes ?');
      await app.click(ui.SAVE_BTN, { insideModal: true, note: 'Save' });
      await app.sleep(2);
    });

    await test.step("7. Click OK on 'Changes in Control Room Setting, Page Needs to be Refresh'", async () => {
      halt(app);
      await expect.poll(async () => (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' ').replace(/\s+/g, ' '),
        { message: "the alert 'Changes in Control Room Setting, Page Needs to be Refresh'", timeout: 15000 }).toMatch(REFRESH_ALERT);
      await app.click(ui.OK_BTN, { insideModal: true, note: 'OK' });
      await app.sleep(8);
      await app.assertSetting('Stock Transfer = Yes');
    });

    await test.step('8. After the page reloads open Stock Management', async () => {
      const m = await stockMenu(app);
      expect(m.shown && !m.disabled, 'with Yes after the refresh: Stock Management > Stock Transfer is available').toBe(true);
      await app.openScreen('stock_transfer', { note: 'Stock Management > Stock Transfer' });
      await app.waitText('Store Transfer List', { note: 'it opens the transfer list' });
      // expected 3: the original value is restored by the fixture (journal of app.setSetting / changedInUi)
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
