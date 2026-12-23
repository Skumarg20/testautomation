// TC_GRBI_130: Purchase Bill: unknown barcode shows '<Barcode> not Found.' and returns focus to the item cell   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word
// for word).
// Rewritten 16-Dec-2026: the old AI script (never run) set Barcode Management itself.
// Test data the script makes itself: a fresh Invoice No. per run (G130<time>); supplier QA_Supplier_Reg is created when
// missing. The unknown barcode is the sheet's 99999999999.
// Settings: Barcode Management = Yes is a PRECONDITION that is only READ (assertSetting): it is a one-way setting the
// tests never change. QUESTION: backend/knowledge/control_room.yaml lists Barcode Management = No as the QA baseline of
// QA GST Grocery, QA Grocery and QA Billing General, so this test fails at the precondition until a person turns it on in
// a QA grocery / billing company (or names another company).
// The caption 'Name Of Barcode' is taken at its default 'Barcode' (sheet): the alert is 'Barcode not Found.'.
// Data notes: company QA GST Grocery (YAML use_company).
// Destructive: no (the bill is never saved; checked in the Purchase Bill List).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

// ------------------------------------------------------------------ local steps of this spec (no lib file is changed)
// Used from passed / proven code: purchaseSteps newPurchaseBill / billHeader / pickItemAt / cellAt / savePurchaseBill /
// leaveBill / findBill / deleteBill, testData ensureItem / pickOrCreateSupplier / itemStock (purchase specs 11-15 Dec-2026),
// os.home / pickParty / watchToasts (FE_OS_*). The grocery purchase line (Product, M.R.P cell #txt-batchLinkID-<row>,
// Qty, Free, Rate, Disc %, then the 'M.R.P Details' window with #txtratea) and the sale M.R.P lot window ('Closing Qty.')
// are as in purchase/TC_GRBI_030 and sales/TC_GRBI_033 (passed 18/20-Nov-2026).
const SUPPLIER = 'QA_Supplier_Reg';

/** A short Invoice No. no other run uses (the box keeps 16 characters). */
const invNo = (prefix: string) => os.freshName(prefix).replace(/_/g, '').slice(0, 16);

/** Wait until `ok()` is true (every 250 ms, at most `ms`). */
async function until(app: App, ok: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (app.failed) return false;
    if (await ok()) return true;
    await app.page.waitForTimeout(250);
  }
  return ok();
}

/** Text of the open windows ('' when none). */
async function windows(app: App): Promise<string> {
  return (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ');
}

/** Grocery purchase line `row`: Product `item`, M.R.P cell `mrp`, Qty, Free 0, Rate, Disc % (`disc`, else Enter);
 *  the 'M.R.P Details' (batch) window that follows is closed keeping its values (left open with `keepOpen`). */
async function grocLine(app: App, row: number, item: string, l: { mrp?: number; qty: number; rate: number; disc?: number }, keepOpen = false): Promise<void> {
  await pur.pickItemAt(app, row, item);
  const mrp = `#txt-batchLinkID-${row}`;
  await app.assertVisible(mrp, { note: 'M.R.P cell' });
  if (l.mrp !== undefined) {
    await app.press('Control+a', { target: mrp });
    for (const ch of String(l.mrp)) await app.press(ch, { target: mrp, note: `M.R.P ${l.mrp}` });
  }
  await app.press('Enter', { target: mrp, note: l.mrp === undefined ? 'M.R.P as offered' : 'M.R.P: Enter' });
  await app.sleep(1.5);
  await pur.cellAt(app, row, 'quantity', l.qty);
  await app.press('Enter', { target: `#txt-free-${row}`, optional: true, note: 'Free 0' });
  await app.sleep(1);
  await pur.cellAt(app, row, 'salePurchaseRate', l.rate);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  if (l.disc !== undefined) {
    await app.press('Control+a', { target: `#txt-discount1-${row}` });
    await app.fill(`#txt-discount1-${row}`, l.disc, { note: `Disc % ${l.disc}` });
  }
  await app.press('Enter', { target: `#txt-discount1-${row}`, note: 'Disc %: Enter (ends the line)' });
  await app.waitText('M.R.P Details');
  await app.sleep(1);
  if (keepOpen) return;
  await app.press('Enter', { target: '#txtratea', note: 'M.R.P Details: keep the values' });
  for (let i = 0; i < 3; i++) {
    await app.sleep(1);
    await app.press('Enter', { optional: true, ifText: 'M.R.P Details', note: 'M.R.P Details: Enter' });
  }
  await app.sleep(1.5);
}

/** A saved purchase bill from QA_Supplier_Reg (created when missing), Invoice No. `inv`, with the grocery `lines`. */
async function buy(app: App, inv: string, item: string, lines: { mrp: number; qty: number; rate: number }[]): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await pur.billHeader(app, inv);
  for (const [i, l] of lines.entries()) await grocLine(app, i, item, l);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
  await pur.findBill(app, inv);   // asserts the bill is in the Purchase Bill List
  await os.home(app);
}

/** Sale > Bill (Alt+N): party Cash Account when the 'Select Party' window opens, Product `item`: the M.R.P lot window. */
async function saleLotWindow(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.sleep(3);
  if (!app.failed && /Select Party/.test(await windows(app))) await os.pickParty(app, 'Cash Account');
  await app.press('Enter', { target: 'input[id^="txtStore"]', optional: true, note: 'Store: keep the default (when asked)' });
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems', note: `Pick ${item}` });
  await app.waitText('Closing Qty');
  await app.sleep(1.5);
}

/** Rows of the open M.R.P lot window: every row's text. */
async function lotRows(app: App): Promise<string[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length && /Closing Qty/.test((m as HTMLElement).innerText));
    const m = ms[ms.length - 1];
    if (!m) return [];
    const byRow = new Map<string, string[]>();
    m.querySelectorAll('[role="row"][row-index]').forEach((r) => {
      const k = r.getAttribute('row-index') || '';
      byRow.set(k, [...(byRow.get(k) || []), ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()]);
    });
    return [...byRow.values()].map((v) => v.join(' '));
  }).catch(() => []);
}

/** Clean-up: purchase bills `invs` (so the item has no stock), then the item `item` (every step tolerant). */
async function dropData(app: App, invs: string[], item: string): Promise<void> {
  await os.home(app);
  for (const inv of invs) await pur.deleteBill(app, inv);
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', item, { optional: true, note: `Search ${item}` });
  await app.sleep(3);
  const row = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
  await app.click(row, { optional: true, note: `Row ${item}` });
  await app.click(`${row}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Delete' });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, delete' });
  await app.sleep(2);
  await os.home(app);
}

const BARCODE = '99999999999';

test("Purchase Bill: unknown barcode shows '<Barcode> not Found.' and returns focus to the item cell",
  { tag: ['@TC_GRBI_130', '@p2', '@purchase', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_130', createsData: false });
  const inv = invNo('G130');
  let said = '';

  await test.step('Preconditions: QA GST Grocery; Control Room: Barcode Management = Yes (read only); a supplier ledger exists', async () => {
    await app.useCompany('QA GST Grocery');
    await app.assertSetting('Barcode Management = Yes');
    await os.home(app);
  });

  try {
    await test.step('1-2. Open Purchase > Bill and click Create; Select a supplier in Party and press Enter until the cursor is in the item / barcode cell', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party is ${SUPPLIER}` });
      await pur.billHeader(app, inv);
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Item / barcode cell of line 1' });
      await app.sleep(1);
    });

    const toasts = os.watchToasts(app);
    await test.step('3. Type an unknown barcode (e.g. 99999999999) in the item cell and press Enter', async () => {
      for (const ch of BARCODE) await app.press(ch, { note: `Barcode ${BARCODE}` });
      await app.press('Enter');
      await until(app, async () => /not Found/i.test(`${await toasts()} ${await windows(app)}`), 6000);
    });

    await test.step('4. Read the alert text and close it', async () => {
      said = `${await toasts()} | ${await windows(app)}`;
      await app.note(`the app said: ${said.slice(0, 300)}`);
      if (!app.failed) {
        await app.screenshot('TC_GRBI_130');
        expect(said, "Alert '<barcode caption> not Found.' (caption default 'Barcode')").toMatch(/Barcode not Found\./i);
      }
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnYes"]', { optional: true, insideModal: true, note: 'Close the alert' });
      await app.press('Escape', { optional: true, ifText: 'not Found', note: 'Close the alert (Esc)' });
      await app.sleep(1.5);
    });

    await test.step('5. Check where the cursor is', async () => {
      if (app.failed) return;
      const focus = await app.page.evaluate(() => {
        const a = document.activeElement as HTMLElement | null;
        return `${a?.id || ''}|${a?.closest('[col-id]')?.getAttribute('col-id') || ''}|${a?.closest('[row-index]')?.getAttribute('row-index') || ''}`;
      }).catch(() => '');
      await app.note(`focus: ${focus}`);
      expect(focus, 'Focus returns to the item cell of line 1').toMatch(/^txt-itemLinkID-0\||\|itemLinkID\|0$/);
      const item = (await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]').innerText({ timeout: 3000 }).catch(() => '')).trim();
      expect(item === '' || item === BARCODE, 'no row added (line 1 has no item)').toBe(true);
      expect(await app.page.locator('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"][normalize-space(.)!=""]').count(), 'no second line either').toBe(0);
    });

    await test.step('Expected: nothing is saved (Esc, Yes; the invoice is not in the Purchase Bill List)', async () => {
      await pur.leaveBill(app);
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv, { note: `Search ${inv}` });
      await app.sleep(2.5);
      await app.assertNotVisible(pur.billRow(inv), { note: 'the invoice is not in the Purchase Bill List' });
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
    });
  }
});
