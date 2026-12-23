// TC_CACC_116: Narration mandatory = No saves a payment with no narration   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run), whose selectors it reuses
// (Payment list -> F2, #txt-ledgerLinkID-0, #txt-drAmount-0, row col-ids tmp_ledgername / tmp_amount, Del -> Yes).
// Company: QA GST Billing General (the YAML's company; the sheet says QA Billing General, the voucher screens are the same).
// Control Room 'Is Narration Mandatory in Accounting Transaction ?' (select#ddl4504) is checked / set to No on the Control Room
// screen (Dashboard > Settings > Control Room > Configure, manual-QA review 18-Dec-2026); the fixture puts it back.
// Test data the script makes itself: a NEW expense ledger per run (QA_Exp_CACC_116_<time>, group Indirect Expenses) in
// place of the shared QA_Exp_Txn, so the list row of this run is the only one of that ledger.
// QUESTION: the list's narration column id is not known; when the row has no narration cell, the empty narration is
// checked on the opened voucher (#remark).
// Destructive: creates a ledger and a payment of 100; the payment is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
// live 18-Dec-2026: the narration box has no id #remark; it is the box under the caption 'Narration'
const NARR_BOX = 'xpath=(//*[normalize-space(text())="Narration"]/following::*[self::textarea or self::input[not(@type="hidden") and not(@type="checkbox")]][1])[1]';
import * as crUi from '../../lib/crUi';

const NARR = 'select#ddl4504';
const NARR_LABEL = 'Is Narration Mandatory in Accounting Transaction ?';

/** Dashboard > Settings > Control Room > Configure (the reviewer's path, not Utilities & Tools): find the Narration
 *  setting, set it to `want` (Esc > Save > OK only if it changed), open it again and return the value shown. The
 *  value it had before is told to the App, so the fixture puts it back after the test. */
async function narrationSetting(app: App, want: 'Yes' | 'No'): Promise<{ before: string; now: string }> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'Narration Mandatory');
  await app.assertVisible(NARR, { note: `'${NARR_LABEL}' row` });
  const before = await crUi.shown(app.page, NARR);
  crUi.changedInUi(app, NARR_LABEL, before);
  if (before !== want) {
    await crUi.setAndSave(app, NARR, NARR_LABEL, want, 'narration_setting_saved');
    await crUi.openControlRoom(app);
    await crUi.search(app, 'Narration Mandatory');
  }
  const now = await crUi.shown(app.page, NARR);
  await app.screenshot('narration_setting');
  await app.press('Escape');
  await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
  return { before, now };
}

/** Ledger Master list (Alt+L) > F2: a new ledger in `groupLabel` (steps of the live-run DATA_ACC_contra_ledgers). */
async function newLedger(app: App, name: string, groupTyped: string, groupLabel: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', groupTyped, { note: `Account Group ${groupLabel}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${groupLabel}"]`, { note: groupLabel });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', groupLabel);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.press('O');
    await app.press('t');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.page.waitForTimeout(250); }
}

const rowX = (ledger: string) => `(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${ledger}"]])[1]`;

test('Narration mandatory = No saves a payment with no narration → Dashboard > Control Room: Is Narration Mandatory = No → Payment, Cash, new expense ledger 100, narration empty → F10: no narration warning, Payment Voucher Saved Successfully → listed 100.00 with empty narration',
  { tag: ['@TC_CACC_116', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_116', createsData: true });
  const ledger = os.freshName('QA_Exp_CACC_116');

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    await newLedger(app, ledger, 'Indirect Exp', 'Indirect Expenses');
  });

  await test.step("2. Open Dashboard > Control Room, find 'Is Narration Mandatory in Accounting Transaction ?' and confirm it is No (F10 to save if you changed it)", async () => {
    // Review 18-Dec-2026: 'Go to Dashboard setting not in utility and tools'
    const r = await narrationSetting(app, 'No');
    await app.note(`Narration Mandatory: ${r.before} -> ${r.now}`);
    expect(r.now, "Control Room shows 'Is Narration Mandatory in Accounting Transaction ?' = No").toBe('No');
  });

  await test.step('3. Open Accounting Trans. > Payment and press F2 (Create)', async () => {
    await os.home(app);
    await app.openScreen('payment', { note: 'Accounting Trans. > Payment' });
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(3);
    await app.waitText('Payment Voucher');
  });

  await test.step('4. Payment Mode: pick Cash and press Enter', async () => {
    await app.press('Enter', { note: 'Payment Mode: Cash Account (the default), Enter' });
    await app.sleep(1.5);
  });

  await test.step(`5. Account: pick ${ledger}, Amount = 100, press Enter`, async () => {
    await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
    await app.waitText('Ledger Master');
    await app.sleep(1);
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', ledger, { insideModal: true, note: `Search ${ledger}` });
    await app.sleep(2.5);
    await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${ledger}"]`, { insideModal: true, note: `Account ${ledger}` });
    await app.press('Enter');
    await app.sleep(2.5);
    await digits(app, '#txt-drAmount-0', 100);
    await app.press('Enter', { target: '#txt-drAmount-0', note: 'Amount 100' });
    await app.sleep(1.5);
    await app.press('Enter', { target: '#txt-crAmount-0', optional: true, note: 'Short amount 0' });
    await app.sleep(1.5);
  });

  await test.step('6. Leave the Narration box completely empty (do not type a space)', async () => {
    const narr = await app.page.locator(NARR_BOX).first().inputValue().catch(() => '');
    expect(narr, 'the Narration box is empty').toBe('');
  });

  await test.step('7. Press F10 / End to save', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 / End: save' });
    for (let t = 0; t < 16 && !(await toasts()); t++) await app.sleep(0.5);
    await app.sleep(1);
    const said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ');
    await app.note(`Save with no narration: ${said}`);
    expect(said, 'no narration warning appears').not.toMatch(/narration/i);
    expect(said, 'the voucher saves with a success message').toMatch(/Payment Voucher Saved Successfully/i);
    await os.home(app);
  });

  await test.step('8. Find the new voucher in the Payment Voucher List', async () => {
    await app.openScreen('payment', { note: 'Accounting Trans. > Payment' });
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
    const row = app.page.locator(`xpath=${rowX(ledger)}`);
    expect(await row.count(), 'the new voucher is listed').toBe(1);
    const amount = await row.locator('xpath=.//div[@col-id="tmp_amount"]').first().innerText().catch(() => '');
    expect(os.num(amount), 'listed with amount 100.00').toBe(100);
    const narrCell = row.locator('xpath=.//div[@col-id][contains(translate(@col-id,"NARTIOEMK","nartioemk"),"narr") or contains(translate(@col-id,"REMK","remk"),"remark")]');
    if (await narrCell.count()) {
      expect((await narrCell.first().innerText()).trim(), 'listed with an empty narration').toBe('');
    } else {
      await app.click(`xpath=${rowX(ledger)}//div[@col-id="tmp_ledgername"]`, { note: `Payment of ${ledger}` });
      await app.press('Enter', { note: 'Open the voucher' });
      await app.sleep(4);
      expect((await app.page.locator(NARR_BOX).first().inputValue().catch(() => '')).trim(), 'the saved voucher has an empty narration').toBe('');
      await app.press('Escape', { note: 'Back to the list' });
      await app.sleep(2);
    }
  });

  await test.step('(clean-up) Delete the test payment', async () => {
    await os.home(app);
    await app.openScreen('payment');
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
    await app.click(`xpath=${rowX(ledger)}//div[@col-id="tmp_ledgername"]`, { note: `Payment of ${ledger}` });
    await app.press('Enter', { note: 'Open the voucher' });
    await app.sleep(4);
    await app.press('Delete', { note: 'Del Delete' });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Confirmation: Yes' });
    await app.waitText('deleted successfully');
  });

  await os.home(app);
});
