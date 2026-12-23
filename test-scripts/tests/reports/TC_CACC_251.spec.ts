// TC_CACC_251: Back from Sale Register returns to the Inventory Report tab of Combined Report   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW debtor QA_Party_CACC_251_<time> with one credit sale bill of 1,000 today
// (QA_Item_Exempt, os.saleBill), so the register of the current financial year has a saved bill.
// Data notes: company QA GST Billing General (os.COMPANY). Report > Combined Report opened with openScreen('report') and
// its tabs clicked by text (gst/TC_CACC_060, live); Back is the header link a[title="Back"] (notifications-export.md, live).
// QUESTION: how the active Combined Report tab is marked is not recorded: the active tab is read from '.nav-tabs .active'
// / 'li.active > a' (lib/screens.ts tabOk) and aria-selected.
// Destructive: creates a party and a sale bill in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

/** Captions of the visible active tabs. */
async function activeTabs(app: App): Promise<string[]> {
  return (await app.page.evaluate(() => [...document.querySelectorAll('li.active > a, .nav-tabs .active, [role=tab][aria-selected="true"], .nav-link.active')]
    .filter((a) => (a as HTMLElement).getClientRects().length).map((a) => ((a as HTMLElement).innerText || '').trim()).filter(Boolean))) as string[];
}

test('Back from Sale Register returns to the Inventory Report tab of Combined Report',
  { tag: ['@TC_CACC_251', '@p3', '@reports', '@navigation'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_251', createsData: true });
  const party = os.freshName('QA_Party_CACC_251');
  let toasts: () => Promise<string> = async () => '';

  await test.step('Precondition: at least one saved sale bill in the current financial year', async () => {
    await app.useCompany(os.COMPANY);
    await os.saleBill(app, party, 1000, { create: true });
  });

  await test.step('1. Open Report > Combined Report', async () => {
    await os.home(app);
    await app.openScreen('report');
    await app.sleep(2);
  });

  await test.step("2. Click the 'Inventory Report' tab (group) of Combined Report", async () => {
    await app.clickText('Inventory Report', { note: 'Inventory Report tab' });
    await app.sleep(2);
    expect((await activeTabs(app)).some((t) => /^Inventory Report/i.test(t)), "'Inventory Report' is the active tab").toBe(true);
  });

  await test.step('3. Open Sale Register from the list (Enter or click)', async () => {
    toasts = os.watchToasts(app);
    await app.clickText('Sale Register', { exact: true, note: 'Sale Register' });
    await app.sleep(3);
  });

  await test.step('4. Accept the default date range and let the register load', async () => {
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btn-Ok" or @id="btn-OK"]',
      { optional: true, insideModal: true, timeoutMs: 4000, note: 'Date range: OK with the default (when asked)' });
    await app.waitText('Sale Register');
    await app.sleep(4);
    await app.assertText(party, { note: 'the register loaded (the test bill is listed)' });
  });

  await test.step('5. Press the Back button of the report header (or Esc)', async () => {
    await app.click('xpath=(//a[@title="Back"] | //button[@title="Back"])[not(ancestor::ngb-modal-window)][1]', { note: 'Back' });
    await app.sleep(3);
  });

  await test.step('6. Look at which Combined Report tab is now active', async () => {
    await app.screenshot('TC_CACC_251_back');
    expect(app.page.url(), 'the browser goes back to Combined Report (URL /report/combine-report/581486297)').toContain('/report/combine-report/581486297');
    const tabs = await activeTabs(app);
    await app.note(`Active tabs after Back: ${JSON.stringify(tabs)}`);
    expect(tabs.some((t) => /^Inventory Report/i.test(t)), "the 'Inventory Report' tab is the active tab").toBe(true);
    expect(tabs.some((t) => /^Accounts Report/i.test(t)), "not the 'Accounts Report' tab").toBe(false);
    expect(await toasts(), 'no error message is shown').not.toMatch(/error|failed|not found|wrong/i);
    expect(await os.seen(app, 'Sale Register'), 'the report list of the Inventory group is visible (Sale Register is in it)').toBe(true);
  });

  await os.home(app);
});
