// TC_GRBI_039: Sale Details panel of the purchase batch window is shown for Grocery/Billing (hidden for Chemist)   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) checked the Grocery window only.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual
// Entry -> Invoice No. Enter, Enter -> Product -> M.R.P -> Qty -> Free -> Rate -> Disc % -> 'M.R.P Details' window with the
// panels 'M.R.P Purchase Details' (Pur. Rate, Cost) and 'M.R.P Sale Details' (M.R.P, Sale Rate, Sale Margin%).
// Chemist: batch cell, expiry (lib/purchaseSteps newBatch / expiry, passed in the chemist purchase specs) before Qty.
// The window is found as the open window with 'Pur. Rate' in it (its title differs by trade: 'M.R.P Details' / 'Batch Details').
// Test data the script makes itself: a NEW Invoice No. per company and run; in QA Chemist a NEW batch QA_B39_<time>
// (expiry 12/2028); QA_Supplier_Reg is created in a company when missing.
// Not destructive: every bill is closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const WIN = 'ngb-modal-window:visible:has-text("Pur. Rate")';
const SALE_PANEL = /M\.R\.P Sale Details|Sale Details|Sale Margin%/i;

/** Number cell `col` of line 1 (#txt-<col>-0): select all, type the keys, Enter. */
async function cell(app: App, col: string, value: string | number): Promise<void> {
  const box = `#txt-${col}-0`;
  await app.press('Control+a', { target: box });
  for (const ch of String(value)) await app.press(ch, { target: box, note: `${col} = ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.2);
}

/** Steps 1-4 in the open company: purchase bill up to the batch window; returns the window's text. */
async function batchWindow(app: App, tag: string): Promise<string> {
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
  await app.fill('input[id^="txtentryNo"]', os.freshName(`QA-G39${tag}`), { note: 'Invoice No. (QA-G39 + run time)' });
  await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Invoice Date: today' });
  await app.sleep(2);
  await pur.pickItem(app, ITEM);
  if (await app.page.locator('#txt-batchLinkID-0').isVisible().catch(() => false)) {
    // batch trade: a new batch and its expiry come before Qty
    await pur.newBatch(app, os.freshName('QA_B39').slice(0, 15));
    await pur.expiry(app, '1228', 'Enter');
  } else {
    await app.press('Enter', { target: '#txt-mrp-0', optional: true, note: 'M.R.P: as offered (when the column is there)' });
    await app.sleep(1.2);
  }
  await cell(app, 'quantity', 1);
  await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: Enter' });
  await app.sleep(1);
  await cell(app, 'salePurchaseRate', 80);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { note: 'Disc %: Enter' });
  await app.sleep(2);
  await app.assertVisible(WIN, { note: 'the M.R.P / batch window is open' });
  await app.screenshot(`TC_GRBI_039_${tag}`);
  const t = ((await app.page.locator(WIN).last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
  await app.note(`${tag} window: ${t.slice(0, 500)}`);
  return t;
}

/** Step 6: Esc; close with Esc + Yes. */
async function closeBill(app: App): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await app.press('Escape', { optional: true, note: 'Esc' });
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
    await app.sleep(1.5);
  }
  await os.home(app);
}

test('Sale Details panel of the purchase batch window is shown for Grocery/Billing (hidden for Chemist)',
  { tag: ['@TC_GRBI_039', '@p2', '@purchase', '@grocery', '@mrp'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_039', createsData: false });

  try {
    await test.step("1-5. (QA GST Grocery) Alt+P, QA_Supplier_Reg, Start Manual Entry; Invoice No. QA-G<case no.>, Enter, Enter; Product QA_Item_GST12, Enter; M.R.P Enter; Qty 1; Free Enter; Rate 80; Disc % Enter: the 'M.R.P Details' (batch) window opens; look at the window: is the 'M.R.P Sale Details' / Sale Details panel (M.R.P, Sale Rate, margins) shown?", async () => {
      await app.useCompany('QA GST Grocery');
      const t = await batchWindow(app, 'Grocery');
      if (!app.failed) expect(t, 'Grocery: the Sale Details panel (Margin, M.R.P, rates) is visible').toMatch(SALE_PANEL);
    });

    await test.step('6. Esc; close with Esc + Yes', async () => {
      await closeBill(app);
    });

    await test.step('7. Repeat in QA Billing General', async () => {
      await app.useCompany('QA Billing General');
      const t = await batchWindow(app, 'Billing');
      if (!app.failed) expect(t, 'Billing: the Sale Details panel (Margin, M.R.P, rates) is visible').toMatch(SALE_PANEL);
      await closeBill(app);
    });

    await test.step('8. Repeat in QA Chemist (batch window opens after Rate / Disc %)', async () => {
      await app.useCompany('QA Chemist');
      const t = await batchWindow(app, 'Chemist');
      if (!app.failed) expect(t, 'Chemist: the Sale Details panel is hidden').not.toMatch(SALE_PANEL);
      await closeBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeBill(app);
    });
  }
});
