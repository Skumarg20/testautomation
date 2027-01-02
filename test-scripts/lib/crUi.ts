/**
 * Control Room through its own screen, the way a QA does it (Downloads/control room.xlsx, FE_CR_*, reviewed by Preeti):
 * Settings gear (a#aControlRoomSetting) > Dashboard Setting > Control Room > Configure, change a row, Esc >
 * "Save Changes ?" > Save / Cancel / Don't Save > "Changes in control room setting, page need to refresh." > OK.
 *
 * Live facts (probe 14-Dec-2026, QA GST Chemist, books6):
 *   - the "Save Changes ?" alert has Save (#btnYes), Cancel (#btnNo) and Don't Save (ALSO id btnYes): buttons are
 *     taken by their text, never by id;
 *   - Esc with nothing changed goes straight to /dashboard, no alert;
 *   - every row has a History icon (svg <title>History</title>) that opens "Control Room History": Today / From /
 *     To / Apply and the columns S.No, Setting Name, Date Time, Value;
 *   - the left tabs: All Options, General, ..., Email Settings, SMS Settings, Work Flow, Integrations,
 *     Transaction SMS, Additional Fields, Counter Sale;
 *   - the header speed widget is <p class="smfnt ...">10 Mb/s</p>.
 *
 * A setting changed on this screen is told to the App (changedInUi), so the test's teardown puts it back even when
 * the test fails half way, and the undo journal has it if the run is stopped.
 */
import type { Page } from '@playwright/test';
import type { App } from './app';
import { settings } from './config';

export const CONFIGURE = 'xpath=//*[normalize-space()="Control Room"]/ancestor::*[.//button][1]//button[normalize-space()="Configure"]';
// Live 14-Dec-2026: #controlRoomSearchField is the Dashboard Setting box behind it ("Search here..", maxlength 25),
// not the Control Room's own box; that one has the placeholder "Search" in the tab's title bar.
export const SEARCH = 'input[placeholder="Search"]:visible:not(#controlRoomSearchField)';
const alertBtn = (text: string) => `xpath=//ngb-modal-window//button[normalize-space()=${text.includes("'") ? `"${text}"` : `'${text}'`}]`;
export const SAVE_BTN = alertBtn('Save');
export const CANCEL_BTN = alertBtn('Cancel');
export const DONT_SAVE_BTN = alertBtn("Don't Save");
export const OK_BTN = alertBtn('OK');
export const SPEED = 'p.smfnt:has-text("Mb/s")';

/** Dashboard > Settings gear > Control Room > Configure; waits for the rows. */
export async function openControlRoom(app: App): Promise<void> {
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await settingsPanelWithControlRoom(app);
  await app.click(CONFIGURE);
  await app.waitText('Control Room');
  await app.assertVisible('select#ddl5097');      // a row every trade has: the rows are drawn
  await app.sleep(2);
}

/**
 * Live 1-Jan-2027 (pre 4.3.623.b, FE_CR_019 right after a sale bill): the gear opened 'Sale Bill Setting' (the last
 * screen's panel, no Control Room card) although the Dashboard was shown. Only then: that panel is closed, the
 * Dashboard is opened by its address and the gear clicked once more. When the card is there nothing is done.
 */
async function settingsPanelWithControlRoom(app: App): Promise<void> {
  const card = app.page.locator(CONFIGURE).first();
  for (let w = 0; w < 6; w++) {
    if (await card.isVisible().catch(() => false)) return;
    await app.page.waitForTimeout(500);
  }
  const title = ((await app.page.locator('xpath=//*[contains(normalize-space(.)," Setting")][not(*)]').filter({ visible: true }).first().innerText().catch(() => '')) || '').trim();
  await app.note(`the Settings gear did not show the Control Room card${title ? ` (it shows '${title.slice(0, 40)}')` : ''}: closing that panel and opening the Dashboard again`);
  await app.click('#aControlRoomSetting', { optional: true, note: 'Settings gear again (closes that panel)' });
  await app.sleep(1);
  await app.page.goto(`${settings.BASE_URL}/dashboard`, { waitUntil: 'domcontentloaded' }).catch(() => undefined);
  await app.waitText('Net Sale');
  await app.sleep(3);
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
}

/** Esc > 'Save Changes ?' > Save > 'page need to refresh' > OK, then the app reloads. */
export async function escSave(app: App, shot = ''): Promise<void> {
  await app.press('Escape');
  await app.waitText('Save Changes ?');
  await app.click(SAVE_BTN, { insideModal: true });
  await app.waitText('Changes in control room setting, page need to refresh.');
  if (shot) await app.screenshot(shot);
  await app.click(OK_BTN, { insideModal: true });
  await app.sleep(8);
}

/** Type in the Control Room search box (key by key: the list filters on each key). */
export async function search(app: App, text: string): Promise<void> {
  // filled, not clicked: live the box was "outside of the viewport" for a click (app.fill clicks first: 60 s wait).
  // Live (FE_CR_004, 14-Dec-2026) the typed text was wiped by the screen still loading: typed again until it stays.
  const box = app.page.locator(SEARCH).first();
  for (let k = 0; k < 3; k++) {
    await box.scrollIntoViewIfNeeded().catch(() => undefined);
    await box.fill('');
    if (text) await box.pressSequentially(text, { delay: 40 });
    await app.sleep(2);
    if ((await box.inputValue()) === text) return;
  }
  throw new Error(`the Control Room search box does not keep '${text}'`);
}

/** The option the QA sees in a Control Room select. */
export async function shown(page: Page, css: string): Promise<string> {
  return page.locator(css).first().evaluate((e) => {
    const s = e as HTMLSelectElement;
    return s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : '';
  });
}

/** A setting this test changed on the Control Room screen (not through ensureSetting): its teardown puts it back.
 *  Call app.ensureSetting('<label> = <baseline>') before the change, so the baseline is what is put back. */
export function changedInUi(app: App, label: string, value: string): void {
  (app as unknown as { rememberSetting(l: string, r: { changed?: boolean; value?: string }): void })
    .rememberSetting(label, { changed: false, value });
}

/** Set a setting on the Control Room screen and save it (Esc > Save > OK); told to the App for the put back. */
export async function setAndSave(app: App, css: string, label: string, value: string, shot = ''): Promise<void> {
  await app.select(css, value);
  await app.sleep(1);
  changedInUi(app, label, value);
  await escSave(app, shot);
}

/** The value of a field in the open screen's own settings panel (the gear on Create Item), read and closed again. */
export async function readFormSetting(page: Page, label: string): Promise<string> {
  await page.locator('#aControlRoomSetting').first().click();
  const q = label.includes('"') ? `'${label}'` : `"${label}"`;
  const sel = page.locator(`xpath=//*[normalize-space(text())=${q}]/ancestor::*[.//select][1]//select`).first();
  try {
    await sel.waitFor({ state: 'visible', timeout: 8000 });
  } catch {
    await page.getByText('Advance Setting', { exact: true }).first().click();
    await sel.waitFor({ state: 'visible', timeout: 8000 });
  }
  const v = await sel.evaluate((e) => { const s = e as HTMLSelectElement; return s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : ''; });
  await page.evaluate(`() => { const b = [...document.querySelectorAll('button.itemcontrolClose')].find(e => {
    const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth; });
    if (b) b.click(); }`);
  await page.waitForTimeout(1000);
  return v;
}

/**
 * Set one Control Room dropdown on the screen (search `find`, select `css` = `value`, Esc > Save > OK) and read it back.
 * For settings whose quick (API) change is not right (Item Code Generation shares field 1 with Item Code Required?;
 * Product Alias Required? read empty after the quick change, 14-Dec-2026). Returns the value it had before.
 * Not journaled: the caller puts it back with this function (in a finally block).
 */
export async function screenSet(app: App, css: string, value: string, find: string): Promise<string> {
  await openControlRoom(app);
  await search(app, find);
  const before = await shown(app.page, css);
  if (before !== value) {
    await app.select(css, value, { note: `${find} = ${value} (on the Control Room screen)` });
    await app.sleep(1);
    await escSave(app);
    await openControlRoom(app);
    await search(app, find);
  }
  const now = await shown(app.page, css);
  await app.press('Escape');
  await app.click(DONT_SAVE_BTN, { optional: true, insideModal: true });
  await app.sleep(2);
  if (now !== value) throw new Error(`the Control Room shows ${find} = ${JSON.stringify(now)} after saving ${JSON.stringify(value)}`);
  return before;
}
