// TC_GRBI_021: Bill Date outside the company financial year shows an alert   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) did not read the message of each date.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual
// Entry -> Invoice No. Enter, Enter. Entry Date input[id^="txtbillDate"] (lib/purchaseSteps; dates typed as in
// accounting/TC_ACC_064: click, Ctrl+A, dd-mm-yyyy, Enter).
// Dates are computed from today: 31-03 of the year the current financial year starts in (the day before it starts), and
// yesterday (inside the financial year unless today is 1 April).
// Test data the script makes itself: a NEW Invoice No. per run (QA-G21_<ddHHmmss>); supplier created when missing.
// Setting: 'Purchase BackDate BIlling' is left as found (sheet: scan No; the sheet only notes it).
// QUESTION: knowledge/case_review.md gives the screen texts 'Invalid Entry Date ! Date Should Be Between Financial Year.' and
// 'Date is not matching with your Computer Date' (sale side, a toast); the sheet writes 'Date not matched with your
// Computer Date'. The spec asserts the sheet's words ('not match... with your Computer Date', 'financial year').
// QUESTION: with back-date billing No, yesterday may be blocked too (sheet: UNVERIFIED).
// Not destructive: the bill is closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import { dmy, today } from '../../lib/render';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const ENTRY_DATE = 'input[id^="txtbillDate"]';
const COMPUTER_DATE = /not match\w* with your Computer Date/i;

/** Alt+P -> 'Select Party' -> the supplier (created when missing) -> Enter -> 'Start Manual Entry' when asked. */
async function newPurchase(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
}

/** What the app says from now on: toasts, open windows and red field messages. */
function listen(app: App): () => Promise<string> {
  const toasts = os.watchToasts(app);
  return async () => {
    const page = app.page;
    const wins = await page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[]);
    const errs = await page.locator('.text-danger:visible, .invalid-feedback:visible, .error-msg:visible').allInnerTexts().catch(() => [] as string[]);
    const said = [await toasts(), ...wins, ...errs].map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ');
    await app.note(`App said: ${said || '(nothing)'}`);
    return said;
  };
}

/** Entry Date: click, select all, type `date`, Enter; returns what the app said (an alert is OK'd after reading). */
async function typeEntryDate(app: App, date: string): Promise<string> {
  const said = listen(app);
  await app.click(ENTRY_DATE, { note: 'Entry Date' });
  await app.press('Control+a', { target: ENTRY_DATE });
  await app.fill(ENTRY_DATE, date, { fixedDate: true, note: `Entry Date ${date}` });
  await app.press('Enter', { target: ENTRY_DATE });
  await app.sleep(2);
  const msg = await said();
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'Alert: OK (when shown)' });
  await app.sleep(1);
  return msg;
}

test('Bill Date outside the company financial year shows an alert',
  { tag: ['@TC_GRBI_021', '@p2', '@purchase', '@grocery', '@date'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_021', createsData: false });
  const inv = os.freshName('QA-G21');
  const now = today();
  const fyStart = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;     // April-March financial year
  const lastYear = `31-03-${fyStart}`;                                                 // the day before this FY starts
  const yesterday = dmy(today(-1));
  await app.useCompany(CO);

  try {
    await test.step("1-2. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await newPurchase(app);
    });

    await test.step('3. Invoice No. QA-G21, Enter, Enter', async () => {
      await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv} (QA-G21 + run time)` });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2);
    });

    await test.step('4. Click Entry Date and type a date in the previous financial year (e.g. 31-03 of last year), Enter; read the alert', async () => {
      const msg = await typeEntryDate(app, lastYear);
      if (!app.failed) expect(msg, `date ${lastYear} outside the financial year is not accepted (alert)`).toMatch(/financial year/i);
    });

    await test.step('5. Type a date inside the current financial year but not today (e.g. yesterday), Enter; read the message', async () => {
      const msg = await typeEntryDate(app, yesterday);
      if (!app.failed) expect(msg, `a date different from the computer date (${yesterday}) shows 'Date not matched with your Computer Date'`).toMatch(COMPUTER_DATE);
    });

    await test.step("6. Type today's date", async () => {
      await app.sleep(4, { note: 'let the earlier message (toast) go before listening again' });
      const msg = await typeEntryDate(app, dmy(today()));
      await app.assertValue(ENTRY_DATE, '{today}', { note: 'Entry Date is today' });
      if (app.failed) return;
      expect(msg, "today's date is accepted with no message").not.toMatch(COMPUTER_DATE);
      expect(msg, "today's date is accepted with no message").not.toMatch(/financial year|not allowed|invalid/i);
    });

    await test.step('7. Close with Esc + Yes (no save)', async () => {
      for (let i = 0; i < 2; i++) {
        await app.press('Escape', { optional: true, note: 'Esc' });
        await app.sleep(1);
        await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
        await app.sleep(1.5);
      }
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
