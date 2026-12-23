// TC_CACC_115: Narration mandatory = Yes blocks saving a voucher with blank narration   (P1)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run), whose selectors it reuses
// (Payment list -> F2, #txt-ledgerLinkID-0, #txt-drAmount-0, narration box #remark, row col-ids tmp_ledgername / tmp_amount).
// Company: QA GST Chemist (the YAML's company; the sheet says QA Chemist).
// Control Room 'Is Narration Mandatory in Accounting Transaction ?' (select#ddl4504) is set to Yes on the Control Room screen
// (Dashboard > Settings > Control Room > Configure, manual-QA review 18-Dec-2026); the fixture puts it back.
// Test data the script makes itself: a NEW expense ledger per run (QA_Exp_CACC_115_<time>, group Indirect Expenses) in
// place of the shared QA_Supplier_Reg (a Bill-By-Bill creditor would add a Bill Adjustment window the case is not about).
// QUESTION: the exact warning text is not documented (sheet: UNVERIFIED); the check is a message about the narration.
// Destructive: creates a ledger and a payment of 10; the payment is deleted at the end.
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

const MODAL = 'ngb-modal-window';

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

/** F10 on the open voucher; returns the toasts and window texts it caused. */
async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  // live 18-Dec-2026: the second F10 key (focus in the narration box, warning toast still up) did nothing: the
  // footer 'F10 / End Save' button is clicked, the key only if the button is not found
  await app.page.locator('ngb-modal-window:visible, .notifier__notification').first().waitFor({ state: 'hidden', timeout: 8000 }).catch(() => undefined);
  if (await app.page.locator('xpath=//button[starts-with(@id,"save-")]').first().isVisible().catch(() => false)) {
    await app.click('xpath=(//button[starts-with(@id,"save-")])[1]', { note: 'F10 / End Save (button)' });
  } else await app.press('F10', { note: 'End / F10: save' });
  for (let t = 0; t < 30 && !(await toasts()); t++) await app.sleep(0.5);
  await app.sleep(1);
  return `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
}

const rowX = (ledger: string) => `(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${ledger}"]])[1]`;

test('Narration mandatory = Yes blocks saving a voucher with blank narration → Dashboard > Control Room: Is Narration Mandatory = Yes → Payment, Cash Account, new expense ledger 10 → narration only spaces → End: narration warning, not saved → real narration → saved and listed',
  { tag: ['@TC_CACC_115', '@p1', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_115', createsData: true });
  const ledger = os.freshName('QA_Exp_CACC_115');
  await app.useCompany('QA GST Chemist');
  await newLedger(app, ledger, 'Indirect Exp', 'Indirect Expenses');

  await test.step("0. (review 18-Dec) Open Dashboard > Control Room, find 'Is Narration Mandatory in Accounting Transaction ?' and set it (F10 / Save if you changed it)", async () => {
    // Reviewer: the setting is in Dashboard > Control Room, not in Utilities & Tools. This case checks the blank-narration
    // block, so the setting is set to Yes here (the remark's 'confirm it is No' is the TC_CACC_116 wording).
    const r = await narrationSetting(app, 'Yes');
    await app.note(`Narration Mandatory: ${r.before} -> ${r.now}`);
    expect(r.now, "Control Room shows 'Is Narration Mandatory in Accounting Transaction ?' = Yes").toBe('Yes');
  });

  await test.step('1. Open Accounting Trans. > Payment; the payment voucher list opens', async () => {
    await app.openScreen('payment', { note: 'Accounting Trans. > Payment' });
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
  });

  await test.step('2. Click Create (or press F2) to open a new payment', async () => {
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(3);
    await app.waitText('Payment Voucher');
  });

  await test.step("3. In Payment Mode press Space, pick 'Cash Account' and press Enter", async () => {
    await app.press('Enter', { note: 'Payment Mode: Cash Account (the default), Enter' });
    await app.sleep(1.5);
  });

  await test.step(`4. Account = ${ledger}, Enter; Date, Enter; Amount 10, Enter`, async () => {
    await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
    await app.waitText('Ledger Master');
    await app.sleep(1);
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', ledger, { insideModal: true, note: `Search ${ledger}` });
    await app.sleep(2.5);
    await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${ledger}"]`, { insideModal: true, note: `Account ${ledger}` });
    await app.press('Enter');
    await app.sleep(2.5);
    await digits(app, '#txt-drAmount-0', 10);
    await app.press('Enter', { target: '#txt-drAmount-0', note: 'Amount 10' });
    await app.sleep(1.5);
    await app.press('Enter', { target: '#txt-crAmount-0', optional: true, note: 'Short amount 0' });
    await app.sleep(1.5);
  });

  await test.step('5. In Narration type only spaces', async () => {
    await app.fill(NARR_BOX, '   ', { note: 'Narration: three spaces' });
  });

  await test.step('6. Press End to save', async () => {
    const said = await f10(app);
    await app.note(`Save with a blank narration: ${said || '(no message)'}`);
    await app.screenshot('TC_CACC_115_blank');
    expect(said, 'the voucher is not saved with a blank narration').not.toMatch(/Saved Successfully/i);
    expect(said, 'a narration warning is shown').toMatch(/narration/i);
    await app.click(`${MODAL} #btnYes >> visible=true`, { optional: true, insideModal: true, note: 'OK on the warning' });
    expect(await app.page.locator(NARR_BOX).count(), 'the payment form stays open').toBeGreaterThan(0);
  });

  await test.step('7. Type a real narration and save again', async () => {
    await app.fill(NARR_BOX, 'QA narration TC_CACC_115', { note: 'A real narration' });
    const said = await f10(app);
    expect(said, 'with a real narration the voucher saves').toMatch(/Payment Voucher Saved Successfully/i);
    await os.home(app);
    await app.openScreen('payment');
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
    expect(await app.page.locator(`xpath=${rowX(ledger)}`).count(), 'the payment is in the Payment Voucher List').toBe(1);
  });

  await test.step('(clean-up) Delete the test payment', async () => {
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
