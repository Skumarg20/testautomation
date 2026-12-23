// TC_COTH_138: Settings icon opens Dashboard Setting with all options   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Live facts used: the Settings gear is a#aControlRoomSetting and opens 'Dashboard Setting' (TC_COMP_015 passed; lib/crUi.ts);
// 'Control Room' and 'Manage subscription and plan' rows have a 'Configure' button (crUi.CONFIGURE, TC_COMP_015).
// A row = the smallest block holding the row's caption and a control (button / select / input). The play (video) and
// ? help icons are recognised in the row's HTML by play / video / youtube and help / question / '?' (no recording).
// QUESTION: the icon markup was never recorded; if the row icons are images without such words, tell which.
// Company: QA GST Billing General (os.COMPANY). Test data: none. Not destructive (only reads, Esc closes).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

type Row = { caption: string; found: boolean; buttons: string[]; select: string; inputs: number; play: boolean; help: boolean };

/** Each Dashboard Setting row: its buttons, the shown option of its drop-down, text boxes, play / help icons. */
async function rows(app: App, captions: string[]): Promise<Row[]> {
  return app.page.evaluate((caps) => {
    const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();
    const all = ([...document.querySelectorAll('body *')] as HTMLElement[]).filter((e) => e.getClientRects().length);
    return caps.map((c) => {
      const label = all.find((e) => norm(e.innerText || '') === norm(c) && ![...e.children].some((k) => norm((k as HTMLElement).innerText || '') === norm(c)));
      let row: HTMLElement | null = label ?? null;
      while (row && !row.querySelector('button, select, input')) row = row.parentElement;
      if (!label || !row) return { caption: c, found: false, buttons: [], select: '', inputs: 0, play: false, help: false };
      const sel = row.querySelector('select') as HTMLSelectElement | null;
      const html = row.innerHTML.toLowerCase();
      return {
        caption: c, found: true,
        buttons: ([...row.querySelectorAll('button')] as HTMLElement[]).map((b) => (b.innerText || '').trim()).filter(Boolean),
        select: sel && sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text.trim() : '',
        inputs: row.querySelectorAll('input[type=text], input:not([type])').length,
        play: /play|video|youtube/.test(html),
        help: /help|question|>\s*\?\s*</.test(html),
      };
    });
  }, captions);
}

const CAPTIONS = ['User Access & Privilege', 'Control Room', 'Change Theme', 'Change Language', 'Manage subscription and plan', 'Enter Partner Code'];

test('Settings icon opens Dashboard Setting with all options',
  { tag: ['@TC_COTH_138', '@p2', '@utilities', '@header'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_138', createsData: false });
  let got: Row[] = [];

  await test.step('1. On the dashboard click the Settings (gear) icon in the header', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    await app.click('#aControlRoomSetting', { note: 'Settings (gear)' });
    await app.sleep(2);
  });

  await test.step('2. Read the window title', async () => {
    await app.waitText('Dashboard Setting', { note: "window 'Dashboard Setting' opens" });
    await app.screenshot('TC_COTH_138');
  });

  await test.step('3. Read each row top to bottom and its control', async () => {
    got = await rows(app, CAPTIONS);
    await app.note(`rows: ${JSON.stringify(got)}`);
    const by = (c: string) => got.find((r) => r.caption === c)!;
    for (const c of CAPTIONS) expect(by(c).found, `row '${c}' is shown with its control`).toBe(true);
    for (const c of ['User Access & Privilege', 'Control Room', 'Manage subscription and plan']) {
      expect(by(c).buttons, `row '${c}' has a 'Configure' button`).toContain('Configure');
    }
    expect(by('Change Theme').select, "Change Theme is a drop-down showing 'Default'").toBe('Default');
    expect(by('Change Language').select, "Change Language is a drop-down showing 'English'").toBe('English');
    expect(by('Enter Partner Code').inputs, 'Enter Partner Code has a text box').toBeGreaterThan(0);
    expect(by('Enter Partner Code').buttons, "Enter Partner Code has a 'Submit' button").toContain('Submit');
    // top-to-bottom order as listed
    const tops = await app.page.evaluate((caps) => caps.map((c) => {
      const e = ([...document.querySelectorAll('body *')] as HTMLElement[]).find((x) => x.getClientRects().length && (x.innerText || '').replace(/\s+/g, ' ').trim() === c);
      return e ? e.getBoundingClientRect().top : -1;
    }), CAPTIONS);
    expect(tops.every((t, i) => i === 0 || t >= tops[i - 1]), `rows in the order ${CAPTIONS.join(', ')}`).toBe(true);
    for (const r of got) {
      expect(r.play, `row '${r.caption}' has a play (video) icon`).toBe(true);
      expect(r.help, `row '${r.caption}' has a ? help icon`).toBe(true);
    }
  });

  await test.step('4. Close with Esc', async () => {
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(1.5);
    await app.assertNoText('Dashboard Setting', { note: 'the Dashboard Setting window is closed' });
  });

  await os.home(app);
});
