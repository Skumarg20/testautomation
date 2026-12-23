// TC_CACC_263: Receipt double entry is reached only through the Single / Double radio   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it did not read the menu items, did not check which radio
// was selected, and did not check that the radio locks once an account is picked.
// Test data: none is created (the receipt is closed without saving). The account picked on line 1 to check the radio
// lock is the Cash ledger.
// Data notes: company QA GST Billing General (the sheet allows any QA company). Side-menu selectors as
// accounting/TC_CACC_123 (Accounting Trans. group #menu-4-*); voucher types from the refs: Receipt single 53, double 54.
// Settings: Is double entry required = Yes (put back by the fixture after the test).
// Not destructive: nothing is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const LAST = '(//ngb-modal-window)[last()]';

/** Which of the Single / Double radios is checked, and is it enabled. */
async function radios(app: App): Promise<{ single: boolean; double: boolean; doubleDisabled: boolean; singleDisabled: boolean }> {
  return app.page.evaluate(() => {
    const find = (re: RegExp) => [...document.querySelectorAll('input[type=radio]')].find((r) => {
      const lab = (r.closest('label') || (r.id && document.querySelector(`label[for="${r.id}"]`)) || r.parentElement) as HTMLElement | null;
      return re.test((lab?.innerText || '').trim());
    }) as HTMLInputElement | undefined;
    const s = find(/Single/i);
    const d = find(/Double/i);
    return { single: !!s?.checked, double: !!d?.checked, singleDisabled: !!s?.disabled, doubleDisabled: !!d?.disabled };
  });
}

test('Receipt double entry is reached only through the Single / Double radio → Accounting Trans. menu has Receipt, Payment, Online Payment and no double-entry receipt item → Receipt > Create opens Single → radio Double gives Dr / Cr lines → radio locks after an account is picked',
  { tag: ['@TC_CACC_263', '@p3', '@accounting', '@navigation'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_263', createsData: false });
  let items: string[] = [];

  await test.step('Precondition: Control Room Is double entry required = Yes', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Is double entry required = Yes');
    await os.home(app);
  });

  await test.step('1. Open the Accounting Trans. menu and read all its items', async () => {
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase (folds other groups)' });
    await app.sleep(2);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]', { note: 'Side menu: Accounting Trans.' });
    await app.sleep(2);
    items = await app.page.evaluate(() => [...document.querySelectorAll('a[id^="menu-4-"]')]
      .map((a) => ((a as HTMLElement).getAttribute('title') || (a as HTMLElement).innerText || '').trim()).filter(Boolean));
    await app.note(`Accounting Trans. items: ${JSON.stringify(items)}`);
    expect(items, 'Accounting Trans. has Receipt').toContain('Receipt');
    expect(items, 'Accounting Trans. has Payment').toContain('Payment');
    expect(items.some((t) => /^Online Payment$/i.test(t)), 'Accounting Trans. has Online Payment').toBe(true);
  });

  await test.step('2. Look for a separate double-entry receipt item', async () => {
    expect(items.filter((t) => /receipt/i.test(t) && /double/i.test(t)), 'no separate double-entry receipt menu').toEqual([]);
    expect(items.filter((t) => /^receipt$/i.test(t)).length, 'one Receipt item only').toBe(1);
  });

  await test.step('3. Open Accounting Trans. > Receipt and click Create', async () => {
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Receipt"]', { note: 'Accounting Trans. > Receipt' });
    await app.waitText('Receipt Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create' });
    await app.waitText('Receipt Voucher');
    await app.sleep(2);
  });

  await test.step('4. Look at the Single / Double radio and which one is selected', async () => {
    const r = await radios(app);
    await app.screenshot('TC_CACC_263_single');
    expect(r.single && !r.double, 'Receipt opens in Single entry').toBe(true);
    await app.assertText('Receipt Mode', { note: 'single entry header (Receipt Mode)' });
    await app.assertNotVisible('[formcontrolname="voucherNo"]', { note: 'no Voucher No. in single entry' });
    // QUESTION: the voucher type (53 single / 54 double) is not shown on the screen; the URL is read for it
    await app.note(`URL in single entry: ${app.page.url()}`);
  });

  await test.step('5. Switch the radio to Double', async () => {
    await app.clickText('Double Entry', { note: 'Radio: Double' });
    await app.sleep(2);
    const r = await radios(app);
    expect(r.double && !r.single, 'the Double radio is selected').toBe(true);
  });

  await test.step('6. Look at the grid (Dr / Cr lines)', async () => {
    await app.assertVisible('[formcontrolname="voucherNo"]', { note: 'double entry: Voucher No.' });
    await app.assertVisible('xpath=//div[@col-id="creditOrDebit"]', { note: 'double entry: Cr/Dr column' });
    await app.assertVisible('xpath=//div[@col-id="drAmount"]', { note: 'Debit column' });
    await app.assertVisible('xpath=//div[@col-id="crAmount"]', { note: 'Credit column' });
    await app.screenshot('TC_CACC_263_double');
    // Expected: the radio locks once an account is picked on a line
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
    await app.waitText('Ledger Master');
    await app.fill(`xpath=${LAST}//input[@id="SearchBox"]`, 'Cash', { insideModal: true, note: 'Search Cash' });
    await app.sleep(2.5);
    await app.click(`xpath=${LAST}//div[@role="gridcell"][normalize-space()="Cash"]`, { insideModal: true, note: 'Account Cash on line 1' });
    await app.press('Enter');
    await app.sleep(2.5);
    await app.page.locator('xpath=//label[contains(normalize-space(.),"Single Entry")]').first().click({ timeout: 3000 }).catch(() => undefined);
    await app.sleep(1.5);
    const r = await radios(app);
    expect(r.double && !r.single, 'the radio stays on Double once an account is picked (locked)').toBe(true);
  });

  await test.step('7. Press Esc to close without saving', async () => {
    await os.home(app);
  });
});
