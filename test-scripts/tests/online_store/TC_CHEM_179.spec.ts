// TC_CHEM_179: ERP to ERP: Place Order without distributor mapping is not possible   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (the sheet's precondition; business type 5).
// QUESTION: the sheet needs QA Chemist registered for ERP to ERP (mobile + OTP, done once by a person - the script never
// asks for an OTP); without the registration the screen does not open and the case fails at step 1.
// Test data the script makes itself, so they are surely NOT mapped: a NEW item QA_UNMAPPED_ITEM_<time> (no MDM id) and a
// NEW supplier QA_Supplier_Reg_<time> (no distributor code; created from Purchase > Bill > Select Party, bill not saved).
// QUESTION: 'cannot reach the cart as an orderable line' is checked as: not in the search, or no distributor on its row,
// and, if it was added, it is not a cart line; the exact blocking point is UNVERIFIED in code (case ref).
// Distributor Mapping: the supplier must be listed under the not-mapped filter (mapStatus); no Map / Unmap toggle is touched.
// SAFETY: Place Order is never clicked and every ERPOrderPlace request is stopped by the script and must be none.
// Destructive: creates one item and one supplier ledger in QA Chemist (kept: unique names).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as data from '../../lib/testData';
import * as pur from '../../lib/purchaseSteps';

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

const MAP_STATUS = 'xpath=(//select[@formcontrolname="mapStatus" or @id="mapStatus" or @name="mapStatus"])[1]';
const MAP_SEARCH = 'xpath=(//input[contains(translate(@placeholder,"SEARCH","search"),"search")][not(@type="hidden")])[1]';

test('ERP to ERP: Place Order without distributor mapping is not possible',
  { tag: ['@TC_CHEM_179', '@p3', '@online_store', '@erp-order'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_179', createsData: true });
  const item = os.freshName('QA_UNMAPPED_ITEM');
  const supplier = os.freshName('QA_Supplier_Reg');
  let sent: () => string[] = () => [];
  let listed = false;
  let addedOrderable = false;

  try {
    await test.step('Precondition: QA_UNMAPPED_ITEM has no MDM id; QA_Supplier_Reg has no distributor code (both made new)', async () => {
      await app.useCompany('QA Chemist');
      await data.ensureItem(app, item);
      await pur.newPurchaseBill(app);
      await data.pickOrCreateSupplier(app, supplier);
      await pur.leaveBill(app);   // the bill is not saved: only the supplier ledger is kept
    });

    await test.step('1. Open Digital > ERP to ERP > Generate ERP to ERP', async () => {
      sent = await blockOrderPlace(app);
      await erpOrderPage(app);
    });

    await test.step("2. In 'Search Product...' type the first 3+ letters of QA_UNMAPPED_ITEM", async () => {
      await productSearch(app, item);
    });

    await test.step('3. Look whether the item is listed and whether a DISTRIBUTOR NAME is shown for it', async () => {
      if (app.failed) return;
      const heads = (await gridHeads(app)).map((h) => h.toUpperCase());
      const rows = (await gridRows(app)).filter((r) => r.some((c) => c.includes(item)));
      listed = rows.length > 0;
      const d = heads.indexOf('DISTRIBUTOR NAME');
      const dist = listed && d >= 0 ? rows[0][d] ?? '' : '';
      await app.note(`${item}: listed=${listed}; DISTRIBUTOR NAME='${dist}'`);
      await app.screenshot('TC_CHEM_179_search');
      expect(!listed || dist === '', 'an unmapped item is not offered for ordering (no row from the service, or no distributor against it)').toBe(true);
    });

    await test.step("4. If listed, type 1 in QTY. and click 'Add to Cart'", async () => {
      if (app.failed || !listed) return;
      await app.fill(`xpath=(//tbody/tr[contains(.,"${item}")]//input[not(@type="checkbox") and not(@type="hidden")])[1]`, '1', { note: 'QTY. 1' });
      await app.click(btn('Add to Cart'), { note: "'Add to Cart'" });
      await app.sleep(3);
    });

    await test.step("5. Click 'View Cart' and look at the 'Select Distributor' drop-down", async () => {
      await app.click(btn('View Cart'), { note: "'View Cart'" });
      await app.sleep(2);
      if (app.failed) return;
      const cart = (await app.page.innerText('body').catch(() => '')) || '';
      addedOrderable = new RegExp(`Cart Item List[\\s\\S]*${item}`).test(cart);
      expect(addedOrderable, `${item} cannot reach the cart as an orderable line`).toBe(false);
      const pick = app.page.locator('xpath=(//*[contains(normalize-space(.),"Select Distributor")]/following::mat-select[1] | //mat-select[contains(.,"Select Distributor")] | //*[contains(normalize-space(.),"Select Distributor")]/following::select[1])[1]').first();
      if (await pick.isVisible().catch(() => false)) {
        const native = await pick.evaluate((e) => e.tagName === 'SELECT').catch(() => false);
        let opts: string[] = [];
        if (native) {
          opts = await pick.evaluate((s) => [...(s as HTMLSelectElement).options].map((o) => o.text.trim()));
        } else {
          await pick.click();
          await app.sleep(1.5);
          opts = await app.page.locator('mat-option').allInnerTexts().catch(() => [] as string[]);
        }
        await app.note(`'Select Distributor' offers: ${opts.join(' | ') || '(nothing)'}`);
        await app.page.keyboard.press('Escape').catch(() => undefined);
        expect(opts.some((o) => o.includes(supplier)), `${supplier} (no distributor code) is not offered in 'Select Distributor'`).toBe(false);
      } else {
        await app.note("'Select Distributor' is not shown (empty cart): the supplier cannot be chosen");
        await app.assertNoText(supplier, { note: `${supplier} is not offered in the cart` });
      }
      await app.click(btn('Back to Order'), { optional: true, note: "'Back to Order'" });
      await app.sleep(1.5);
    });

    await test.step("6. Click 'Distributor Mapping' and check QA_Supplier_Reg is shown as not mapped", async () => {
      await app.click(btn('Distributor Mapping'), { note: "'Distributor Mapping'" });
      await app.sleep(3);
      if (app.failed) return;
      expect(app.page.url(), 'the Distributor Mapping screen').toMatch(/distributorMapping/i);
      const opt = await app.page.locator(MAP_STATUS).first().evaluate((s) =>
        [...(s as HTMLSelectElement).options].map((o) => o.text.trim()).find((t) => /un-?mapped|not mapped/i.test(t)) ?? '').catch(() => '');
      expect(opt, 'the mapping filter offers the not-mapped list').not.toBe('');
      await app.select(MAP_STATUS, opt, { note: `filter = ${opt}` });
      await app.sleep(2);
      await app.fill(MAP_SEARCH, supplier, { note: `search ${supplier}` });
      await app.sleep(3);
      await app.screenshot('TC_CHEM_179_dist_mapping');
      await app.assertVisible(`xpath=//*[normalize-space(text())="${supplier}"]`, { note: `${supplier} is listed as not mapped` });
    });

    await test.step("7. Close the screen with Esc / Back without clicking 'Place Order'", async () => {
      await os.home(app);
      if (!app.failed) expect(sent(), 'Place Order cannot be completed: no order is sent (no ERPOrderPlace request)').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => { await os.home(app); });
  }
});
