// TC_CACC_112: Short amount above the configured short limit is refused   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run), whose selectors it reuses
// (#txt-drAmount-0 / #txt-crAmount-0, Ledger Master window) together with lib/outstandingSteps.ts (receipt, seen live).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_CACC_112_<time>), made from a sale bill
// that is left unsaved (lib/outstandingMoreSteps.newParty) instead of the shared QA_Party_Debtor.
// Data notes: company = the YAML's QA GST Billing General (the sheet says QA Chemist; the receipt screen is the same).
// Control Room: 'Short Amount Required' and both 'Short Amount Limit Required' rows (Receipt / Payment single entry,
// select#ddl3449 / #ddl3450) are set to Yes; the fixture puts every changed setting back after the test.
// The limit value is the Control Room default 10.00 Rs (backend/knowledge/accounts.yaml: 4067 default 'T^^^10.00 Rs').
// QUESTION: where the limit value itself is set and the exact refusal text are not documented (sheet: UNVERIFIED).
// Destructive: changes Control Room settings (put back) and creates a party; the receipt is left unsaved (Esc).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const LIMIT = 10;

/** Type an amount key by key into a grid box (the voucher grid keeps only typed keys). */
async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.page.waitForTimeout(250); }
}

/** The Short (crAmount) value of line 1: the open editor's value, else the cell's text. */
async function shortShown(app: App): Promise<number> {
  const box = app.page.locator('#txt-crAmount-0:visible');
  if (await box.count()) return os.num(await box.first().inputValue().catch(() => ''));
  return os.num(await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]').innerText().catch(() => ''));
}

test('Short amount above the configured short limit is refused',
  { tag: ['@TC_CACC_112', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_112', createsData: true });
  const party = os.freshName('QA_Party_CACC_112');
  await app.useCompany(os.COMPANY);
  await app.setSetting('Short Amount Required = Yes');
  await app.setSetting('Short Amount Limit Required = Yes');
  await app.setSetting('Short Amount Limit Required #2 = Yes');
  await om.newParty(app, party);

  await test.step("1. Open Accounting Trans. > Receipt (or press Alt+R); the 'Receipt Voucher List' window opens", async () => {
    await os.home(app);
    await app.openScreen('receipt', { note: 'Accounting Trans. > Receipt' });
    await app.waitText('Receipt Voucher List');
    await app.sleep(3);
  });

  await test.step('2. Click Create (or press F2) to open a new receipt', async () => {
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(3);
    await app.waitText('Receipt Voucher');
  });

  await test.step("3. In Receipt Mode press Space, pick 'Cash Account' and press Enter", async () => {
    await app.press('Enter', { note: 'Receipt Mode: Cash Account (the default), Enter' });
    await app.sleep(1.5);
  });

  await test.step(`4. Account = ${party}, Enter; Date, Enter; Amount 990, Enter`, async () => {
    await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
    await app.waitText('Ledger Master');
    await app.sleep(1);
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', party, { insideModal: true, note: `Search ${party}` });
    await app.sleep(2.5);
    await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${party}"]`, { insideModal: true, note: `Account ${party}` });
    await app.press('Enter');
    await app.sleep(2.5);
    await digits(app, '#txt-drAmount-0', 990);
    await app.press('Enter', { target: '#txt-drAmount-0', note: 'Amount 990' });
    await app.sleep(2);
  });

  await test.step(`5. Short Amount 11, Enter`, async () => {
    const toasts = os.watchToasts(app);
    await digits(app, '#txt-crAmount-0', LIMIT + 1);
    await app.press('Enter', { target: '#txt-crAmount-0', note: `Short ${LIMIT + 1} (above the limit ${LIMIT})` });
    await app.sleep(2.5);
    const said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ');
    await app.note(`After Short ${LIMIT + 1}: ${said.slice(0, 300) || '(no message)'}`);
    await app.screenshot('TC_CACC_112_short11');
    expect(await os.seen(app, 'Bill Adjustment'), 'Short 11 is not accepted: the receipt does not move on to Bill Adjustment').toBe(false);
    expect(await shortShown(app), 'Short 11 (above the limit) is not kept').not.toBe(LIMIT + 1);
  });

  await test.step(`6. Change Short Amount to 10, Enter`, async () => {
    await app.press('Escape', { optional: true, ifText: 'Alert', note: 'Close the warning, if one is open' });
    if (!(await app.page.locator('#txt-crAmount-0:visible').count())) {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]', { note: 'Short cell of line 1' });
      await app.sleep(1);
    }
    await digits(app, '#txt-crAmount-0', LIMIT);
    await app.press('Enter', { target: '#txt-crAmount-0', note: `Short ${LIMIT} (at the limit)` });
    await app.sleep(2.5);
    await app.screenshot('TC_CACC_112_short10');
    expect(await shortShown(app), 'Short 10 (at the limit) is accepted').toBe(LIMIT);
  });

  await test.step('7. Press Esc without saving', async () => {
    await os.home(app);   // Esc, 'Transaction data will be loss' Yes: nothing saved
    expect(await os.seen(app, 'Receipt Voucher Saved Successfully'), 'nothing was saved').toBe(false);
  });
});
