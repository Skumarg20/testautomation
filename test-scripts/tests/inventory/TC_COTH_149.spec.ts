// TC_COTH_149: Alt+K opens Stock Issue and Alt+U opens Stock Receive   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet). Settings Stock Issue (ddl516) and Stock Recieve (ddl515) = Yes with app.ensureSetting
// (the screens exist only then; put back by the fixture).
// Shortcuts: careportal:304692; Alt+K -> Stock Issue as inventory/TC_CPUR_154 (passed), Alt+U -> Stock Receive as
// inventory/TC_CPUR_153 (passed: it opens the Stock Receive with its 'Select Party' window).
// "Same as Sale > Stock Issue / Purchase > Stock Receive": the screen title text and the window are those of the menu entry.
// Destructive: no (both entries are left unsaved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

/** Dashboard with no field focused (click on an empty corner). */
async function noFocus(app: App): Promise<void> {
  await app.page.evaluate(() => { const e = document.activeElement as HTMLElement | null; if (e && /INPUT|TEXTAREA|SELECT/.test(e.tagName)) e.blur(); });
  await app.page.mouse.click(5, Math.round((app.page.viewportSize()?.height ?? 800) - 5));
  expect(await app.page.evaluate(() => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')), 'no field has focus').toBe(false);
}

test('Alt+K opens Stock Issue and Alt+U opens Stock Receive → dashboard, Alt+K → Stock Issue → Esc → Alt+U → Stock Receive → Esc',
  { tag: ['@TC_COTH_149', '@p3', '@inventory', '@shortcut'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_149', createsData: false });

  await test.step('Precondition: QA Billing General; Stock Issue = Yes, Stock Recieve = Yes', async () => {
    await app.useCompany(COMPANY);
    await app.ensureSetting('Stock Issue = Yes');
    await app.ensureSetting('Stock Recieve = Yes');
  });

  await test.step('1. Open the dashboard (Alt+H)', async () => { await os.home(app); });
  await test.step('2. Click an empty area of the dashboard so no field has focus', async () => { await noFocus(app); });
  await test.step('3. Press Alt+K', async () => {
    await app.press('Alt+k', { note: 'Alt+K' });
    await app.sleep(3);
  });
  await test.step('4. Read the title of the screen that opens (expect Stock Issue)', async () => {
    await app.waitText('Stock Issue');
    await app.screenshot('TC_COTH_149_alt_k');
    halt(app);
    expect(await app.page.getByText('Stock Issue', { exact: false }).first().isVisible(), 'Alt+K opens Stock Issue').toBe(true);
  });
  await test.step('5. Press Esc to close it and return to the dashboard', async () => {
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(1.5);
    await os.home(app);
  });

  await test.step('6. Press Alt+U', async () => {
    await noFocus(app);
    await app.press('Alt+u', { note: 'Alt+U' });
    await app.sleep(3);
  });
  await test.step('7. Read the title of the screen that opens (expect Stock Receive)', async () => {
    await app.waitText('Stock Receive');
    await app.screenshot('TC_COTH_149_alt_u');
    halt(app);
    expect(await app.page.getByText('Stock Receive', { exact: false }).first().isVisible(), 'Alt+U opens Stock Receive').toBe(true);
  });
  await test.step('8. Press Esc to close it and return to the dashboard', async () => {
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(1.5);
    await os.home(app);
  });
});
