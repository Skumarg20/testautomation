// TC_CMAS_244: Alt+L on the dashboard opens Create Ledger   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// QUESTION: the sheet (careportal:296760) expects a 'Create Ledger' window, but live runs saw Alt+L open the 'Ledger Master'
// list (accounting/TC_ACC_002 and lib/purchaseSteps.openLedgerList, 11/15-Dec-2026; 'Create Party' only after F2). The
// sheet's expected 'Create Ledger' is asserted.
// "Nothing saved": no "Record Saved Successfully" and no POST that saves a ledger while the window is open and closed.
// Company: QA Billing General (the sheet's). Test data: none. Not destructive (Esc without saving).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Request } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';

test('Alt+L on the dashboard opens Create Ledger',
  { tag: ['@TC_CMAS_244', '@p3', '@dashboard', '@keyboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_244', createsData: false });
  const page = app.page;
  const saves: string[] = [];
  const watch = (r: Request) => { if (r.method() === 'POST' && /ledger/i.test(r.url()) && /save|insert|create|add/i.test(r.url())) saves.push(r.url()); };

  try {
    await test.step('1. Open the dashboard', async () => {
      await app.useCompany(COMPANY);
      await os.home(app);
      await expect(page, 'the dashboard is open').toHaveURL(/\/dashboard/);
    });

    await test.step('2. Press Alt+L', async () => {
      page.on('request', watch);
      await app.press('Alt+l', { note: 'Alt+L' });
      await app.sleep(3);
    });

    await test.step('3. Read the window title', async () => {
      await app.screenshot('TC_CMAS_244_alt_l');
      // Expected 1: 'Create Ledger' window opens
      await expect(page.getByText('Create Ledger', { exact: true }).first(), "the 'Create Ledger' window is open").toBeVisible({ timeout: 10000 });
    });

    await test.step('4. Press Esc to close without saving', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Are you sure you want to close?', note: 'Close without saving: Yes (when asked)' });
      await app.sleep(1.5);
      // Expected 2: Esc closes it; nothing saved
      await expect(page.getByText('Create Ledger', { exact: true }).filter({ visible: true }), "the 'Create Ledger' window is closed").toHaveCount(0);
      await expect(page.getByText('Record Saved Successfully').filter({ visible: true }), 'no save message').toHaveCount(0);
      expect(saves, 'no ledger save was sent').toEqual([]);
    });
  } finally {
    page.off('request', watch);
  }
  await os.home(app);
});
