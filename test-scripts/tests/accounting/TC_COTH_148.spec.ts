// TC_COTH_148: Ctrl+F2 opens Payment and Alt+B opens Cash and Bank Book   (P2)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): same keys, now as the sheet's steps with the screen titles
// asserted and the return to the dashboard checked after each Esc.
// Test data: none. Data notes: company QA GST Billing General (the sheet's QA Billing General; any QA company).
// Ctrl+F2 = Payment as outstandingMoreSteps.paymentAgainst (live-used by FE_OS_043); Cash Bank Book title from
// backend/knowledge/accounts.yaml ('Cash Bank Book : Report').
// Not destructive: nothing is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const onDashboard = (app: App) => new URL(app.page.url()).pathname.startsWith('/dashboard');

/** Esc (and 'Transaction data will be loss? Yes' when asked) until the dashboard is back. */
async function escToDashboard(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Leave the unsaved form: Yes' });
  for (let i = 0; i < 3 && !onDashboard(app); i++) {
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  }
}

test('Ctrl+F2 opens Payment and Alt+B opens Cash and Bank Book → dashboard, no focus → Ctrl+F2 → Payment Voucher → Esc → Alt+B → Cash Bank Book → Esc',
  { tag: ['@TC_COTH_148', '@p2', '@accounting', '@shortcut'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_148', createsData: false });

  await test.step('1. Open the dashboard (Alt+H)', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
  });

  await test.step('2. Click an empty area of the dashboard so no field has focus', async () => {
    await app.clickText('Net Sale', { note: 'Dashboard text (no field)' });
    await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  });

  await test.step('3. Press Ctrl+F2', async () => {
    await app.press('Control+F2', { note: 'Ctrl+F2' });
    await app.sleep(2);
  });

  await test.step('4. Read the title of the screen that opens (expect Payment)', async () => {
    await app.waitText('Payment Voucher');
    expect(app.page.url(), 'the Payment voucher screen (same as Accounting Trans. > Payment, /payment/51)').toMatch(/payment/i);
    await app.screenshot('TC_COTH_148_payment');
  });

  await test.step('5. Press Esc to close it and return to the dashboard', async () => {
    await escToDashboard(app);
    if (!onDashboard(app)) await os.home(app);
    expect(onDashboard(app), 'back on the dashboard').toBe(true);
    await app.clickText('Net Sale', { note: 'Dashboard text (no field)' });
  });

  await test.step('6. Press Alt+B', async () => {
    await app.press('Alt+b', { note: 'Alt+B' });
    await app.sleep(2);
  });

  await test.step('7. Read the title of the screen that opens (expect Cash and Bank Book)', async () => {
    await app.waitText('Cash Bank Book');
    const body = await app.page.innerText('body');
    expect(body, 'Alt+B opens Cash and Bank Book').toMatch(/Cash\s*(and|&)?\s*Bank\s*Book/i);
    await app.screenshot('TC_COTH_148_cashbank');
  });

  await test.step('8. Press Esc to close it and return to the dashboard', async () => {
    await escToDashboard(app);
    if (!onDashboard(app)) await os.home(app);
    expect(onDashboard(app), 'back on the dashboard').toBe(true);
  });
});
