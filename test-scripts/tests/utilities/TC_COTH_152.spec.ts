// TC_COTH_152: Shortcut keys do nothing while the cursor is in a text field that needs the key   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Sale > Bill: Alt+N (screens.json); Party Name box [formcontrolname="ledgerName"] (TC_COTH_175 / TC_COTH_197). Typing
// in the party field may open 'Select Party' with the text in its search box: the typed text is read from whichever
// text box has the cursor. "The app asks before leaving": a window with Yes / No (e.g. 'Transaction data will be loss
// ... close?', lib/outstandingSteps.ts home) - answered No so the sale bill stays.
// Expected is an either/or in the sheet: (a) Alt+P ignored: still the Sale Bill, typed text still there; or (b) a
// question before leaving. Either passes; a Purchase Bill opened silently with the text lost fails.
// QUESTION: the sheet marks the behaviour UNVERIFIED (no source on shortcuts inside text fields).
// Company: QA GST Billing General (os.COMPANY). Test data: none needed (no party is selected). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const PARTY = '[formcontrolname="ledgerName"]';
const TYPED = 'QA_Par';

/** Value of the text box that has the cursor, and every visible text box holding the typed text. */
async function typedText(app: App): Promise<{ active: string; anywhere: boolean }> {
  return app.page.evaluate((t) => {
    const a = document.activeElement as HTMLInputElement | null;
    const boxes = ([...document.querySelectorAll('input, textarea')] as HTMLInputElement[]).filter((e) => e.getClientRects().length);
    return { active: a && 'value' in a ? String(a.value) : '', anywhere: boxes.some((b) => (b.value || '').includes(t)) };
  }, TYPED);
}

/** The active tab caption(s) of the app (Sale Bill / Purchase Bill ...). */
async function activeTabs(app: App): Promise<string> {
  return app.page.evaluate(() => ([...document.querySelectorAll('li.active > a, .nav-tabs .active')] as HTMLElement[])
    .filter((a) => a.getClientRects().length).map((a) => (a.innerText || '').trim()).join(' | '));
}

test('Shortcut keys do nothing while the cursor is in a text field that needs the key',
  { tag: ['@TC_COTH_152', '@p3', '@utilities', '@shortcut'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_152', createsData: false });
  const page = app.page;
  let asked = false;

  await test.step('1. Open Sale > Bill (Alt+N)', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    await app.press('Alt+n', { note: 'Sale > Bill (Alt+N)' });
    await app.waitText('Party Name');
    await app.sleep(3);
    await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close Select Party (it opens by itself)' });
    await app.sleep(1);
  });

  await test.step('2. Click in the Party Name field', async () => {
    await app.click(PARTY, { note: 'Party Name' });
    await app.sleep(1);
  });

  await test.step("3. Type 'QA_Par' (do not select a party)", async () => {
    for (const k of TYPED) await app.press(k);
    await app.sleep(1.5);
    const t = await typedText(app);
    await app.note(`typed: ${JSON.stringify(t)}`);
    expect(t.active, "the cursor's text box holds 'QA_Par'").toContain(TYPED);
  });

  await test.step('4. Press Alt+P', async () => {
    await app.press('Alt+p', { note: 'Alt+P while typing in the party field' });
    await app.sleep(3);
  });

  await test.step('5. Look at which screen is now active', async () => {
    const modal = ((await page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
    asked = /\b(yes)\b/i.test(modal) && /(loss|lost|close|leave|discard|save)/i.test(modal) && !/select party/i.test(modal);
    const tabs = await activeTabs(app);
    await app.note(`after Alt+P: tabs "${tabs}", window "${modal.slice(0, 120)}"`);
    await app.screenshot('TC_COTH_152_after_altp');
    if (asked) {
      // (b) the app asks before leaving the unsaved bill: stay on the bill
      await app.click(`xpath=(//ngb-modal-window//button[normalize-space()="No" or @id="btnNo"])[last()]`, { insideModal: true, note: 'No: stay on the sale bill' });
      await app.sleep(1.5);
    } else {
      // (a) Alt+P ignored while typing: still the Sale Bill, no Purchase Bill opened
      expect(tabs, 'Alt+P is ignored: the Sale Bill is still the active screen').not.toMatch(/purchase/i);
    }
  });

  await test.step('6. If a Purchase Bill opened, go back to the Sale bill tab and check the typed text', async () => {
    if (/purchase/i.test(await activeTabs(app))) {
      await app.click('xpath=(//li/a[contains(normalize-space(),"Sale Bill")])[1]', { note: 'Back to the Sale Bill tab' });
      await app.sleep(1.5);
    }
    const t = await typedText(app);
    await app.note(`typed text now: ${JSON.stringify(t)}`);
    expect(t.anywhere, "the typed party text 'QA_Par' / the unsaved sale bill is not lost silently").toBe(true);
    expect(await activeTabs(app), 'the sale bill is still open').toMatch(/sale/i);
  });

  await os.home(app);
});
