// TC_COTH_141: Change Language to Hindi shows menus in Hindi; back to English restores   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Settings gear a#aControlRoomSetting -> 'Dashboard Setting' (TC_COMP_015, passed); the Change Language drop-down is the
// first select after its caption (careportal 306555: English, Hindi, Telugu, Punjabi ...).
// Left menu texts: the visible text of the left 260 px of the page. Hindi = Devanagari letters (U+0900-U+097F) in place of
// the English captions Master, Sale, Purchase.
// Company: QA GST Billing General (os.COMPANY). Precondition: language = English (checked).
// Destructive: changes the user's language; it is put back to English in a finally block (the sheet's teardown).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// the drop-down that offers English and Hindi (its caption may itself be in Hindi after the switch)
const LANG = 'xpath=(//select[option[normalize-space()="English"]][option[contains(normalize-space(),"Hindi") or contains(normalize-space(),"हिन्दी") or contains(normalize-space(),"हिंदी")]])[1]';
const DEVANAGARI = /[ऀ-ॿ]/;

/** Visible text of the left menu (elements in the left 260 px below the header). */
async function menuText(app: App): Promise<string> {
  const t = await app.page.evaluate(() => ([...document.querySelectorAll('a, span, li, div')] as HTMLElement[])
    .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right <= 260 && r.top > 60 && e.childElementCount === 0; })
    .map((e) => (e.innerText || '').trim()).filter(Boolean).join(' | '));
  await app.note(`left menu: ${t.slice(0, 300)}`);
  return t;
}

async function openSettings(app: App): Promise<void> {
  // not os.home: it waits for the English 'Net Sale' that the Hindi dashboard does not show
  await app.press('Escape', { optional: true });
  await app.press('Alt+H', { note: 'Dashboard (Alt+H)' });
  await app.sleep(3);
  await app.click('#aControlRoomSetting', { note: 'Settings icon (Dashboard Setting)' });
  await app.sleep(2);
  await app.assertVisible(LANG, { note: 'Change Language drop-down' });
}

async function setLanguage(app: App, lang: string): Promise<void> {
  await app.select(LANG, lang, { note: `Change Language = ${lang}` });
  await app.sleep(1.5);
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(4);
}

test('Change Language to Hindi shows menus in Hindi; back to English restores',
  { tag: ['@TC_COTH_141', '@p2', '@utilities', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_141', createsData: true });
  let changed = false;

  try {
    await test.step('1. Click Settings icon (Dashboard Setting)', async () => {
      await app.useCompany(os.COMPANY);
      await os.home(app);
      await openSettings(app);
      await app.assertValue(LANG, 'English', { note: 'precondition: current language = English' });
    });

    await test.step("2. Open the 'Change Language' drop-down and read the options", async () => {
      await app.assertOptions(LANG, 'English|Hindi|Telugu|Punjabi', { note: 'English, Hindi, Telugu, Punjabi offered' });
    });

    await test.step("3. Select 'Hindi'", async () => {
      changed = true;
      await app.select(LANG, 'Hindi', { note: 'Change Language = Hindi' });
      await app.sleep(1.5);
    });

    await test.step('4. Press Esc', async () => {
      await app.press('Escape');
      await app.sleep(4);
    });

    await test.step('5. Look at the left menu texts (Master, Sale, Purchase ...)', async () => {
      if (app.failed) return;
      const t = await menuText(app);
      await app.screenshot('TC_COTH_141_hindi');
      expect(DEVANAGARI.test(t), 'the left menu texts are in Hindi (Devanagari)').toBe(true);
      for (const w of ['Master', 'Sale', 'Purchase']) expect(t.split(' | ').includes(w), `menu caption '${w}' is no longer in English`).toBe(false);
    });

    await test.step('6. Open Settings again, Change Language = English, Esc', async () => {
      await openSettings(app);
      await setLanguage(app, 'English');
      changed = false;
    });

    await test.step('7. Look at the menu texts again', async () => {
      if (app.failed) return;
      const t = await menuText(app);
      await app.screenshot('TC_COTH_141_english');
      for (const w of ['Master', 'Sale', 'Purchase']) expect(t.split(' | ').includes(w), `menu caption '${w}' is back in English`).toBe(true);
      expect(DEVANAGARI.test(t), 'no Hindi text left in the menu').toBe(false);
    });
  } finally {
    if (changed) await app.cleanup(async () => { await openSettings(app); await setLanguage(app, 'English'); });
  }
  await os.home(app);
});
