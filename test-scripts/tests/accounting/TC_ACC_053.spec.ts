// TC_ACC_053: Create receipt without account name - missing account validation   (P2; scenario RC-003)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced; the receipt
// selectors are the ones lib/outstandingSteps.ts receiptTo uses live (FE_OS_005-011, 11-Dec-2026).
// Test data: none (nothing may be saved).
// Data notes: the sheet's company QA Chemist is replaced by QA GST Billing General (os.COMPANY): the case is trade:all.
// The sheet (UNVERIFIED) does not know the warning's words: the check is the yellow warning toast (notifier warning)
// and that no 'Saved Successfully' toast comes.
// Destructive: no data is expected to be saved (only a refused save); the unsaved voucher is left with Yes.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const WARNING = '.notifier__notification--warning';

test('Create receipt without account name - missing account validation → Receipt: Cash Account, ledger window closed without a ledger → Save → yellow warning toast, nothing saved',
  { tag: ['@TC_ACC_053', '@p2', '@accounting', '@receipt'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_053', createsData: true });
  await app.useCompany(os.COMPANY);
  let said = '';

  await test.step('1. Open Accounting Trans. > Receipt (the Receipt voucher list opens)', async () => {
    await os.home(app);
    await app.openScreen('receipt');
    await app.waitText('Receipt Voucher List');
    await app.sleep(3);
  });

  await test.step('2. Press Create/F2 to open a new voucher; if a preferences window opens click Save', async () => {
    await app.press('F2', { note: 'Create/F2' });
    await app.sleep(4);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Save"]', { optional: true, insideModal: true, note: 'Preferences window: Save' });
  });

  await test.step("3. In the Receipt Mode box ('Search here..') type 'Cash Account' and pick it from the list", async () => {
    await app.press('Enter', { note: 'Receipt Mode: Cash Account (offered first)' });
    await app.sleep(1.5);
  });

  await test.step('4. Click the Account cell of the first grid row (the ledger picker window opens) and close it with x WITHOUT choosing a ledger', async () => {
    await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger window' });
    await app.waitText('Ledger Master');
    await app.sleep(1);
    await app.press('Escape', { note: 'Close the ledger window without a ledger' });
    await app.sleep(1.5);
  });

  await test.step('5. Leave Account empty; type 5000 in Amount if the cell opens, then press End (Save)', async () => {
    await app.fill('#txt-drAmount-0', '5000', { optional: true, note: 'Amount 5000 (if the cell opens)' });
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'End / F10 Save' });
    const warned = await app.page.locator(WARNING).first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false);
    await app.sleep(2);
    said = await toasts();
    await app.note(`Save without an account said: ${said || '(nothing)'}`);
    await app.screenshot('TC_ACC_053');
    expect(warned, 'Save is refused: a yellow warning toast (notifier warning) shows because the account is missing').toBe(true);
  });

  expect(said, 'no voucher is saved').not.toMatch(/Saved Successfully/i);
  await os.home(app);
});
