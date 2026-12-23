// TC_GRBI_228: Ask Party in Retail Billing = Ask on Spacebar opens the party list only on Spacebar   (P2; sales, trade Supermarket / Billing)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Overwrites the old AI script (never run); its selectors were reused only where a live spec proves them.
// Expected (sheet): With Enter the bill stays on Cash and no list opens | Spacebar opens the party ledger list
// Test data the script makes itself: nothing (an unsaved new sale bill is left with Esc / Yes).
// Data notes:
//   'Ask Party in Retail Billing #1' is the live Control Room label (TC_SALE_159, TC_067 passed with it); the fixture puts
//   it back after the test. A new bill is Alt+N; the party window is polled (app.waitText would open it from the Party box).
//   Sheet: 'Ask on Spacebar' behaviour UNVERIFIED in docs (jira MBC-5671).
// Destructive: yes - creates data / changes settings, only in the QA company; cleaned up / put back as noted.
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

test("Ask Party in Retail Billing = Ask on Spacebar opens the party list only on Spacebar", { tag: ["@TC_GRBI_228", "@p2", "@sales", "@retail-billing"] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_228', createsData: true });

  await test.step("1. Settings (gear icon) > Control Room > Configure > search 'Ask Party in Retail Billing' > set 'Ask Party in Retail Billing' = Ask on Spacebar > Esc > Save > OK, then refresh the page", async () => {
    await app.useCompany('QA Grocery');
    await app.setSetting('Ask Party in Retail Billing #1 = Ask on Spacebar');
    await app.reload();
    await os.home(app);
  });

  await test.step("2. Open Sale > Bill (Alt+N)", async () => {
    await app.press('Alt+n', { note: 'Sale > Bill (Alt+N)' });
    await app.page.locator('[formcontrolname="ledgerName"]').first().waitFor({ state: 'visible', timeout: 20000 });
  });

  await test.step("3. Press Enter through the party field", async () => {
    await app.click('[formcontrolname="ledgerName"]', { note: 'Party field' });
    await app.press('Enter', { target: '[formcontrolname="ledgerName"]', note: 'Enter through the party field' });
    await app.sleep(2);
  });

  await test.step("4. Note the ledger shown", async () => {
    // With Enter the bill stays on Cash and no list opens
    expect(await partyWindow(app, 4000), 'no party list on Enter').toBe(false);
    await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'the bill stays on Cash' });
  });

  await test.step("5. Go back to the party field", async () => {
    await app.click('[formcontrolname="ledgerName"]', { note: 'Back to the party field' });
  });

  await test.step("6. Press Spacebar", async () => {
    await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Spacebar' });
    // Spacebar opens the party ledger list
    expect(await partyWindow(app, 6000), 'Spacebar opens the party ledger list').toBe(true);
    await app.screenshot('TC_GRBI_228');
  });

  await os.home(app);
});
