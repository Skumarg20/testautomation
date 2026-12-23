// TC_ACC_055: Create receipt with zero amount - amount validation   (P2; scenario RC-005)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced; the receipt
// selectors are the ones lib/outstandingSteps.ts receiptTo uses live (FE_OS_005-011, 11-Dec-2026).
// Test data: none (nothing may be saved). The ledger is the default 'Additional Charges On Free Items' (sheet).
// Data notes: the sheet's company QA Chemist is replaced by QA GST Billing General (os.COMPANY): the case is trade:all.
// The sheet (UNVERIFIED) does not know the warning's words: the check is the yellow warning toast (notifier warning).
// Destructive: no data is expected to be saved; a save is tried once (expected 2) and must be refused.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const LEDGER = 'Additional Charges On Free Items';
const WARNING = '.notifier__notification--warning';

test('Create receipt with zero amount - amount validation → Receipt: Cash Account, Additional Charges On Free Items, Amount 0 → Enter → yellow warning toast → Save is refused',
  { tag: ['@TC_ACC_055', '@p2', '@accounting', '@receipt'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_055', createsData: true });
  await app.useCompany(os.COMPANY);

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

  await test.step("4. Click the Account cell of the first grid row, type 'Additional Charges On Free Items' in the ledger window search box and click it", async () => {
    await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger window' });
    await app.waitText('Ledger Master');
    await app.sleep(1);
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', LEDGER, { insideModal: true, note: `Search ${LEDGER}` });
    await app.sleep(2.5);
    await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${LEDGER}"]`, { insideModal: true, note: LEDGER });
    await app.press('Enter');
    await app.sleep(3);
  });

  await test.step("5. Keep today's date in the Date cell (DD-MM-YYYY) and press Enter", async () => {
    await app.note('Date: today, unchanged');
  });

  await test.step('6. In Amount type 0 and press Enter', async () => {
    await app.press('Control+A', { target: '#txt-drAmount-0' });
    await app.press('0', { target: '#txt-drAmount-0', note: 'Amount 0' });
    await app.press('Enter', { target: '#txt-drAmount-0' });
    const warned = await app.page.locator(WARNING).first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false);
    await app.screenshot('TC_ACC_055');
    expect(warned, 'right after the 0 amount a yellow warning toast (amount must be at least 1) shows').toBe(true);
  });

  // expected 2: if End (Save) is pressed anyway, the voucher is not saved
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'End / F10 Save anyway' });
  await app.sleep(4);
  const said = await toasts();
  await app.note(`Save with amount 0 said: ${said || '(nothing)'}`);
  expect(said, 'the voucher is not saved').not.toMatch(/Saved Successfully/i);
  await os.home(app);
});
