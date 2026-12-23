// TC_CACC_194: Daily Cashbook physical count (denominations) is stored and shown in the day closure report   (P2)
// Source: D:\Accounting 18_12.xlsx (manual-QA review 18-Dec-2026: Status 'Not clear', remark 'Related to daily cash
// module'): the case's own steps are kept. Written 18-Dec-2026 (no spec existed) with the Daily Cashbook screens of
// TC_ACC_015 (Open/Close Cash Day, Stop Billing 4 steps) and the Close Billing/Day report /report/closingDayReport
// (backend/knowledge/extra/accounts_more.yaml; read-only users' net cash table).
// Company: QA Grocery (a different company from TC_ACC_015: a submitted day cannot be closed twice on one day).
// Daily Cashbook = Yes is put back by the fixture. The admin login runs the operator's day itself.
// Test data: a cash sale bill of 500 for a NEW party (os.saleBill).
// Destructive: closes today's billing day of the login in QA Grocery (sent for approval).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Grocery';
const btn = (t: string) => `xpath=(//button[normalize-space(.)="${t}" or contains(normalize-space(.),"${t}")][not(ancestor::*[contains(@class,"d-none")])])[last()]`;

/** Every toast and open window text seen while `fn` runs. */
async function said(app: App, fn: () => Promise<void>): Promise<string> {
  const toasts = os.watchToasts(app);
  await fn();
  for (let t = 0; t < 10 && !(await toasts()) && !(await om.windowsText(app)); t++) await app.sleep(0.5);
  await app.sleep(1);
  return `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
}

/** Answer a 'type Sure' confirmation: type Sure in its box and press its confirm button. */
async function sure(app: App, confirm: string): Promise<void> {
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[not(@type="checkbox") and not(@type="hidden")]', 'Sure', { insideModal: true, note: 'Type Sure' });
  await app.sleep(1);
  await app.click(`xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(.),"${confirm}") or normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Yes"]`, { insideModal: true, note: confirm });
  await app.sleep(3);
}

/** The input in the row of the denomination `value` (Note Count(s) column). */
const noteInput = (value: number) =>
  `xpath=(//*[self::tr or @role="row"][.//*[normalize-space(text())="${value}" or normalize-space(text())="${value}.00"]]//input[not(@type="checkbox")])[1]`;


test("Daily Cashbook physical count in the day closure report → Daily Cashbook = Yes → Start Billing + cash sale 500 → Stop Billing: Next; Note Count 500 x 1; Next → stock count: Next → Submit, 'Sure' → day closure report for today shows the counted cash 500 (no blank physical count)",
  { tag: ['@TC_CACC_194', '@p2', '@accounting', '@cashbook'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_194', createsData: true });
  const party = os.freshName('QA_Party_C194');
  let msg = '';

  await test.step('1. Operator: Start Billing and make a cash sale', async () => {
    await app.useCompany(COMPANY);
    await app.ensureSetting('Daily Cashbook = Yes');
    await os.home(app);
    await app.goto('/cashbook/openclosecashbook', { note: 'Open/Close Daily Cashday' });
    await app.sleep(4);
    if (await app.page.locator(btn('Start Billing')).count()) {
      msg = await said(app, () => app.click(btn('Start Billing'), { note: 'Start Billing' }));
      if (/sure/i.test(msg)) msg = await said(app, () => sure(app, 'Start Billing'));
      await app.note(`Start Billing: ${msg}`);
      expect(msg, 'Start Billing is not refused').not.toMatch(/can't start|cannot start|User Cash Map|Day close already done|pending approvals/i);
    }
    await os.saleBill(app, party, 500, { create: true, cash: 500 });
  });

  await test.step('2. Stop Billing: Next; enter Note Count(s) 500 x 1; Next', async () => {
    await os.home(app);
    await app.goto('/cashbook/stopbilling', { note: 'Stop Billing' });
    await app.waitText('Stop Billing');
    await app.sleep(4);
    await app.click(btn('Next'), { note: 'Next' });
    await app.sleep(3);
    await app.fill(noteInput(500), '1', { note: 'Note Count 500 x 1' });
    await app.press('Tab', { optional: true });
    await app.sleep(1.5);
    await app.screenshot('TC_CACC_194_notes');
    msg = await said(app, () => app.click(btn('Next'), { note: 'Next' }));
    await app.note(`Next after the note count: ${msg}`);
  });

  await test.step('3. Count stock items: enter the physical count if asked; Next', async () => {
    await app.screenshot('TC_CACC_194_stock');
    if (await os.seen(app, 'Count and record')) await app.click(btn('Next'), { optional: true, note: 'Next (stock count)' });
    await app.sleep(3);
  });

  await test.step('4. Click Submit and type Sure', async () => {
    if (!(await app.page.locator('#isChecked').first().isChecked().catch(() => true))) await app.click('#isChecked', { note: 'Cash Transfer (needed to save)' });
    const opts = await app.page.locator('#selecteduser option').allInnerTexts().catch(() => [] as string[]);
    const pick = opts.map((o) => o.trim()).find((o) => o && !/^select/i.test(o));
    if (pick) await app.select('#selecteduser', pick, { note: `Transfer amount to ${pick}` });
    msg = await said(app, () => app.click(btn('Submit'), { note: 'Submit' }));
    if (/sure/i.test(msg)) msg = await said(app, () => sure(app, 'OK'));
    await app.note(`Submit: ${msg}`);
    await app.screenshot('TC_CACC_194_submitted');
    expect(msg, 'the day closure is submitted').toMatch(/approv|success/i);
  });

  await test.step('5. Open the day closure report for today', async () => {
    await os.home(app);
    await app.goto('/report/closingDayReport', { note: 'Close Billing/Day report' });
    await app.sleep(5);
    await app.screenshot('TC_CACC_194_report');
    const rows = (await app.page.locator('xpath=//*[self::tr or @role="row"]').allInnerTexts()).map((r) => r.replace(/\s+/g, ' ').trim()).filter(Boolean);
    await app.note(`report rows: ${JSON.stringify(rows).slice(0, 1500)}`);
    expect(rows.join(' || '), 'the physical count (500) is stored and shown in the day closure report').toMatch(/500(\.00)?/);
  });

  await os.home(app);
});
