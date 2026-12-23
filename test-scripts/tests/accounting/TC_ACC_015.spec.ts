// TC_ACC_015: Daily Cashbook day closure: Cash Transfer to the admin at Stop Billing   (P1)
// Source: D:\Accounting 18_12.xlsx, manual-QA review 18-Dec-2026 (Need Correction, remark 'Related to daily cash module'):
// written 18-Dec-2026 in the Daily Cashbook flow (no spec existed), from backend/config/case_details.json TC_ACC_013-015
// and the code/KB: careportal:308994 (Start Billing 'Sure', Stop Billing > Next > Note Count(s) > Next > Sale Description >
// Cash Transfer), stopbilling.component.ts saveColletionAndDenominationData (checkbox #isChecked, amount #trfAmt, user
// #selecteduser, messages 'Denomination Required', 'Please Checked Cash Transfer', 'First, approve all the pending
// approvals.').
// Live facts (probe 18-Dec-2026, QA GST Billing General, the shared admin login): /cashbook/openclosecashbook shows
// 'Open/Close Cash Day' with a 'Start Billing' button; /cashbook/stopbilling shows the 4 steps (Review of cash sales and
// expenses / Fill in Cash denominations / Count and record your stock items / Final Submit) and a 'Next' button.
// The login is an admin (superadmin): it runs the operator's day itself; 'Transfer amount to' gets the first user offered.
// Company: QA Billing General (the sheet's dedicated company). Daily Cashbook = Yes is put back by the fixture.
// WARNING (case_details): a submitted day closure cannot be reopened: this case can run once a day per company.
// Test data: a cash sale bill of 500 for a NEW party (os.saleBill), so the day has cash to count (500 x 1).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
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

test("Daily Cashbook day closure with Cash Transfer → Daily Cashbook = Yes → Start Billing, 'Sure' → cash sale 500 → Stop Billing → Next → Next without note counts: 'Denomination Required' → 500 x 1 → Next → Next → Submit without 'Cash Transfer': 'Please Checked Cash Transfer' → tick Cash Transfer: amount pre-filled 500, editable → Transfer amount to: an admin user → Submit + 'Sure' → day closure sent for approval",
  { tag: ['@TC_ACC_015', '@p1', '@accounting', '@cashbook'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_015', createsData: true });
  const party = os.freshName('QA_Party_ACC_015');
  let msg = '';

  await test.step('Precondition: Daily Cashbook = Yes; the billing day is started (Start Billing, Sure)', async () => {
    await app.useCompany(COMPANY);
    await app.ensureSetting('Daily Cashbook = Yes');
    await os.home(app);
    // User Cash Map (precondition 4). Code KB: open-close-cashday.component.ts CheckOperatorMapWithLedger asks
    // GET Ledger/CheckOperatorMapWithLedger for the LOGGED-IN user; status "1" + recguid = its Operator Cash ledger.
    // The map is made in Master > Ledger, Account Group 'Operator Cash', 'User Mapping' = the user (careportal:308994);
    // the mapping list is GET User/List (sub-users only). Live 21-Dec-2026 (login 2, QA Billing General): map status 0,
    // User/List [] - the signed-in superadmin cannot be mapped to itself, so no map can be made for this login.
    const mapRes = app.page.waitForResponse((r) => /CheckOperatorMapWithLedger/i.test(r.url()), { timeout: 30000 }).catch(() => null);
    await app.goto('/cashbook/openclosecashbook', { note: 'Daily Cashbook > Open/Close Daily Cashday' });
    const mapBody = await (await mapRes)?.text().catch(() => '') ?? '';
    const mapped = /"status"\s*:\s*"1"/.test(mapBody) && !/"recguid"\s*:\s*""/.test(mapBody);
    await app.note(`User Cash Map of the signed-in user: ${mapped ? 'present' : 'MISSING'} (${mapBody.slice(0, 120) || 'no answer'})`);
    expect(mapped, 'precondition 4: the signed-in user has a User Cash Map (Operator Cash ledger with User Mapping = this user); it cannot be made for a superadmin with no sub-users - run with an operator login that has one').toBe(true);
    await app.sleep(4);
    await app.screenshot('TC_ACC_015_open_close');
    if (await app.page.locator(`${btn('Start Billing')}`).count()) {
      msg = await said(app, () => app.click(btn('Start Billing'), { note: 'Start Billing' }));
      await app.note(`Start Billing: ${msg}`);
      // live 21-Dec-2026 (login 2): the confirm button of the 'Sure' window reads 'Start Billig' (app typo): matched on 'Start Bil'
      if (/sure/i.test(msg)) msg = await said(app, () => sure(app, 'Start Bil'));
      await app.note(`after Sure: ${msg}`);
      expect(msg, 'Start Billing is not refused').not.toMatch(/can't start|cannot start|User Cash Map|Day close already done|pending approvals/i);
    }
  });

  await test.step('Precondition: a cash sale of 500 today', async () => {
    await os.saleBill(app, party, 500, { create: true, cash: 500 });
  });

  await test.step('Stop Billing: review of cash sales and expenses, Next', async () => {
    await os.home(app);
    await app.goto('/cashbook/stopbilling', { note: 'Open/Close Daily Cashday > Stop Billing' });
    await app.waitText('Stop Billing');
    await app.sleep(4);
    await app.screenshot('TC_ACC_015_stop_1');
    await app.click(btn('Next'), { note: 'Next' });
    await app.sleep(3);
    await app.screenshot('TC_ACC_015_stop_2');
  });

  await test.step("Note Count(s): Next with no note counts (expected 'Denomination Required'); then 500 x 1, Next", async () => {
    msg = await said(app, () => app.click(btn('Next'), { note: 'Next without note counts' }));
    await app.note(`Next without note counts: ${msg}`);
    expect.soft(msg, "without note counts: 'Denomination Required'").toMatch(/Denomination Required/i);
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnYes"]', { optional: true, insideModal: true, note: 'OK' });
    if (!(await os.seen(app, 'Note Count'))) await app.click(btn('Back'), { optional: true, note: 'Back to the denominations' });
    await app.fill(noteInput(500), '1', { note: 'Note Count 500 x 1' });
    await app.press('Tab', { optional: true });
    await app.sleep(1.5);
    await app.screenshot('TC_ACC_015_notes');
    msg = await said(app, () => app.click(btn('Next'), { note: 'Next' }));
    await app.note(`Next after the note count: ${msg}`);
    await app.sleep(2);
  });

  await test.step('Count stock items: Next', async () => {
    await app.screenshot('TC_ACC_015_stock');
    if (await os.seen(app, 'Count and record')) await app.click(btn('Next'), { optional: true, note: 'Next (stock count)' });
    await app.sleep(3);
    await app.screenshot('TC_ACC_015_sale_description');
  });

  await test.step('7. Submit without ticking "Cash Transfer" and note the message', async () => {
    const box = app.page.locator('#isChecked').first();
    if (await box.isChecked().catch(() => false)) await box.uncheck();
    msg = await said(app, () => app.click(btn('Submit'), { note: 'Submit without Cash Transfer' }));
    await app.note(`Submit without the tick: ${msg}`);
    expect(msg, "warning 'Please Checked Cash Transfer'").toMatch(/Please Checked Cash Transfer/i);
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnYes"]', { optional: true, insideModal: true, note: 'OK' });
    await app.sleep(1);
  });

  await test.step('1-3. Tick "Cash Transfer"; the amount is pre-filled from the denominations (500); change it by -100 and back', async () => {
    await app.click('#isChecked', { note: 'Cash Transfer' });
    await app.sleep(1.5);
    const pre = await app.page.locator('#trfAmt').first().inputValue();
    await app.note(`Cash Transfer amount pre-filled: ${pre}`);
    expect(os.num(pre), 'the Cash Transfer amount is auto-filled from the denomination total (500)').toBe(500);
    await app.fill('#trfAmt', '400', { note: 'Cash Transfer 400' });
    expect(os.num(await app.page.locator('#trfAmt').first().inputValue()), 'the amount can be edited').toBe(400);
    await app.fill('#trfAmt', '500', { note: 'Cash Transfer back to 500' });
  });

  await test.step('4. In "Transfer amount to" select the Admin / Supervisor user', async () => {
    const opts = await app.page.locator('#selecteduser option').allInnerTexts();
    await app.note(`Transfer amount to: ${opts.join(' | ')}`);
    const pick = opts.map((o) => o.trim()).find((o) => o && !/^select/i.test(o)) || '';
    expect(pick, 'a user is offered in "Transfer amount to"').not.toBe('');
    await app.select('#selecteduser', pick, { note: `Transfer amount to ${pick}` });
  });

  await test.step('5-6. Click "Submit"; type "Sure" and click OK', async () => {
    msg = await said(app, () => app.click(btn('Submit'), { note: 'Submit' }));
    await app.note(`Submit: ${msg}`);
    if (/sure/i.test(msg)) msg = await said(app, () => sure(app, 'OK'));
    await app.note(`after Sure: ${msg}`);
    await app.screenshot('TC_ACC_015_submitted');
    expect(msg, 'the day closure is sent to the selected admin for approval').toMatch(/approv|success/i);
    expect(msg, 'no error').not.toMatch(/Please Checked Cash Transfer|Denomination Required|First, approve/i);
  });

  await os.home(app);
});
