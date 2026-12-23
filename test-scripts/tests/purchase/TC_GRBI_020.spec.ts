// TC_GRBI_020: Purchase Invoice Date later than Bill Date is not allowed   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) did not check the value the Invoice Date keeps.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual
// Entry -> Invoice No. Enter -> Invoice Date. Ids from knowledge/purchase.yaml: Invoice Date input[id^="txtisInvoiceDate"],
// Entry Date input[id^="txtbillDate"]. Dates typed as dd-mm-yyyy (lib/render.dmy, the format of the passing date specs).
// Test data the script makes itself: a NEW Invoice No. per run (QA-G20_<ddHHmmss>); supplier created when missing.
// QUESTION: the message text is not known (sheet: UNVERIFIED); the spec accepts a message OR a date that is not kept.
// Not destructive: the bill is closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import { dmy, parseDay, today } from '../../lib/render';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const INV_DATE = 'input[id^="txtisInvoiceDate"]';
const ENTRY_DATE = 'input[id^="txtbillDate"]';
/** Same day, whatever form the box shows (17-12-2026, 17/12/2026, 2026-12-17, 17-Dec-2026). */
const sameDay = (a: string, b: string) => {
  const x = parseDay(a.trim().replace(/\//g, '-'));
  const y = parseDay(b.trim().replace(/\//g, '-'));
  return !!x && !!y && x.getTime() === y.getTime();
};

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

/** Invoice Date: select all, type `date`, Enter; returns what the box keeps. */
async function typeInvoiceDate(app: App, date: string): Promise<string> {
  await app.click(INV_DATE, { note: 'Invoice Date' });
  await app.press('Control+a', { target: INV_DATE });
  await app.fill(INV_DATE, date, { fixedDate: true, note: `Invoice Date ${date}` });
  await app.press('Enter', { target: INV_DATE });
  await app.sleep(2);
  return app.readValue(INV_DATE, 'invoice_date', { note: 'Invoice Date kept' });
}

test('Purchase Invoice Date later than Bill Date is not allowed',
  { tag: ['@TC_GRBI_020', '@p2', '@purchase', '@grocery', '@date'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_020', createsData: false });
  const inv = os.freshName('QA-G20');
  const todayS = dmy(today());
  const tomorrow = dmy(today(1));
  await app.useCompany(CO);

  try {
    await test.step("1-2. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await newPurchase(app);
    });

    await test.step('3. Invoice No. QA-G20, Enter', async () => {
      await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv} (QA-G20 + run time)` });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(1.5);
    });

    await test.step("4. Invoice Date: type tomorrow's date, Enter; read any message and the value kept", async () => {
      const said = listen(app);
      const kept = await typeInvoiceDate(app, tomorrow);
      const msg = await said();
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'Alert: OK (when shown)' });
      if (!app.failed) {
        expect(sameDay(kept, tomorrow) && !/\S/.test(msg),
          `Invoice Date later than the bill (Entry) date is not accepted: kept "${kept}"${msg ? `, message "${msg}"` : ', no message'}`).toBe(false);
      }
    });

    await test.step('5. Make sure Entry Date (bill date) = today', async () => {
      await app.assertValue(ENTRY_DATE, '{today}', { note: 'Entry Date is today' });
    });

    await test.step("6. Invoice Date: type today's date, Enter", async () => {
      await app.sleep(4, { note: 'let the earlier message (toast) go before listening again' });
      const said = listen(app);
      const kept = await typeInvoiceDate(app, todayS);
      const msg = await said();
      if (app.failed) return;
      expect(sameDay(kept, todayS), `Invoice Date equal to the bill date is accepted (kept "${kept}")`).toBe(true);
      expect(msg, 'no message for an Invoice Date equal to the bill date').not.toMatch(/invoice date|not allowed|greater|later/i);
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
