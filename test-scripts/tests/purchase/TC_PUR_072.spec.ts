// TC_PUR_072: Qty 0 / negative / fractional / 13-digit maxlength   (P2)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill open / party / header / item from lib/purchaseSteps.ts (TC_CPUR_061, live 15-Dec-2026); the Qty
// cell #txt-quantity-0 (sheet); toasts read with os.watchToasts (.notifier__notification, FE_OS specs).
// Company: QA GST Billing General (os.COMPANY) instead of the sheet's QA GST Computer Hardware (no QA purchase data
// recorded there). Test data the script makes itself: a NEW registered supplier (QA_Supp_PUR_072_<time>, test GSTIN).
// Quantities are TYPED key by key (not filled) so the field's maxlength applies as for a person.
// Not destructive: nothing is saved (Esc + Yes); only the supplier master is created.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const QTY = '#txt-quantity-0';
const WARN = /Quantity should be greater than 0!/i;

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

const focusedId = (app: App) => app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '');

/** Qty cell of line 1: select all and type `v` key by key (Enter when `enter`). */
async function typeQty(app: App, v: string, enter = true): Promise<void> {
  if (!(await app.page.locator(QTY).isVisible().catch(() => false))) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: QTY });
  for (const ch of v) await app.press(ch, { target: QTY, note: `Qty ${v}` });
  if (enter) await app.press('Enter', { target: QTY });
  await app.sleep(1.5);
}

/** Qty `v` + Enter is refused: the warning toast, and the cursor stays on Qty. */
async function refused(app: App, v: string): Promise<void> {
  const toasts = os.watchToasts(app);
  await typeQty(app, v);
  for (let t = 0; t < 10 && !WARN.test(await toasts()); t++) await app.sleep(0.5);
  await app.screenshot(`TC_PUR_072_qty_${v.replace(/\W/g, '_')}`);
  expect(await toasts(), `Qty ${v}: warning toast "Quantity should be greater than 0!"`).toMatch(WARN);
  expect(await focusedId(app), `Qty ${v}: the line is not accepted (cursor stays on Qty)`).toBe('txt-quantity-0');
  expect(await app.page.locator('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"][normalize-space()!=""]').count(), `Qty ${v}: no row added`).toBe(0);
}

test('Qty 0 / negative / fractional / 13-digit maxlength → new registered supplier → QA_Item_GST12 → Qty 0, -2, 0.5: "Quantity should be greater than 0!", cursor stays on Qty → Qty 2.5 accepted, Amount = 2.5 x Rate → 13 digits kept, 14th digit not taken → Esc + Yes, nothing saved',
  { tag: ['@TC_PUR_072', '@p2', '@purchase', '@validation'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_072', createsData: true });
  const supplier = os.freshName('QA_Supp_PUR_072');
  const inv = os.freshName('QA072');

  await test.step('1. Log in and open company QA GST Computer Hardware', async () => {
    await app.useCompany(os.COMPANY);   // see the company note at the top
    await td.ensureItem(app, ITEM);
    await newRegisteredSupplier(app, supplier);
  });

  try {
    await test.step('2. Press Alt+P (or Purchase > Bill > Create/F2): a new purchase bill opens with the "Select Party" window', async () => {
      await pur.home(app);
      await app.press('Alt+p', { note: 'Alt+P' });
      await app.waitText('Select Party');
      await app.sleep(2);
    });

    await test.step('3-4. In Select Party pick QA_Supplier and press Enter; in "How would you like to create your purchase bill?" click "Start Manual Entry"', async () => {
      await pur.pickParty(app, supplier);
      await app.assertValue('[formcontrolname="ledgerName"]', supplier);
    });

    await test.step('5. In Invoice No. type QA-072-1, Enter; Enter again for Invoice Date = today', async () => {
      await pur.billHeader(app, inv);     // a new Invoice No. per run
    });

    await test.step('6. In Product (line 1) pick QA_Item_GST12, go to Qty (field id txt-quantity-0), type 0 and press Enter', async () => {
      await pur.pickItemAt(app, 0, ITEM);
      await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true, note: 'Batch: keep (only in a batch-wise company)' });
      await refused(app, '0');
    });

    await test.step('7. Note the toast; then type -2 in Qty and press Enter', async () => {
      await refused(app, '-2');
    });

    await test.step('8. Type 0.5 in Qty and press Enter', async () => {
      await refused(app, '0.5');
    });

    await test.step('9. Type 2.5 in Qty and press Enter and see whether the line moves on to Free / Rate', async () => {
      const toasts = os.watchToasts(app);
      await typeQty(app, '2.5');
      const at = await focusedId(app);
      await app.note(`Qty 2.5: cursor now on #${at}; toasts: ${(await toasts()) || '(none)'}`);
      expect(at, 'Qty 2.5 is accepted: the cursor moves on to Free / Rate').toMatch(/txt-(free|salePurchaseRate)-0/);
      await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: Enter' });
      await app.sleep(1);
      const rate = os.num(await app.page.locator('#txt-salePurchaseRate-0').inputValue().catch(() => ''));
      await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Rate: keep' });
      await app.sleep(1.5);
      await app.press('Escape', { optional: true, ifText: 'Batch Details' });
      expect(rate, 'the line has a rate to multiply').toBeGreaterThan(0);
      const amount = (2.5 * rate).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="DisplayAmount"])[1][contains(.,"${amount}")]`, { note: `Amount = 2.5 x ${rate} = ${amount}` });
    });

    await test.step('10. Type 1234567890123 (13 digits) and then 12345678901234 (14 digits) in Qty; count how many digits the field keeps', async () => {
      await typeQty(app, '1234567890123', false);
      const kept13 = (await app.page.locator(QTY).inputValue().catch(() => '')).replace(/\D/g, '');
      await typeQty(app, '12345678901234', false);
      const kept14 = (await app.page.locator(QTY).inputValue().catch(() => '')).replace(/\D/g, '');
      await app.note(`Qty field keeps ${kept13.length} of 13 digits and ${kept14.length} of 14 digits`);
      await app.screenshot('TC_PUR_072_maxlength');
      expect(kept13, 'the 13-digit quantity is kept (maxlength 13)').toBe('1234567890123');
      expect(kept14.length, 'a 14th digit is not taken').toBeLessThanOrEqual(13);
    });
  } finally {
    await test.step('11. Press Esc and answer Yes to close without saving', async () => {
      await app.cleanup(async () => {
        await pur.leaveBill(app);
      });
      if (app.failed) return;
      // expected: no bill is saved
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { optional: true, note: `Search ${inv}` });
      await app.sleep(2.5);
      expect(await app.page.locator(pur.billRow(inv)).count(), 'no bill is saved').toBe(0);
      await os.home(app);
    });
  }
});
