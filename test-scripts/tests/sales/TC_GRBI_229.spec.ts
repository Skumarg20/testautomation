// TC_GRBI_229: Ask Party in Retail Billing = Don't Ask is respected after save (regression MB-30812)   (P2; sales, trade Supermarket / Billing)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Overwrites the old AI script (never run); its selectors were reused only where a live spec proves them.
// Expected (sheet): The party ledger window opens on neither bill
// Test data the script makes itself: one cash sale bill of QA_Item_GST12 Qty 1 (ensureItem), deleted at the end.
// Data notes:
//   'Ask Party in Retail Billing #1' is the live Control Room label (TC_SALE_159, TC_067 passed with it); the fixture puts
//   it back after the test. A new bill is Alt+N; the party window is polled (app.waitText would open it from the Party box).
//   Regression support MB-30812 / jira MBC-5849 (Don't Ask selected but the party ledger was still asked).
//   Precondition 'was Ask before the test' is made by the script (set Ask first).
// Destructive: yes - creates data / changes settings, only in the QA company; cleaned up / put back as noted.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as more from '../../lib/outstandingMoreSteps';
import * as data from '../../lib/testData';

// ------------------------------------------------------------------------------------------------ Sale Bill (local)
const PARTY_WIN = 'xpath=//ngb-modal-window[.//*[contains(normalize-space(text()),"Select Party")]]';

/** Is the party ledger window ('Select Party') open within `ms`? (polled; app.waitText would open it itself) */
async function partyWindow(app: App, ms: number): Promise<boolean> {
  const win = app.page.locator(PARTY_WIN);
  for (let t = 0; t <= ms; t += 250) {
    if (await win.first().isVisible().catch(() => false)) return true;
    await app.page.waitForTimeout(250);
  }
  return false;
}

/** Lines of the open Sale Bill: product and quantity. */
async function billLines(app: App): Promise<{ item: string; qty: number }[]> {
  const raw = await app.page.evaluate(() => {
    const by: Record<string, Record<string, string>> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header')) return;
      const k = r.getAttribute('row-index') || '';
      by[k] = by[k] || {};
      r.querySelectorAll('[col-id]').forEach((c) => {
        const inp = c.querySelector('input') as HTMLInputElement | null;
        const t = ((c as HTMLElement).innerText || '').trim() || (inp ? inp.value.trim() : '');
        if (t) by[k][c.getAttribute('col-id') || ''] = t;
      });
    });
    return Object.values(by).map((v) => ({ item: v.itemLinkID || '', qty: v.quantity || v.unitToEnteredValue || '' }));
  });
  const lines = raw.filter((r) => r.item.trim()).map((r) => ({ item: r.item.trim(), qty: os.num(r.qty) }));
  await app.note(`Sale Bill lines: ${JSON.stringify(lines)}`);
  return lines;
}

/** Invoice Value of the open bill (the bill-value-text box, as os.setQty checks it). */
async function invoiceValue(app: App): Promise<number> {
  const t = await app.page.locator('xpath=//div[contains(@class,"bill-value-text")]').first().innerText().catch(() => '');
  await app.note(`Invoice Value: ${t.trim()}`);
  return os.num(t);
}

/** The converted Sale Bill: Enter on the party field and take the Cash ledger (a Supermarket company asks the party). */
async function cashLedger(app: App): Promise<void> {
  if (!(await partyWindow(app, 4000))) {
    await app.press('Enter', { target: '[formcontrolname="ledgerName"]', note: 'Enter on the party field' });
    await app.sleep(2);
  }
  if (await partyWindow(app, 2000)) await os.pickParty(app, 'Cash Account');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'The bill is on the Cash ledger' });
}

/** Save the open Sale Bill (F10; Mode Of Payment, when asked, gets the whole Invoice Value in cash). Returns the Bill No. */
async function saveSaleBill(app: App): Promise<string> {
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  const value = await invoiceValue(app);
  const toasts = os.watchToasts(app);
  for (let i = 0; i < 5; i++) {
    if (/Saved Successfully/i.test(await toasts())) break;
    if (await os.seen(app, 'Mode Of Payment')) {
      await more.mopCash(app, value);
      await more.mopSave(app);
      break;
    }
    await app.press('F10', { note: 'F10 Save' });
    await app.sleep(2.5);
  }
  await app.waitText('Sale Bill Saved Successfully');
  await os.home(app);
  return no;
}

test("Ask Party in Retail Billing = Don't Ask is respected after save (regression MB-30812)", { tag: ["@TC_GRBI_229", "@p2", "@sales", "@retail-billing"] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_229', createsData: true });

  const item = 'QA_Item_GST12';
  let bill = '';

  /** New sale bill (Alt+N): the bill form is open. */
  async function newBill(): Promise<void> {
    await os.home(app);
    await app.press('Alt+n', { note: 'Sale > Bill (+)' });
    await app.page.locator('[formcontrolname="ledgerName"]').first().waitFor({ state: 'visible', timeout: 20000 });
  }

  await test.step("0. Precondition (not a sheet step): QA Grocery, Ask Party in Retail Billing = Ask before the test", async () => {
    await app.useCompany('QA Grocery');
    await data.ensureItem(app, item);
    await app.setSetting('Ask Party in Retail Billing #1 = Ask');
  });

  await test.step("1. Settings (gear icon) > Control Room > Configure > search 'Ask Party in Retail Billing' > set 'Ask Party in Retail Billing' = Don't Ask > Esc > Save > OK, then refresh the page", async () => {
    await app.setSetting("Ask Party in Retail Billing #1 = Don't Ask");
    await app.reload();
    await os.home(app);
  });

  await test.step("2. Open Sale > Bill (+), add the item, save (F10)", async () => {
    await newBill();
    // The party ledger window opens on neither bill (bill 1)
    expect(await partyWindow(app, 5000), 'no party ledger window on the first bill').toBe(false);
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
    await app.waitText('Select Item');
    await app.sleep(1.5);
    await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
    await app.sleep(3);
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
    await app.press('Enter', { note: `Take ${item}` });
    await app.sleep(3);
    if (await os.seen(app, 'Closing Qty.')) { await app.press('Enter', { note: 'Take the batch' }); await app.sleep(2); }
    const qty = (await app.page.locator('#txt-unitToEnteredValue-0:visible').count()) ? '#txt-unitToEnteredValue-0' : '#txt-quantity-0';
    await app.press('Control+a', { target: qty });
    await app.fill(qty, 1, { note: 'Qty 1' });
    await app.press('Enter', { target: qty });
    await app.sleep(1.5);
    expect(await invoiceValue(app), 'the bill has a value').toBeGreaterThan(0);
    bill = await saveSaleBill(app);
  });

  await test.step("3. Open Sale > Bill (+) again", async () => {
    await newBill();
    // The party ledger window opens on neither bill (bill 2)
    expect(await partyWindow(app, 5000), 'no party ledger window on the second bill').toBe(false);
    await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'the bill starts on Cash' });
    await app.screenshot('TC_GRBI_229');
  });

  await test.step('Clean-up (not a sheet step): delete the saved bill', async () => {
    await os.deleteBill(app, bill);
    await os.home(app);
  });
});
