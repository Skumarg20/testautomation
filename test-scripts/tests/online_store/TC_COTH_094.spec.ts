// TC_COTH_094: Order Status filter lists the Marg Mart statuses once each   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA GST Billing General (os.COMPANY, the sheet's QA Billing General; the Online Store is trade-independent).
// QUESTION: the store must already exist in this company; the script never creates a store - it fails at step 2 when there is none.
// Filter: the select in the form group labelled 'Order Status' (order-dashboard.component.html:704-731).
// QUESTION: the sheet's step 3 puts the dashboard in own Online Store mode, where the code offers only All / Pending /
// Converted / Order Rejected (ai-projects e2e/specs/online-store.md); the full Marg Mart list may only show in Marg Mart
// mode (case ref, UNVERIFIED). The sheet's expected list is asserted as written.
// Read-only: nothing is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// Online Store screens (NOT run live yet): selectors from backend/knowledge/e2e_specs/online-store.md (Angular source),
// backend/knowledge/extra/masters_b.yaml and utilities/TC_COTH_165: /other/onlinestore -> 'Online Store Dashboard'
// (buttons 'Switch to MargMart' / 'Switch to Online Store', 'Copy Store Link', tile 'Manage Item').
const SWITCH_TO_STORE = 'xpath=(//button[normalize-space()="Switch to Online Store"])[1]';
const SWITCH_TO_MART = 'xpath=(//button[normalize-space()="Switch to MargMart"])[1]';
const YES = 'xpath=(//ngb-modal-window//button[normalize-space()="Yes" or @id="btnYes"])[last()]';
const NO = 'xpath=(//ngb-modal-window//button[normalize-space()="No" or @id="btnNo"])[last()]';

/** Left menu 'Online Store' (route /other/onlinestore): the 'Online Store Dashboard' (the store must already exist). */
async function openStore(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/other/onlinestore', { note: "Left menu 'Online Store'" });
  await app.waitText('Online Store Dashboard', { note: "heading 'Online Store Dashboard' (not the 'CREATING ONLINE STORE' banner)" });
  await app.sleep(3);
}

/** 'Switch to Online Store' when it is shown; then the dashboard is in own Online Store mode ('Switch to MargMart'). */
async function ownStoreMode(app: App): Promise<void> {
  await app.click(SWITCH_TO_STORE, { optional: true, note: "'Switch to Online Store' (only when shown)" });
  await app.sleep(3);
  await app.assertVisible(SWITCH_TO_MART, { note: "own Online Store mode: 'Switch to MargMart' is shown" });
}

/** Text of the open windows and the toasts read so far. */
async function shownText(app: App, toasts: () => Promise<string>): Promise<string> {
  const wins = await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => (e as HTMLElement).innerText || '').join(' | ')).catch(() => '');
  return `${await toasts()} | ${wins}`.replace(/\s+/g, ' ').trim();
}

/** Wait (at most `ms`) until a toast matching `re` was read; returns all toast text read. */
async function waitToast(app: App, toasts: () => Promise<string>, re: RegExp, ms = 10000): Promise<string> {
  for (let t = 0; t < ms; t += 500) {
    const s = await toasts();
    if (re.test(s)) return s;
    await app.page.waitForTimeout(500);
  }
  return toasts();
}

const ORDER_STATUS = 'xpath=(//*[normalize-space(text())="Order Status"]/ancestor::*[contains(@class,"form-group")][1]//select)[1]';
const STATUSES = ['Pending', 'Converted', 'Payment Failed', 'Self Delivery', 'Order Accepted', 'Order Rejected', 'Delivered',
  'Picked Up', 'Dispatched', 'Lost', 'Pickup Resh.', 'Misc Problem', 'Change Order', 'Order cancelled'];

test('Order Status filter lists the Marg Mart statuses once each',
  { tag: ['@TC_COTH_094', '@p3', '@online_store', '@order-dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_094', createsData: false });
  let options: string[] = [];

  await test.step('1. Log in and select the company', async () => {
    await app.useCompany(os.COMPANY);
  });

  await test.step("2. Open the left menu 'Online Store' (or Sale > Online Order); wait for the heading 'Online Store Dashboard'", async () => {
    await openStore(app);
  });

  await test.step("3. If the button 'Switch to Online Store' is shown, click it (the dashboard must be in own Online Store mode, button 'Switch to MargMart' visible)", async () => {
    await ownStoreMode(app);
  });

  await test.step("4. Click the 'Order Status' drop-down", async () => {
    await app.click(ORDER_STATUS, { note: "'Order Status' drop-down" });
    await app.sleep(1);
  });

  await test.step('5. Read every option and count how often each text appears', async () => {
    if (app.failed) return;
    options = await app.page.locator(ORDER_STATUS).first().evaluate((s) => [...(s as HTMLSelectElement).options].map((o) => o.text.trim()));
    await app.note(`Order Status options: ${options.join(' | ')}`);
    await app.press('Escape', { note: 'close the drop-down' });
    const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
    const have = options.map(norm);
    const missing = STATUSES.filter((s) => !have.includes(norm(s)));
    expect(missing, `options include ${STATUSES.join(', ')}`).toEqual([]);
    const twice = [...new Set(have.filter((t, i) => have.indexOf(t) !== i))];
    // code has 'Pending' for both status 1 and 8: a duplicate is a cosmetic defect
    expect(twice, 'each text appears once').toEqual([]);
  });

  await os.home(app);
});
