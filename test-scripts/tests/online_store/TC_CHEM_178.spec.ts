// TC_CHEM_178: ERP to ERP: Generate ERP to ERP screen lists products with PTR/MRP, scheme, margin, system and server stock   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (the sheet's precondition; business type 5).
// QUESTION: the sheet needs QA Chemist registered for ERP to ERP (mobile + OTP, done once by a person - the script never
// asks for an OTP) with a mapped distributor and mapped items (MDM id from the ERP2ERP service). The script cannot make
// that data; without it the search finds nothing and the case FAILS at step 5/6.
// Search text: the first 3 letters of QA_OK_ITEM ('QA_'), as the sheet's example.
// SAFETY: Place Order is never clicked, and every ERPOrderPlace request is stopped by the script and must be none.
// The line added to the cart in step 8 is removed again at the end (when the cart window offers a remove control).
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

const COLUMNS = ['PRODUCT NAME', 'DISTRIBUTOR NAME', 'PCK.', 'SYSTEM STOCK', 'SERVER STOCK', 'SCHEME', 'MARGIN', 'PTR/MRP', 'QTY.', 'Action'];
const BUTTONS = ['Add to Cart', 'View Cart', 'Place Order', 'Order Status', 'Distributor Mapping'];
const FIRST_QTY = 'xpath=((//tbody/tr[td])[1]//input[not(@type="checkbox") and not(@type="hidden")] | (//div[contains(@class,"ag-center-cols-container")]//div[@row-index="0"])[1]//input)[1]';
const CART = 'xpath=(//ngb-modal-window[contains(.,"Cart")])[last()]';

test('ERP to ERP: Generate ERP to ERP screen lists products with PTR/MRP, scheme, margin, system and server stock',
  { tag: ['@TC_CHEM_178', '@p2', '@online_store', '@erp-order'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_178', createsData: true });
  let sent: () => string[] = () => [];
  let count0 = -1;
  let product = '';
  let added = false;

  try {
    await test.step('1. Open Digital > ERP to ERP > Generate ERP to ERP (route /erptoErpOrder)', async () => {
      await app.useCompany('QA Chemist');
      sent = await blockOrderPlace(app);
      await erpOrderPage(app);
    });

    await test.step("2. Check that the 'ERP Order -->' page opens and the cart badge reads '0 item(s) in cart' (or the pending cart count)", async () => {
      await app.assertText('ERP Order', { note: "the 'ERP Order -->' page" });
      if (app.failed) return;
      count0 = await cartCount(app);
      expect(count0, "the cart badge '<n> item(s) in cart' is shown").toBeGreaterThanOrEqual(0);
      for (const b of BUTTONS) await app.assertVisible(btn(b), { note: `button '${b}' is present` });
    });

    await test.step("3. Click 'View Cart' with an empty cart and read the message", async () => {
      if (app.failed) return;
      expect(count0, 'the cart is empty before the test (a pending cart hides the empty-cart message)').toBe(0);
      await app.click(btn('View Cart'), { note: "'View Cart'" });
      await app.sleep(2);
      await app.assertText('Your cart is empty!', { note: "empty cart shows 'Your cart is empty!'" });
    });

    await test.step("4. Click 'Back to Order'", async () => {
      await app.click(btn('Back to Order'), { note: "'Back to Order'" });
      await app.sleep(2);
      await app.assertVisible(PRODUCT_SEARCH, { note: 'back on the order page' });
    });

    await test.step("5. In 'Search Product...' type at least 3 letters of a mapped item (for example the first 3 letters of QA_OK_ITEM)", async () => {
      await productSearch(app, 'QA_OK_ITEM'.slice(0, 3));
    });

    await test.step('6. Read the grid column headers', async () => {
      if (app.failed) return;
      const heads = await gridHeads(app);
      await app.note(`grid columns: ${heads.join(' | ')}`);
      const norm = (s: string) => s.toUpperCase().replace(/\s+/g, ' ').trim();
      expect(heads.map(norm), 'Grid columns: PRODUCT NAME, DISTRIBUTOR NAME, PCK., SYSTEM STOCK, SERVER STOCK, SCHEME, MARGIN, PTR/MRP, QTY., Action')
        .toEqual(expect.arrayContaining(COLUMNS.map(norm)));
      const rows = await gridRows(app);
      expect(rows.length, 'the search lists at least one mapped product (precondition: mapped items)').toBeGreaterThan(0);
      product = rows[0][0] ?? '';
      await app.note(`first row: ${rows[0].join(' | ')}`);
    });

    await test.step('7. In QTY. of the first row type 2', async () => {
      await app.fill(FIRST_QTY, '2', { note: 'QTY. of row 1 = 2' });
    });

    await test.step("8. Click 'Add to Cart'", async () => {
      await app.click(btn('Add to Cart'), { note: "'Add to Cart'" });
      added = true;
      await app.sleep(3);
    });

    await test.step('9. Read the cart badge again', async () => {
      if (app.failed) return;
      expect(await cartCount(app), "after Add to Cart the 'item(s) in cart' count goes up by 1").toBe(count0 + 1);
    });

    await test.step("10. Click 'View Cart', look at the row, then close without clicking 'Place Order'", async () => {
      await app.click(btn('View Cart'), { note: "'View Cart'" });
      await app.waitText('Cart Item List');
      if (!app.failed) {
        const cart = app.page.locator(CART).first();
        const text = ((await cart.innerText().catch(() => '')) || (await app.page.innerText('body').catch(() => ''))).replace(/\s+/g, ' ');
        await app.screenshot('TC_CHEM_178_cart');
        expect(text, `the Cart Item List shows the item '${product}'`).toContain(product);
        const qtys = await app.page.locator('xpath=//*[contains(.,"Cart Item List")]//input[not(@type="checkbox") and not(@type="hidden")]')
          .evaluateAll((l) => l.map((e) => (e as HTMLInputElement).value.trim())).catch(() => []);
        await app.note(`cart quantities: ${qtys.join(', ')}`);
        expect(qtys.map(Number), 'the Cart Item List shows the item with qty 2').toContain(2);
      }
      // close without 'Place Order'
      await app.click(btn('Back to Order'), { optional: true, note: "'Back to Order' (closes the cart)" });
      await app.press('Escape', { optional: true });
      if (!app.failed) expect(sent(), 'No order is sent (Place Order not clicked)').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => {
      if (added && product) {
        // take the test line out of the cart again (removeItem), never Place Order
        await app.click(btn('View Cart'), { optional: true });
        await app.sleep(2);
        await app.click(`xpath=(//*[contains(.,"Cart Item List")]//tr[contains(.,"${product}")]//*[self::button or self::a or self::i][contains(@class,"remove") or contains(@class,"delete") or contains(@class,"trash") or @title="Remove" or @title="Delete"])[1]`,
          { optional: true, note: `remove ${product} from the cart` });
        await app.click('xpath=(//ngb-modal-window//button[normalize-space()="Yes" or @id="btnYes"])[last()]', { optional: true, insideModal: true });
        await app.sleep(2);
      }
      await os.home(app);
    });
  }
});
