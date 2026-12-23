// TC_ACC_054: Create receipt with invalid past entry date - date validation   (P2; scenario RC-004)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced; the receipt
// selectors are the ones lib/outstandingSteps.ts receiptTo uses live (FE_OS_005-011); the row date cell
// '#txt-entryDate-0' comes from the old script (not seen live).
// Test data: none (nothing may be saved). The ledger is the default 'Additional Charges On Free Items' (sheet).
// Data notes: the sheet's company QA Chemist is replaced by QA GST Billing General (os.COMPANY): the case is trade:all.
// The sheet (UNVERIFIED) does not know the warning's words: the check is the yellow warning toast (notifier warning).
// Destructive: no data is expected to be saved; a save is tried once and must be refused.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const LEDGER = 'Additional Charges On Free Items';
const WARNING = '.notifier__notification--warning';

test('Create receipt with invalid past entry date - date validation → Receipt: Cash Account, Additional Charges On Free Items, row date 01-01-2025 → focus leaves the date → yellow warning toast → cannot be saved',
  { tag: ['@TC_ACC_054', '@p2', '@accounting', '@receipt'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_054', createsData: true });
  await app.useCompany(os.COMPANY);
  let warned = false;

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

  await test.step('5. In the Date cell of the row type 01-01-2025 (a date before the open financial year) and press Enter', async () => {
    await app.press('Control+A', { target: '#txt-entryDate-0' });
    await app.fill('#txt-entryDate-0', '01-01-2025', { fixedDate: true, note: 'Date 01-01-2025' });
    await app.press('Enter', { target: '#txt-entryDate-0' });
    await app.sleep(1);
  });

  await test.step('6. Click the Account cell again so focus leaves the date', async () => {
    const warning = app.page.locator(WARNING).first();
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1]', { note: 'Account cell' });
    warned = await warning.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false);
    await app.screenshot('TC_ACC_054');
    expect(warned, 'a yellow warning toast (notifier warning) shows for the date (outside the financial year / back date)').toBe(true);
    await app.sleep(2);
    expect(await warning.isVisible().catch(() => false), 'the warning stays visible').toBe(true);
  });

  // expected 2: the voucher cannot be saved with that date
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'Try to save (F10)' });
  await app.sleep(4);
  const said = await toasts();
  await app.note(`Save with 01-01-2025 said: ${said || '(nothing)'}`);
  expect(said, 'nothing is saved with that date').not.toMatch(/Saved Successfully/i);
  await os.home(app);
});
