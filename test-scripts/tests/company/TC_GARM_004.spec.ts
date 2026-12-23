// TC_GARM_004: Garment company seeds Default Qty = 1 for barcode scanning   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/crUi.ts (Settings gear > 'Dashboard Setting' > Control Room Configure > Search, live 14-Dec-2026); the row's
// Configure button as lib/controlRoom.ts openRowConfigure finds it; a Configure window field = the first select / input
// after its label (the window is read only, closed with Esc, never saved).
// Barcode Management is a ONE-WAY setting: its Configure window is only opened and read; nothing in it is selected.
// Where 'Default Qty' sits (inside Barcode Management > Configure or as a top-level row) is UNVERIFIED (sheet step 5):
// the window is searched for 'Default Qty' / 'Default Sale Qty' first, then the Control Room search bar.
// Company: no fresh Garment company can be made here, so QA Garment is read (it may have been changed by other tests),
// opened without the baseline put-back. Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import * as crUi from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const CONFIGURE = "xpath=//div[contains(@class,'row')][./div[normalize-space()='Barcode Management']]//button[normalize-space()='Configure']";
const WIN = '(//ngb-modal-window)[last()]';
const LABELS = ['Default Qty', 'Default Sale Qty'];
const labelX = (scope: string, l: string) => `${scope}//*[normalize-space(text())="${l}"]`;
const fieldX = (scope: string, l: string) => `xpath=${labelX(scope, l)}/following::*[self::select or self::input][not(@type="hidden")][1]`;

/** The value a select (its shown option) or an input holds. */
async function valueOf(page: Page, sel: string): Promise<string> {
  return page.locator(sel).first().evaluate((e) => {
    if (e.tagName === 'SELECT') { const s = e as HTMLSelectElement; return s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : ''; }
    return String((e as HTMLInputElement).value ?? '').trim();
  });
}

test('Garment company seeds Default Qty = 1 for barcode scanning',
  { tag: ['@TC_GARM_004', '@p2', '@company', '@settings', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_004', createsData: false });
  const page = app.page;
  let value = '';

  await test.step("1. Log in and open the company named in 'Before you start'", async () => {
    await app.useCompany('QA Garment', { noBaseline: true });
  });

  await test.step("2-3. Click the Settings (gear) icon on the dashboard; on the 'Control Room' row click 'Configure'", async () => {
    await crUi.openControlRoom(app);
  });

  await test.step("4. Search 'Barcode Management' and click its 'Configure' button", async () => {
    await crUi.search(app, 'Barcode Management');
    await app.click(CONFIGURE, { note: 'Barcode Management > Configure' });
    await app.sleep(2);
    await app.assertVisible(`xpath=${WIN}`, { note: 'the Barcode Management configure window opens' });
  });

  await test.step("5-6. In the configure window find 'Default Qty' (design doc name 'Default Sale Qty'); if not there, search 'Default Qty' in the Control Room search bar; read the value", async () => {
    let found = '';
    for (const l of LABELS) if (await page.locator(`xpath=${labelX(WIN, l)}`).count()) { found = l; break; }
    if (found) {
      value = await valueOf(page, fieldX(WIN, found));
      await app.note(`Barcode Management > Configure > ${found} = ${value}`);
      await app.screenshot('TC_GARM_004_configure');
      await app.press('Escape', { note: 'Close the configure window without saving' });
      await app.click(`xpath=${WIN}//button[normalize-space()="No" or normalize-space()="Don't Save"]`, { optional: true, insideModal: true, note: 'do not save' });
      await app.sleep(1.5);
    } else {
      await app.note("'Default Qty' is not in the Barcode Management configure window: searched in the Control Room instead");
      await app.press('Escape', { note: 'Close the configure window without saving' });
      await app.click(`xpath=${WIN}//button[normalize-space()="No" or normalize-space()="Don't Save"]`, { optional: true, insideModal: true, note: 'do not save' });
      await app.sleep(1.5);
      await crUi.search(app, 'Default Qty');
      const row = "//div[contains(@class,'row')][./div[normalize-space()='Default Qty']]";
      await app.assertVisible(`xpath=${row}`, { note: "the Control Room row 'Default Qty'" });
      value = await valueOf(page, `xpath=${row}//*[self::select or self::input][not(@type="hidden")][1]`);
      await app.note(`Control Room > Default Qty = ${value}`);
    }
    expect(Number(value.replace(/,/g, '')), 'Default Qty = 1 in the Garment company').toBe(1);
  });

  await test.step('7. Press Esc without saving', async () => {
    await app.press('Escape', { note: 'Esc without saving' });
    await app.sleep(2);
    const asked = await page.getByText('Save Changes ?').first().isVisible().catch(() => false);
    if (asked) await app.click(crUi.DONT_SAVE_BTN, { insideModal: true, note: "Don't Save" });
    expect(asked, 'nothing is saved: no "Save Changes ?" alert on Esc').toBe(false);
  });

  await os.home(app);
});
