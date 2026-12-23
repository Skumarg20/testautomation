// TC_GRBI_060: CR 163 = Yes indicates a row whose sale rate is below purchase rate or above M.R.P   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) used a broken setting label ('MRP) = Yes') and asserted nothing.
// Sale bill flow as in the passing grocery cases (lib/invoiceTemplateSteps.groceryBill): type the item in the Product
// cell, Enter, M.R.P lot window 'Closing Qty.' Enter, #txt-quantity-<n>, #txt-salePurchaseRate-<n>.
// Test data: QA_Item_GST12 (created by lib/testData.ensureItem when missing). The sheet's P.Rate 40.00 / M.R.P 50.00 are
// not forced: the M.R.P is READ in the lot window (header 'M.R.P'), the purchase rate too when that window has a
// purchase-rate column (TODO live); else the sheet's 40.00 is used. The rates typed are derived from them:
// below = P.Rate - 5 (sheet 35), above = M.R.P + 5 (sheet 55), in range = the middle (sheet: 'between 40 and 50').
// QUESTION: 'CR 4124 = 3' (precondition) has no label in config/control_room.json: it is not set by the script.
// QUESTION: no KB source says how the CR 163 indication looks (refs: UNVERIFIED). A row is 'flagged' when the app shows a
// message / alert while that row is entered, or the row's colours differ from the in-range row's. The kind is noted.
// Settings: Control Room 'Indicate if (Sales Rates < Purchase Rates) or (Sales Rate > MRP)' = Yes, then No (step 10);
// it is set raw (lib/controlRoom) and put back per company in a finally, because the fixture puts back only one
// value per label and this case changes the setting in two companies.
// Not destructive: no bill is saved (Esc + Yes).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import * as bs from '../../lib/barcodeSteps';
import * as cr from '../../lib/controlRoom';

const COMPANIES = ['QA GST Grocery', 'QA Billing General'];   // the sheet: QA GST Grocery, repeat in QA Billing General
const CR163 = 'Indicate if (Sales Rates < Purchase Rates) or (Sales Rate > MRP)';
const ITEM = 'QA_Item_GST12';
const SHEET_PRATE = 40;

type Row = { rate: number; said: string; look: string };

/** A value of row 0 of the open lot window, by its header text. */
async function lotValue(app: App, header: RegExp): Promise<string> {
  return String(await app.page.evaluate((src) => {
    const re = new RegExp(src, 'i');
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    const h = [...(m?.querySelectorAll('.ag-header-cell[col-id]') ?? [])].find((e) => re.test(((e as HTMLElement).innerText || '').trim()));
    const c = h ? m?.querySelector(`[role=row][row-index="0"] [col-id="${h.getAttribute('col-id')}"]`) as HTMLElement | null : null;
    return c ? c.innerText.trim() : '';
  }, header.source).catch(() => ''));
}

/** Colours of bill row `i` (row and its cells), to compare rows. */
async function rowLook(app: App, i: number): Promise<string> {
  return String(await app.page.evaluate((n) => {
    const els = [...document.querySelectorAll(`[role=row][row-index="${n}"]`)].filter((r) => !r.closest('ngb-modal-window'));
    const css = (e: Element) => { const s = getComputedStyle(e); return `${s.backgroundColor}/${s.color}`; };
    return els.map((r) => [css(r), ...[...r.querySelectorAll('[col-id]')].map((c) => `${c.getAttribute('col-id')}:${css(c)}:${c.className.split(/\s+/).filter((k) => /red|danger|warn|highlight|error|alert/i.test(k)).join('.')}`)].join(',')).join('|');
  }, i).catch(() => ''));
}

/** New Sale Bill (Alt+N) on Cash Account; three rows of the item at the rates; for each row what the app said and its look. */
async function threeRows(app: App, rates: (mrp: number, prate: number) => number[]): Promise<{ mrp: number; prate: number; rows: Row[] }> {
  await os.newSaleBill(app);
  await os.pickParty(app, 'Cash Account');
  await app.sleep(2);
  let mrp = 0;
  let prate = SHEET_PRATE;
  const rows: Row[] = [];
  for (let i = 0; i < 3 && !app.failed; i++) {
    for (const ch of ITEM) await app.press(ch, { note: `Row ${i + 1}: Product ${ITEM}` });
    await app.sleep(1.5);
    await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ITEM}"]`);
    await app.press('Enter');
    await app.waitText('Closing Qty.');
    await app.sleep(2);
    if (i === 0) {
      mrp = os.num(await lotValue(app, /^M\.?\s*R\.?\s*P/));
      const p = os.num(await lotValue(app, /^(P\.?\s*Rate|Pur(chase)?\.?\s*Rate)/));
      if (p > 0) prate = p;
      await app.note(`Lot window: M.R.P ${mrp}, purchase rate ${p > 0 ? p : `not shown (sheet ${SHEET_PRATE})`}`);
    }
    const rate = rates(mrp, prate)[i];
    await app.press('Enter', { note: 'Take the M.R.P lot' });
    await app.sleep(2);
    await app.press('Control+A', { target: `#txt-quantity-${i}` });
    await app.fill(`#txt-quantity-${i}`, '1', { note: 'Qty 1' });
    await app.press('Enter', { target: `#txt-quantity-${i}` });
    await app.sleep(1);
    const since = await bs.mark(app);
    await app.press('Control+A', { target: `#txt-salePurchaseRate-${i}` });
    await app.fill(`#txt-salePurchaseRate-${i}`, String(rate), { note: `Rate ${rate}` });
    await app.press('Enter', { target: `#txt-salePurchaseRate-${i}` });
    await app.sleep(2);
    const said = await bs.said(app, since);
    // an alert that waits for OK is closed so the next row can be typed
    if (said) await bs.okAlert(app);
    rows.push({ rate, said, look: '' });
  }
  for (const [i, r] of rows.entries()) r.look = await rowLook(app, i);
  return { mrp, prate, rows };
}

/** Esc + Yes until the bill is closed without saving. */
async function closeBill(app: App): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'exit without saving? Yes' });
    await app.sleep(1);
  }
  await os.home(app);
}

const flagged = (r: Row, ok: Row) => !!r.said.trim() || r.look !== ok.look;

test('CR 163 = Yes indicates a row whose sale rate is below purchase rate or above M.R.P → QA GST Grocery (then QA Billing General) → CR 163 = Yes → Sale Bill: QA_Item_GST12 at a rate below P.Rate and at a rate above M.R.P → both rows flagged, a row in range not → CR 163 = No → neither flagged → no bill saved',
  { tag: ['@TC_GRBI_060', '@p3', '@sales', '@mrp'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_060', createsData: false });
  // rows: [below P.Rate, above M.R.P, in range]
  const rates = (mrp: number, prate: number) => [prate - 5, mrp + 5, Math.round(((prate + mrp) / 2) * 100) / 100];

  for (const co of COMPANIES) {
    let was = '';
    try {
      await test.step(`1. Log in and open the company (${co})`, async () => {
        await app.useCompany(co);
        await td.ensureItem(app, ITEM);
        was = String((await cr.readSetting(app.page, CR163)).value ?? '');
        await app.note(`${co}: ${CR163} was "${was}"`);
      });

      await test.step("2-3. On the Dashboard click the Settings (gear) icon; Control Room > Configure; search 'Indicate if' and set the row to Yes; Save; close Control Room", async () => {
        const r = await cr.setSetting(app.page, CR163, 'Yes');
        await app.note(`${CR163}: ${r.changed ? `${r.from} -> ${r.value}` : `already ${r.value}`}`);
        expect(String(r.value), 'CR 163 = Yes').toMatch(/^Yes$/i);
      });

      await test.step('4-8. Open Sale > Bill, Alt+N; Party Cash Account; Row 1 Rate below P.Rate; Row 2 Rate above M.R.P; (Row 3 in range); look at the rows', async () => {
        const got = await threeRows(app, rates);
        await app.screenshot(`TC_GRBI_060_yes_${co.replace(/\W+/g, '_')}`);
        if (app.failed) return;
        const [below, above, ok] = got.rows;
        await app.note(`${co} CR 163 = Yes: M.R.P ${got.mrp}, P.Rate ${got.prate}; ` + got.rows.map((r) => `rate ${r.rate}: said "${r.said}" look ${r.look.slice(0, 120)}`).join(' || '));
        expect.soft(got.mrp, 'the M.R.P of the lot is read').toBeGreaterThan(got.prate);
        expect.soft(flagged(below, ok), `With CR 163 = Yes the row at ${below.rate} (below P.Rate ${got.prate}) is flagged`).toBe(true);
        expect.soft(flagged(above, ok), `With CR 163 = Yes the row at ${above.rate} (above M.R.P ${got.mrp}) is flagged`).toBe(true);
        expect.soft(ok.said.trim(), `A row with Rate ${ok.rate} (between P.Rate and M.R.P) is not flagged`).toBe('');
      });

      await test.step('9. Close the bill with Esc and answer Yes to exit without saving', async () => {
        await closeBill(app);
      });

      await test.step('10. Set CR 163 = No and repeat the two rows', async () => {
        const r = await cr.setSetting(app.page, CR163, 'No');
        expect(String(r.value), 'CR 163 = No').toMatch(/^No$/i);
        const got = await threeRows(app, rates);
        await app.screenshot(`TC_GRBI_060_no_${co.replace(/\W+/g, '_')}`);
        await closeBill(app);
        if (app.failed) return;
        const [below, above, ok] = got.rows;
        await app.note(`${co} CR 163 = No: ` + got.rows.map((r) => `rate ${r.rate}: said "${r.said}"`).join(' || '));
        expect.soft(flagged(below, ok), `With CR 163 = No the row at ${below.rate} is not flagged`).toBe(false);
        expect.soft(flagged(above, ok), `With CR 163 = No the row at ${above.rate} is not flagged`).toBe(false);
      });
    } finally {
      await app.cleanup(async () => {
        await closeBill(app);   // 'No bill is saved'
        if (was) {
          try {
            await cr.setSetting(app.page, CR163, was);
            await app.note(`${co}: ${CR163} put back to "${was}"`);
          } catch (e) {
            await app.note(`${co}: could NOT put back ${CR163} = ${was}: ${String(e).slice(0, 160)}`);
          }
        }
      });
    }
  }
  expect(test.info().errors, 'CR 163 indication as the sheet (see the notes for the kind of indication)').toHaveLength(0);
});
