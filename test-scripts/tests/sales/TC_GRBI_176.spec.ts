// TC_GRBI_176: POS? = Yes in Control Room opens the POS billing screen with the POS configuration rows   (P1)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none (settings only), in QA Grocery and then QA Billing General.
// Data notes: 'POS?' is a one-way setting (it converts the company's data): the library changes it only in a run
// allowed to (ALLOW_ONE_WAY_SETTINGS), else the test is SKIPPED at the ensureSetting of step 2 - the change itself is
// made through the library (so the guard applies) and the Control Room screen is then read as the sheet says
// (Settings > Control Room > Configure, search 'POS', the POS? row's Configure window; lib/crUi.ts, live 14-Dec-2026).
// QUESTION: the sheet's step 8 puts POS? back to No, but the library treats POS? as one-way ("cannot be turned back
// once changed"); the put-back is asked of the library (undoSettings) and its answer is logged.
// QUESTION: the sheet lists 'Billing Unit'; the Control Room baseline of QA Grocery names that row 'Multi unit in POS'
// (select#ddl4366). The sheet's label is asserted.
// Destructive: turns POS? on in two QA companies (see the QUESTIONs).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ids from '../../lib/invoiceDesignSteps';
import * as crUi from '../../lib/crUi';
import * as cr from '../../lib/controlRoom';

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

const POS_ROWS = ['Pick item from barcode', 'Pick batch from barcode', 'Pick rate from barcode', 'Default Qty', 'Default Ledger',
  'Default Store', 'Billing type', 'Default message', 'Default Screen', 'Billing Unit'];
const POS_CONFIGURE = 'xpath=(//div[contains(@class,"row")][./div[normalize-space()="POS?"]]//button[normalize-space()="Configure"])[1]';

test('POS? = Yes in Control Room opens the POS billing screen with the POS configuration rows',
  { tag: ['@TC_GRBI_176', '@p1', '@sales', '@pos', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_176', createsData: true });
  const was: Record<string, string> = {};   // POS? of each company before the test

  /** Sheet steps 1-6 in one company. */
  const run = async (company: string, prefix: string) => {
    await test.step(`${prefix}1. Open Settings > Control Room > Configure`, async () => {
      await app.useCompany(company);
      await crUi.openControlRoom(app);
    });
    await test.step(`${prefix}2. Search 'POS' and set 'POS?' = Yes`, async () => {
      await app.press('Escape', { note: 'leave the Control Room: the one-way change goes through the library guard' });
      await os.home(app);
      if (!app.failed) was[company] = (await cr.readSetting(app.page, 'POS?').catch(() => ({ value: '' }))).value;
      await app.note(`${company}: POS? was ${was[company] || '(not read)'}`);
      await app.ensureSetting('POS? = Yes');
      await crUi.openControlRoom(app);
      await crUi.search(app, 'POS');
      if (!app.failed) expect(await crUi.shown(app.page, 'select#ddl4093'), "'POS?' = Yes").toBe('Yes');
    });
    await test.step(`${prefix}3. Click Configure on the POS? row and read the list of rows in the configuration window`, async () => {
      await app.click(POS_CONFIGURE, { note: 'Configure on the POS? row' });
      await app.sleep(2);
      const win = app.failed ? '' : (await app.page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')).replace(/\s+/g, ' ');
      await app.note(`${company}: POS? configuration window: ${win.slice(0, 800)}`);
      await app.screenshot(`TC_GRBI_176_${company.replace(/\s+/g, '_')}_config`);
      if (app.failed) return;
      const missing = POS_ROWS.filter((r) => !win.toLowerCase().includes(r.toLowerCase()));
      expect(missing, 'The POS? configuration lists: Pick item from barcode, Pick batch from barcode, Pick rate from barcode, Default Qty, Default Ledger, Default Store, Billing type, Default message, Default Screen, Billing Unit').toEqual([]);
    });
    await test.step(`${prefix}4. Press Esc to close the window`, async () => {
      await app.press('Escape', { note: 'Close the configuration window' });
      await app.sleep(1.5);
    });
    await test.step(`${prefix}5. Click Save and refresh the browser`, async () => {
      await app.press('Escape', { note: 'Leave the Control Room' });
      await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "nothing changed on this screen: Don't Save (when asked)" });
      await app.sleep(2);
      await app.reload();
    });
    await test.step(`${prefix}6. Open Sale > POS`, async () => {
      await openPos(app);
      await app.screenshot(`TC_GRBI_176_${company.replace(/\s+/g, '_')}_pos`);
      // the POS billing screen (pos-Bill): Mobile, Name and Date fields and the item list (careportal:307770)
      const text = await screenText(app);
      if (!app.failed) expect(text, `After saving, Sale > POS opens the POS billing screen in ${company}`).toMatch(/Mobile[\s\S]*Name/i);
      await closePos(app);
    });
  };

  await run(GROCERY, '');
  await run('QA Billing General', '7/');   // 7. Repeat steps 1-6 in QA Billing General

  await app.cleanup(async () => {
    await test.step('8. Put POS? back to No if it was No', async () => {
      for (const [company, value] of Object.entries(was)) {
        if (value !== 'No') continue;
        await app.useCompany(company, { noBaseline: true });
        await app.setSetting('POS? = No', { note: `${company}: POS? back to No` });
      }
      await os.home(app);
    });
  });
});
