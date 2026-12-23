// TC_GRBI_180: POS bill ledger is the Default Ledger (Cash) and the Default Store is preselected   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. Company QA Grocery: POS? > Configure 'Default Ledger' = Cash (CR 4098, select#ddl4098) and
// 'Default Store' = Main Store (CR 4099, select#ddl4099) are its baseline (ensured).
// Data notes: 'POS?' = Yes is one-way: the library sets it only in a run allowed to (ALLOW_ONE_WAY_SETTINGS), else
// the test is SKIPPED at that precondition.
// TODO live: the POS screen was never seen; the ledger and store are read from the screen's text and its inputs.
// Destructive: no (nothing is saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ids from '../../lib/invoiceDesignSteps';

const GROCERY = 'QA Grocery';
const ROW0 = '//div[@row-index="0"]';

/** Real WhatsApp / SMS / e-mail is never sent from a test: such requests are aborted while the test runs. */
const SEND = /whatsapp|sendsms|send-sms|smssend|sendmail|send-mail|sendemail|emailsend/i;
const blockSend = (r: import('@playwright/test').Route) => r.abort();
async function blockMessages(app: App): Promise<void> {
  await app.page.route(SEND, blockSend);
}
async function unblockMessages(app: App): Promise<void> {
  await app.page.unroute(SEND, blockSend).catch(() => undefined);
}

/** Type `text` key by key into the grid editor `sel` (the editors take keys, as TC_SALE_314 did live). */
async function typeIn(app: App, sel: string, text: string | number): Promise<void> {
  await app.press('Control+a', { target: sel });
  for (const ch of String(text)) await app.press(ch, { target: sel });
  await app.sleep(0.5);
}

/** Cells of the grid row `idx` outside any window: by col-id AND by header text (an open editor gives its value). */
async function gridRow(app: App, idx = 0): Promise<Record<string, string>> {
  if (app.failed) return {};
  return app.page.evaluate((i) => {
    const heads: Record<string, string> = {};
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (!h.closest('ngb-modal-window')) heads[h.getAttribute('col-id') || ''] = ((h as HTMLElement).innerText || '').trim();
    });
    const out: Record<string, string> = {};
    document.querySelectorAll(`[role=row][row-index="${i}"] [col-id]`).forEach((c) => {
      if (c.closest('ngb-modal-window') || c.closest('.ag-header')) return;
      const id = c.getAttribute('col-id') || '';
      const inp = c.querySelector('input') as HTMLInputElement | null;
      const v = ((inp && inp.value) || (c as HTMLElement).innerText || '').trim();
      if (!v || out[id]) return;
      out[id] = v;
      if (heads[id]) out[heads[id]] = v;
    });
    return out;
  }, idx);
}

// ---- POS (Sale > POS). TODO live: the POS screen was never recorded (POS? = No in every QA company; the library
// turns this one-way setting on only in a run allowed to, else the test is SKIPPED at ensureSetting). Its parts are
// taken from careportal:307770 (Mobile, Name, Date, the category-wise item list on the right, cart Qty / Rate /
// Disc. / Action delete icon, Save) and found by their text, never by a guessed id.

/** Sale > POS: the Point of Sale screen. */
async function openPos(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_pos', { note: 'Sale > POS' });
  await app.waitText('POS');
  await app.sleep(3);
}

/** Pick `item` from the item list on the right of the POS screen. */
async function posPick(app: App, item: string): Promise<void> {
  await app.clickText(item, { note: `Pick ${item} from the item list on the right` });
  await app.sleep(2);
}

/** The cart row of `item` (a grid whose headers have Qty): its cells by header text, plus `_text` (the whole row). */
async function posRow(app: App, item: string): Promise<Record<string, string>> {
  if (app.failed) return {};
  return app.page.evaluate((name) => {
    const rows = [...document.querySelectorAll('[role=row], tr')] as HTMLElement[];
    for (const r of rows) {
      if (!(r.innerText || '').includes(name) || r.closest('ngb-modal-window')) continue;
      const root = r.closest('.ag-root-wrapper, .ag-root, table') as HTMLElement | null;
      if (!root) continue;
      const heads = [...root.querySelectorAll('.ag-header-cell, th')] as HTMLElement[];
      if (!heads.some((h) => /^\s*(qty|quantity)\b/i.test(h.innerText || ''))) continue;   // the cart, not the item list
      const out: Record<string, string> = { _text: (r.innerText || '').replace(/\s+/g, ' ').trim() };
      const val = (c: HTMLElement) => (((c.querySelector('input') as HTMLInputElement | null)?.value) || c.innerText || '').trim();
      if (r.getAttribute('row-index') !== null) {
        const idx = r.getAttribute('row-index');
        heads.forEach((h) => {
          const id = h.getAttribute('col-id');
          const c = id ? root.querySelector(`[role=row][row-index="${idx}"] [col-id="${id}"]`) as HTMLElement | null : null;
          if (c) out[(h.innerText || '').trim()] = val(c);
        });
      } else {
        const cells = [...r.querySelectorAll('td')] as HTMLElement[];
        heads.forEach((h, k) => { if (cells[k]) out[(h.innerText || '').trim()] = val(cells[k]); });
      }
      return out;
    }
    return {};
  }, item);
}

/** A cell of a cart row by its header (first header that matches). */
const cellOf = (row: Record<string, string>, re: RegExp): string => {
  const k = Object.keys(row).find((x) => x !== '_text' && re.test(x));
  return k ? row[k] : '';
};

/** Esc > Yes: close POS without saving. */
async function closePos(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving: Yes (when asked)' });
  await app.sleep(1.5);
  await os.home(app);
}

/** The text of the POS screen now (outside windows). */
async function screenText(app: App): Promise<string> {
  if (app.failed) return '';
  return (await app.page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ');
}

/** Newest Bill No. in Sale > Bill list (lib/invoiceDesignSteps.newestBillNo): a saved POS bill is listed there. */
async function lastBill(app: App): Promise<string> {
  if (app.failed) return '';
  const no = await ids.newestBillNo(app).catch(() => '');
  await app.note(`Newest bill in Sale > Bill list: ${no || '(none)'}`);
  await os.home(app);
  return no;
}

/** Amounts printed after a total word on the screen (Total / Net Amount / Payable / Bill Amount / Grand Total). */
const totalsIn = (text: string): number[] => [...text.matchAll(/(?:total|net\s*amount|payable|bill\s*amount|grand)[^\d-]{0,25}(-?\d[\d,]*\.\d{2})/gi)]
  .map((m) => Number(m[1].replace(/,/g, '')));

/** Values of the visible inputs / selects of the screen (outside windows). */
async function fieldValues(app: App): Promise<string[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => [...document.querySelectorAll('input, select')]
    .filter((e) => (e as HTMLElement).getClientRects().length && !e.closest('ngb-modal-window'))
    .map((e) => (e instanceof HTMLSelectElement ? (e.selectedOptions[0]?.text || '') : (e as HTMLInputElement).value || '').trim())
    .filter(Boolean));
}

test('POS bill ledger is the Default Ledger (Cash) and the Default Store is preselected',
  { tag: ['@TC_GRBI_180', '@p2', '@sales', '@pos'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_180', createsData: false });
  let before = '';
  let shown = '';

  await test.step('Preconditions: QA Grocery; POS? = Yes; POS? > Configure: Default Ledger = Cash (CR 4098), Default Store = Main Store (CR 4099)', async () => {
    await app.useCompany(GROCERY);
    await app.ensureSetting('POS? = Yes');
    await app.ensureSetting('Default Ledger = Cash');
    await app.ensureSetting('Default Store = Main Store');
    before = await lastBill(app);
  });

  await test.step('1. Open Sale > POS', async () => {
    await openPos(app);
    await app.screenshot('TC_GRBI_180_pos');
    if (!app.failed) expect(await app.page.getByText('Select Party').first().isVisible().catch(() => false), 'The POS bill opens without asking for a party').toBe(false);
  });

  await test.step('2. Read the ledger / party shown on the bill', async () => {
    const values = await fieldValues(app);
    shown = `${values.join(' | ')} || ${await screenText(app)}`;
    await app.note(`POS fields: ${values.join(' | ')}`);
    if (!app.failed) expect(shown, 'The POS bill opens on the Cash ledger').toMatch(/\bCash\b/i);
  });

  await test.step('3. Read the store shown', async () => {
    if (!app.failed) expect(shown, 'Store = Main Store (the Default Store)').toMatch(/Main Store/i);
  });

  await test.step('4. Close with Esc > Yes', async () => {
    await closePos(app);
    if (!app.failed) expect(await lastBill(app), 'Nothing is saved').toBe(before);
  });

  await os.home(app);
});
