// TC_COTH_147: Ctrl+F1 opens Re-Order   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet). Setting 'Re-Order Level Management' (ddl4194) = Yes with app.ensureSetting (put back by
// the fixture). QUESTION: the sheet marks the setting name UNVERIFIED (crawl value); it is the label in
// backend/config/control_room.json.
// Shortcut: careportal:304692 'Marg Books Shortcut Keys'. Screen title read from the visible heading / active tab text.
// "Browser help does not open": no new tab or window opens and the app stays on its own host.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Ctrl+F1 opens Re-Order → dashboard, no field focused → Ctrl+F1 → Re-Order screen opens, browser help does not open → Esc back to the dashboard',
  { tag: ['@TC_COTH_147', '@p3', '@inventory', '@shortcut'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_147', createsData: false });
  let pages0 = 0;
  let host = '';

  await test.step('Precondition: QA Billing General; Control Room "Re-Order Level Management" = Yes', async () => {
    await app.useCompany(COMPANY);
    await app.ensureSetting('Re-Order Level Management = Yes');
  });

  await test.step('1. Open the dashboard (Alt+H)', async () => {
    await os.home(app);
  });

  await test.step('2. Click an empty area of the dashboard so no field has focus', async () => {
    await app.page.evaluate(() => { const e = document.activeElement as HTMLElement | null; if (e && /INPUT|TEXTAREA|SELECT/.test(e.tagName)) e.blur(); });
    await app.page.mouse.click(5, Math.round((app.page.viewportSize()?.height ?? 800) - 5));
    pages0 = app.page.context().pages().length;
    host = new URL(app.page.url()).host;
    expect(await app.page.evaluate(() => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')), 'no field has focus').toBe(false);
  });

  await test.step('3. Press Ctrl+F1', async () => {
    await app.press('Control+F1', { note: 'Ctrl+F1' });
    await app.sleep(3);
  });

  await test.step('4. Read the title of the screen that opens (expect Re-Order)', async () => {
    await app.waitText('Re-Order');
    await app.screenshot('TC_COTH_147');
    halt(app);
    expect(await app.page.getByText(/Re-?Order/i).first().isVisible(), 'Re-Order screen opens').toBe(true);
    expect(app.page.context().pages().length, 'Browser help does not open (no new tab / window)').toBe(pages0);
    expect(new URL(app.page.url()).host, 'Browser help does not open (still on the app)').toBe(host);
  });

  await test.step('5. Press Esc to close it and return to the dashboard', async () => {
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(1.5);
    await os.home(app);
  });
});
