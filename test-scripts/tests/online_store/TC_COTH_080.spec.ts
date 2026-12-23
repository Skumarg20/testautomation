// TC_COTH_080: Online Store settings - delivery charges, custom charges and add-taxes options appear when accept orders is on   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Grocery (the sheet's precondition).
// Control Room row 'Store Setting' = select#ddl4409 (bindCode 4409, backend/config/cr_api_map.json); its 'Configure'
// button shows only while it is Yes. When it is No the script sets it Yes on the Control Room screen (lib/crUi.screenSet)
// and puts it back in the finally block. The 'Store Setting' window itself is never saved: the Control Room is left with
// Don't Save, so the delivery values typed in step 4 are not kept.
// Expected: the sheet's case expectation is asserted (Set Minimum order, Delivery Charge (value or %), Custom Charges,
// Add taxes on final cart and Rate Selection editable, values back after reopening).
// QUESTION: the sheet's own 'code fact' says only 'Rate Selection' is shown and there is no Save button (other rows
// commented out, online-store-setting.component.html:18-149) - then this case fails at step 3 by design of the sheet.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/crUi';

const STORE_SETTING = 'select#ddl4409';
const CONFIGURE = 'xpath=(//select[@id="ddl4409"]/ancestor::*[.//button[normalize-space()="Configure"]][1]//button[normalize-space()="Configure"])[1]';
const WINDOW = 'xpath=(//ngb-modal-window[.//*[normalize-space(text())="Store Setting"]])[last()]';
const rowOf = (re: string) => `xpath=(//ngb-modal-window//tr[td[contains(translate(normalize-space(.),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"${re}")]])[1]`;
const EXPECTED: [string, RegExp][] = [
  ['Set Minimum order', /minimum order/i],
  ['Delivery Charge', /delivery charge/i],
  ['Custom Charges', /custom charge/i],
  ['Add taxes on final cart', /add taxes/i],
  ['Rate Selection', /rate selection/i],
];

/** Particulars of every row of the open 'Store Setting' window. */
async function particulars(app: App): Promise<string[]> {
  return app.page.locator(`${WINDOW}//tbody/tr`).evaluateAll((rows) => rows.map((r) => {
    const tds = [...r.querySelectorAll('td')].map((c) => ((c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim());
    return tds.find((t) => /[a-z]{3}/i.test(t)) ?? '';
  })).catch(() => []);
}

/** Values of the controls in the row whose text contains `re` (selects as their shown option). */
async function rowValues(app: App, re: string): Promise<string[]> {
  return app.page.locator(rowOf(re)).first().evaluate((r) => [...r.querySelectorAll('input, select')].map((e) => {
    if (e instanceof HTMLSelectElement) return e.options[e.selectedIndex]?.text.trim() ?? '';
    const i = e as HTMLInputElement;
    return i.type === 'radio' || i.type === 'checkbox' ? `${i.value}:${i.checked}` : i.value;
  })).catch(() => []);
}

async function openWindow(app: App): Promise<void> {
  await app.click(CONFIGURE, { note: "'Store Setting' > Configure" });
  await app.waitText('Rate Selection');
  await app.sleep(1.5);
}

test('Online Store settings - delivery charges, custom charges and add-taxes options appear when accept orders is on',
  { tag: ['@TC_COTH_080', '@p2', '@online_store', '@store-setting'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_080', createsData: true });
  let before = '';
  let set: Record<string, string[]> = {};

  try {
    await test.step('1. Open Control Room', async () => {
      await app.useCompany('QA Grocery');
      before = await cr.screenSet(app, STORE_SETTING, 'Yes', 'Store Setting');   // its Configure shows only while Yes
      await app.note(`'Store Setting' was ${before}`);
      await cr.openControlRoom(app);
    });

    await test.step("2. Go to the 'Online store' group and click 'Store Setting'", async () => {
      await cr.search(app, 'Store Setting');
      await openWindow(app);
    });

    await test.step("3. Read the rows of the 'Store Setting' dialog", async () => {
      if (app.failed) return;
      const rows = await particulars(app);
      await app.note(`Store Setting rows: ${rows.join(' | ')}`);
      await app.screenshot('TC_COTH_080_rows');
      const missing = EXPECTED.filter(([, re]) => !rows.some((r) => re.test(r))).map(([n]) => n);
      expect(missing, 'Set Minimum order, Delivery Charge (value or %), Custom Charges, Add taxes on final cart and Rate Selection are shown').toEqual([]);
      for (const [n] of EXPECTED) {
        await expect(app.page.locator(`${rowOf(n.toLowerCase().split(' ').slice(0, 2).join(' '))}//*[self::input or self::select][1]`).first(), `${n} is editable`).toBeEditable();
      }
    });

    await test.step('4. If shown: set Accept online order = Yes, Delivery charge value 40, then switch to percentage 5', async () => {
      if (app.failed) return;
      const accept = app.page.locator(`${rowOf('accept online order')}//select`).first();
      if (await accept.count()) await app.select(`${rowOf('accept online order')}//select`, 'Yes', { insideModal: true, note: 'Accept online order = Yes' });
      const amount = `${rowOf('delivery charge')}//input[@type="text" or @type="number" or not(@type)]`;
      await app.fill(amount, '40', { insideModal: true, note: 'Delivery charge value 40' });
      // switch to percentage: a select / radio in the row offering '%'
      const pctSelect = app.page.locator(`${rowOf('delivery charge')}//select`).first();
      if (await pctSelect.count()) {
        const pct = await pctSelect.evaluate((s) => [...(s as HTMLSelectElement).options].map((o) => o.text.trim()).find((t) => /%|percent/i.test(t)) ?? '');
        expect(pct, "Delivery Charge offers a percentage ('%')").not.toBe('');
        await app.select(`${rowOf('delivery charge')}//select`, pct, { insideModal: true, note: `Delivery charge type = ${pct}` });
      } else {
        await app.click(`xpath=(${rowOf('delivery charge').slice(6)}//*[contains(normalize-space(.),"%") or contains(translate(normalize-space(.),"PERCENT","percent"),"percent")]//input[@type="radio"] | ${rowOf('delivery charge').slice(6)}//input[@type="radio"][last()])[1]`, { insideModal: true, note: 'Delivery charge: percentage' });
      }
      await app.fill(amount, '5', { insideModal: true, note: 'Delivery charge 5 %' });
      set = { 'delivery charge': await rowValues(app, 'delivery charge'), 'accept online order': await rowValues(app, 'accept online order') };
      await app.note(`set: ${JSON.stringify(set)}`);
    });

    await test.step('5. Close with Esc and reopen the dialog', async () => {
      await app.press('Escape', { note: "close the 'Store Setting' window" });
      await app.sleep(1.5);
      await app.assertNotVisible(WINDOW, { note: 'the window is closed' });
      await openWindow(app);
      if (app.failed) return;
      for (const k of Object.keys(set)) {
        expect(await rowValues(app, k), `saved values come back after reopening: ${k}`).toEqual(set[k]);
      }
      await app.press('Escape', { note: "close the 'Store Setting' window" });
    });
  } finally {
    await app.cleanup(async () => {
      // leave the Control Room without saving the window's values, then put 'Store Setting' back
      await app.press('Escape', { optional: true });
      await app.click(cr.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save" });
      await app.sleep(2);
      if (before && before !== 'Yes') await cr.screenSet(app, STORE_SETTING, before, 'Store Setting');
      await os.home(app);
    });
  }
});
