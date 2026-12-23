// TC_CHEM_180: ERP to ERP Order Status lists placed orders from the service   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (the sheet's precondition; business type 5).
// QUESTION: the sheet needs QA Chemist registered for ERP to ERP (mobile + OTP, done once by a person - the script never
// asks for an OTP); without the registration the screen does not open and the case fails at step 1.
// Order Status screen: ErpOrderStatus (route /erpOrderStaus; form fields distCode, fromDate, status, toDate; rows read
// from the external service). Allowed statuses (erp-to-erp-order-analysis.md section 6): Pending / Placed / Invoiced /
// Dispatched / Failed. Orders may or may not exist: an empty list passes, a row with another status fails.
// SAFETY: read-only; every ERPOrderPlace request is stopped by the script and must be none.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ERP to ERP order screen (ErpOrder.component.ts, route /erptoErpOrder; menu Digital > ERP to ERP > Generate ERP to ERP):
// 'Search Product...' (3+ letters, ErpSearchPartyProduct), grid PRODUCT NAME .. QTY. / Action, buttons Add to Cart,
// View Cart, Place Order, Order Status (/erpOrderStaus), Distributor Mapping (/distributorMapping); cart badge
// '<n> item(s) in cart'; empty cart 'Your cart is empty!'. From the code KB (system-kb transaction.md), NOT seen live.
const PRODUCT_SEARCH = 'xpath=(//input[starts-with(@placeholder,"Search Product")])[1]';
const btn = (text: string) => `xpath=(//*[self::button or self::a][normalize-space()="${text}"])[1]`;

/** Every ERP2ERP order post (ERPOrderPlace) is stopped and recorded: no order ever reaches the service. */
async function blockOrderPlace(app: App): Promise<() => string[]> {
  const sent: string[] = [];
  await app.page.route((u) => /erporderplace/i.test(u.href), async (r) => {
    sent.push(`${r.request().method()} ${r.request().url().split('?')[0]}`);
    await r.abort();
  });
  return () => sent;
}

async function erpOrderPage(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/erptoErpOrder', { note: 'Digital > ERP to ERP > Generate ERP to ERP' });
  await app.waitText('ERP Order');
  await app.sleep(3);
}

/** n of '<n> item(s) in cart' (-1 when the badge is not found). */
async function cartCount(app: App): Promise<number> {
  const t = (await app.page.innerText('body').catch(() => '')) || '';
  const m = /(\d+)\s*item\(s\)\s*in\s*cart/i.exec(t);
  await app.note(`cart badge: ${m ? m[0] : '(not found)'}`);
  return m ? Number(m[1]) : -1;
}

/** Type in 'Search Product...' key by key (the search starts on keydown), then Enter. */
async function productSearch(app: App, text: string): Promise<void> {
  if (app.failed) return;
  const box = app.page.locator(PRODUCT_SEARCH).first();
  await box.fill('');
  await box.pressSequentially(text, { delay: 60 });
  await box.press('Enter').catch(() => undefined);
  await app.note(`'Search Product...' = ${text}`);
  await app.sleep(4);
}

/** Header texts of the visible grid (table or ag-Grid). */
async function gridHeads(app: App): Promise<string[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('thead th, .ag-header-cell-text')]
    .filter((e) => (e as HTMLElement).getClientRects().length)
    .map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter((t) => t)).catch(() => []);
}

/** Cell texts of the visible grid rows. */
async function gridRows(app: App): Promise<string[][]> {
  return app.page.evaluate(() => {
    const trs = [...document.querySelectorAll('tbody tr')].filter((r) => (r as HTMLElement).getClientRects().length && r.querySelector('td'));
    const rows = trs.length ? trs.map((r) => [...r.querySelectorAll('td')]) : [...document.querySelectorAll('.ag-center-cols-container .ag-row')].map((r) => [...r.querySelectorAll('.ag-cell')]);
    return rows.map((cs) => cs.map((c) => ((c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()));
  }).catch(() => []);
}

const STATUSES = /^(Pending|Placed|Invoiced|Dispatched|Failed)$/i;

test('ERP to ERP Order Status lists placed orders from the service',
  { tag: ['@TC_CHEM_180', '@p3', '@online_store', '@erp-order'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_180', createsData: false });
  let sent: () => string[] = () => [];
  let toasts: () => Promise<string> = async () => '';

  await test.step('1. Open Digital > ERP to ERP > Generate ERP to ERP', async () => {
    await app.useCompany('QA Chemist');
    sent = await blockOrderPlace(app);
    await erpOrderPage(app);
  });

  await test.step("2. Click 'Order Status'", async () => {
    toasts = os.watchToasts(app);
    await app.click(btn('Order Status'), { note: "'Order Status'" });
  });

  await test.step('3. Wait for the list to load', async () => {
    await app.sleep(6);
    if (app.failed) return;
    expect(app.page.url(), 'the Order Status screen opens').toMatch(/erpOrderStaus|orderstatus/i);
  });

  await test.step('4. Read the column headers and the status of each row', async () => {
    if (app.failed) return;
    const said = await shownErr(app, toasts);
    await app.note(`messages: ${said || '(none)'}`);
    expect(said, 'Order Status screen opens without an error popup').not.toMatch(/error|went wrong|failed to|exception|not found/i);
    const heads = await gridHeads(app);
    await app.note(`columns: ${heads.join(' | ')}`);
    const rows = await gridRows(app);
    await app.screenshot('TC_CHEM_180_status');
    const s = heads.findIndex((h) => /status/i.test(h));
    if (rows.length && !(rows.length === 1 && rows[0].length <= 1)) {
      expect(s, "the list has a 'Status' column").toBeGreaterThanOrEqual(0);
      const bad = rows.map((r) => r[s] ?? '').filter((v) => !STATUSES.test(v));
      expect(bad, 'each listed order has a service status (Pending / Placed / Invoiced / Dispatched / Failed)').toEqual([]);
    } else {
      // no placed orders: an empty list without an error popup (checked above) is the sheet's other pass
      await app.note('no placed orders: an empty list is shown');
    }
  });

  await test.step('5. Press Esc / Back to return to the order page', async () => {
    await app.press('Escape', { note: 'Esc / Back' });
    await app.sleep(1.5);
    await app.click(btn('Back'), { optional: true, unlessText: 'Search Product', note: "'Back' (when Esc did not go back)" });
    await app.sleep(2);
    await app.assertVisible(PRODUCT_SEARCH, { note: 'Back returns to the ERP Order page' });
    if (!app.failed) expect(sent(), 'no order was sent').toEqual([]);
  });

  await os.home(app);
});

/** Toasts and open windows read since step 2. */
async function shownErr(app: App, toasts: () => Promise<string>): Promise<string> {
  const wins = await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => (e as HTMLElement).innerText || '').join(' | ')).catch(() => '');
  return `${await toasts()} ${wins}`.replace(/\s+/g, ' ').trim();
}
