// TC_GRBI_226: Ask Party in Retail Billing defaults to Don't Ask for Supermarket and Billing: sale bill starts on Cash   (P1; sales, trade Supermarket / Billing)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Overwrites the old AI script (never run); its selectors were reused only where a live spec proves them.
// Expected (sheet): The setting shows Don't Ask | The sale bill opens on the cash ledger without the party ledger window
// Test data the script makes itself: nothing (an unsaved new sale bill is left with Esc / Yes).
// Data notes:
//   'Ask Party in Retail Billing #1' is the live Control Room label (TC_SALE_159, TC_067 passed with it); the fixture puts
//   it back after the test. A new bill is Alt+N; the party window is polled (app.waitText would open it from the Party box).
//   The sheet reads the default of a NEW company; QA Grocery is read as it is. QUESTION: if it was changed earlier the
//   step reports its current value.
// Destructive: no data is saved (settings it changes are put back by the fixture).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as more from '../../lib/outstandingMoreSteps';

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

test("Ask Party in Retail Billing defaults to Don't Ask for Supermarket and Billing: sale bill starts on Cash", { tag: ["@TC_GRBI_226", "@p1", "@sales", "@retail-billing"] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_226', createsData: false });

  await test.step("1. Open Settings > Control Room > Configure, search 'Ask Party' and read 'Ask Party in Retail Billing'", async () => {
    await app.useCompany('QA Grocery');
    // The setting shows Don't Ask
    await app.assertSetting("Ask Party in Retail Billing #1 = Don't Ask", { note: "Ask Party in Retail Billing = Don't Ask" });
  });

  await test.step("2. Close Control Room", async () => {
    await os.home(app);
  });

  await test.step("3. Open Sale > Bill (Alt+N)", async () => {
    await app.press('Alt+n', { note: 'Sale > Bill (Alt+N)' });
    await app.page.locator('[formcontrolname="ledgerName"]').first().waitFor({ state: 'visible', timeout: 20000 });
  });

  await test.step("4. Watch whether the party ledger window opens", async () => {
    // The sale bill opens on the cash ledger without the party ledger window
    expect(await partyWindow(app, 5000), 'the party ledger window does not open').toBe(false);
    await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'the bill is on the cash ledger' });
    await app.screenshot('TC_GRBI_226');
  });

  await os.home(app);
});
