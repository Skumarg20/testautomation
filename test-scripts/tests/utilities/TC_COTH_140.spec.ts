// TC_COTH_140: Change Theme to Purple applies at once and stays after reload   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Steps: careportal 296859 (Settings > Change Theme > Purple > Esc). Settings gear a#aControlRoomSetting -> 'Dashboard
// Setting' (TC_COMP_015, passed). The Change Theme drop-down is the first select after its caption.
// Colours: the background colour of the header (top centre of the page) and of the left menu (left edge, middle) are
// read from the page. "Purple palette" = a colour whose hue is 250-330 degrees with some saturation.
// QUESTION: the purple theme's exact colour codes are not documented; the hue band is the script's reading of "purple".
// Company: QA GST Billing General (os.COMPANY). Precondition: theme = Default (checked).
// Destructive: changes the user's theme; it is put back to Default in a finally block (the sheet's teardown).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const THEME = 'xpath=(//*[normalize-space(text())="Change Theme"]/following::select)[1]';
type Colours = { header: string; menu: string };

/** Background colour of the header and of the left menu (first non-transparent background up the tree). */
async function colours(app: App): Promise<Colours> {
  const c = await app.page.evaluate(() => {
    const bg = (x: number, y: number) => {
      let e = document.elementFromPoint(x, y) as HTMLElement | null;
      while (e) {
        const b = getComputedStyle(e).backgroundColor;
        if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b;
        e = e.parentElement;
      }
      return '';
    };
    return { header: bg(window.innerWidth / 2, 15), menu: bg(15, window.innerHeight / 2) };
  });
  await app.note(`colours: ${JSON.stringify(c)}`);
  return c;
}

/** Is the CSS colour purple (hue 250-330, saturation > 15 %)? */
function purple(css: string): boolean {
  const m = css.match(/\d+(\.\d+)?/g);
  if (!m || m.length < 3) return false;
  const [r, g, b] = m.slice(0, 3).map((x) => Number(x) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (!d) return false;
  const l = (max + min) / 2;
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return h >= 250 && h <= 330 && s > 0.15;
}

async function setTheme(app: App, theme: string): Promise<void> {
  await os.home(app);
  await app.click('#aControlRoomSetting', { note: 'Settings icon (Dashboard Setting)' });
  await app.waitText('Dashboard Setting');
  await app.select(THEME, theme, { note: `Change Theme = ${theme}` });
  await app.sleep(1.5);
  await app.press('Escape', { note: 'Esc to save and close' });
  await app.sleep(2);
}

test('Change Theme to Purple applies at once and stays after reload',
  { tag: ['@TC_COTH_140', '@p3', '@utilities', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_140', createsData: true });
  let before: Colours = { header: '', menu: '' };
  let purpleNow: Colours = { header: '', menu: '' };
  let changed = false;

  try {
    await test.step('1. Click Settings icon (Dashboard Setting)', async () => {
      await app.useCompany(os.COMPANY);
      await os.home(app);
      before = await colours(app);
      await app.click('#aControlRoomSetting', { note: 'Settings icon' });
      await app.waitText('Dashboard Setting');
      await app.assertValue(THEME, 'Default', { note: 'precondition: current theme = Default' });
    });

    await test.step("2. In 'Change Theme' select 'Purple'", async () => {
      changed = true;
      await app.select(THEME, 'Purple', { note: 'Change Theme = Purple' });
      await app.sleep(1.5);
    });

    await test.step('3. Press Esc to save and close', async () => {
      await app.press('Escape');
      await app.sleep(2);
      await app.assertNoText('Dashboard Setting');
    });

    await test.step('4. Look at the header and left menu colours', async () => {
      if (app.failed) return;
      purpleNow = await colours(app);
      await app.screenshot('TC_COTH_140_purple');
      expect(purpleNow.header !== before.header || purpleNow.menu !== before.menu, 'the colours change at once').toBe(true);
      expect(purple(purpleNow.header) || purple(purpleNow.menu), `header / menu colours are purple (${purpleNow.header} / ${purpleNow.menu})`).toBe(true);
    });

    await test.step('5. Reload the page (F5)', async () => {
      await app.reload({ note: 'F5' });
      await app.waitText('Books From');
      await app.sleep(2);
    });

    await test.step('6. Look at the colours again', async () => {
      if (app.failed) return;
      const after = await colours(app);
      await app.screenshot('TC_COTH_140_reload');
      expect(after, 'after reload the purple theme is still applied (same colours)').toEqual(purpleNow);
    });

    await test.step('7. Teardown: Settings > Change Theme > Default > Esc', async () => {
      if (app.failed) return;
      await setTheme(app, 'Default');
      changed = false;
      const back = await colours(app);
      expect(back, 'Default restores the original colours').toEqual(before);
    });
  } finally {
    if (changed) await app.cleanup(async () => { await setTheme(app, 'Default'); });
  }
  await os.home(app);
});
