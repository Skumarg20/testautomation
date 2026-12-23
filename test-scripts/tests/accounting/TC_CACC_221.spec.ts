// TC_CACC_221: In single entry Short amount cannot be entered before the main amount   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) used the shared party QA_Party_Debtor; it is overwritten here (its cell ids
// #txt-drAmount-0 = Amount, #txt-crAmount-0 = Short Amount of the single-entry receipt are those of lib/outstandingSteps.receiptTo).
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_Party_C221_<time> (the case's QA_Party_Debtor), made
// from the Select Party window of a sale bill that is left unsaved (lib/outstandingMoreSteps.newParty). No voucher is saved.
// Data notes: company QA GST Billing General (os.COMPANY).
// Destructive: creates one ledger; nothing else is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const AMT = '#txt-drAmount-0';
const SHORT = '#txt-crAmount-0';

test('In single entry Short amount cannot be entered before the main amount',
  { tag: ['@TC_CACC_221', '@p3', '@accounting', '@negative'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_221', createsData: true });
  const party = os.freshName('QA_Party_C221');
  const toasts = os.watchToasts(app);
  const editorOpen = async (sel: string) => app.page.locator(`${sel}:visible`).count().then((n) => n > 0, () => false);

  await app.useCompany(os.COMPANY);
  await om.newParty(app, party);

  await test.step('1. Open Accounting Trans. > Receipt > Create (single entry).', async () => {
    await os.home(app);
    await app.press('Alt+r', { note: 'New Receipt (Alt+R)' });
    await app.waitText('Receipt Voucher');
    await app.sleep(4);
    await app.press('Enter', { note: 'Receipt Mode: Cash Account' });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Leave the account list closed' });
  });

  await test.step('2. Before choosing an account, click the Amount cell and try typing.', async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { optional: true, note: 'Amount cell before an account' });
    await app.sleep(1);
    const open = await editorOpen(AMT);
    if (open) await app.press('5', { target: AMT, note: 'Try typing 5' });
    const typed = open ? (await app.page.locator(AMT).first().inputValue().catch(() => '')).trim() : '';
    expect(open && typed !== '' && typed !== '0', 'Amount cannot be typed before an account is chosen').toBe(false);
  });

  await test.step('3. Select party QA_Party_Debtor.', async () => {
    await app.press('Escape', { optional: true, ifText: 'Ledger Master' });
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1]', { note: 'Account cell' });
    await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', optional: true, note: 'Open the ledger list' });
    await app.waitText('Ledger Master');
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', party, { insideModal: true });
    await app.sleep(2.5);
    await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${party}"]`, { insideModal: true, note: `Party ${party}` });
    await app.press('Enter');
    await app.sleep(2.5);
  });

  await test.step("4. Click the 'Short Amount' cell and try typing 10.", async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]', { optional: true, note: 'Short Amount before the main amount' });
    await app.sleep(1);
    const open = await editorOpen(SHORT);
    if (open) {
      await app.press('1', { target: SHORT });
      await app.press('0', { target: SHORT });
    }
    const typed = open ? (await app.page.locator(SHORT).first().inputValue().catch(() => '')).trim() : '';
    expect(open && /10/.test(typed), 'Short Amount is not editable before the main amount is entered').toBe(false);
  });

  await test.step('5. Enter the main Amount 500.', async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { note: 'Amount cell' });
    await app.press('Control+A', { target: AMT });
    await app.fill(AMT, '500');
    await app.assertValue(AMT, '500');
    await app.press('Enter', { target: AMT });
    await app.sleep(1.5);
  });

  await test.step('6. Click Short Amount again and type 10.', async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]', { optional: true, note: 'Short Amount' });
    await app.press('Control+A', { target: SHORT });
    await app.fill(SHORT, '10');
    await app.assertValue(SHORT, '10', { note: 'After the main amount, Short Amount accepts 10' });
  });

  await test.step('7. Press Esc to close without saving.', async () => {
    await os.home(app);
    expect(await toasts(), 'nothing is saved').not.toMatch(/Saved Successfully/i);
  });
});
