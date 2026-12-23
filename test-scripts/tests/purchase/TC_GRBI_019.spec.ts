// TC_GRBI_019: Duplicate supplier Invoice No. is refused on Kirana purchase bill (max 16 chars)   (P1)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) used the fixed number INV-1001, which an earlier run may have left.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual
// Entry -> Invoice No. Enter, Enter -> Product cell (type the item, Enter) -> M.R.P -> #txt-quantity-0 -> Free -> Rate -> Disc %
// -> 'M.R.P Details' window (Enter accepts). Save / list / delete: lib/purchaseSteps (savePurchaseBill, findBill, deleteBill).
// Duplicate message seen on screen (knowledge/purchase.yaml, TC_CPUR_004): '<no.>Already Exists ForPurchaseBill' on Enter in
// Invoice No.; the spec accepts it at Invoice No. or at save, as the sheet says.
// Test data the script makes itself: the first bill's Invoice No. is NEW per run (INV-<ddHHmmss>, in place of the sheet's
// INV-1001, which earlier runs may have used); supplier created when missing.
// Destructive: saves one purchase bill; it is deleted at the end (sheet step 9).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const LONG = 'ABCDEFGHIJ1234567';      // 17 characters
const DUPLICATE = /already exist|duplicate/i;

/** Alt+P -> 'Select Party' -> the supplier (created when missing) -> Enter -> 'Start Manual Entry' when asked. */
async function newPurchase(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
}

/** Number cell `col` of line 1 (#txt-<col>-0): select all, type the keys, Enter. */
async function cell(app: App, col: string, value: string | number): Promise<void> {
  const box = `#txt-${col}-0`;
  await app.press('Control+a', { target: box });
  for (const ch of String(value)) await app.press(ch, { target: box, note: `${col} = ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.2);
}

/** Line 1: QA_Item_GST12, M.R.P Enter, Qty 1, Free Enter, Rate 80, Disc % Enter, M.R.P Details accepted. */
async function itemLine(app: App): Promise<void> {
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
  for (const ch of ITEM) await app.press(ch, { note: `Product: type ${ITEM}` });
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ITEM}"]`, { note: `${ITEM} in the item list` });
  await app.press('Enter', { note: `Take ${ITEM}` });
  await app.sleep(2);
  await app.press('Enter', { note: 'M.R.P: as offered' });
  await app.sleep(1.2);
  await cell(app, 'quantity', 1);
  await app.press('Enter', { target: '#txt-free-0', note: 'Free: Enter' });
  await app.sleep(1);
  await cell(app, 'salePurchaseRate', 80);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { note: 'Disc %: Enter' });
  await app.waitText('M.R.P Details', { note: "'M.R.P Details' window" });
  await app.sleep(1.5);
  for (let i = 0; i < 4; i++) await app.press('Enter', { optional: true, ifText: 'M.R.P Details', note: 'M.R.P Details: Enter (accept)' });
  await app.sleep(1.5);
}

/** What the app says from now on: toasts, open windows and red field messages. */
function listen(app: App): () => Promise<string> {
  const toasts = os.watchToasts(app);
  return async () => {
    const page = app.page;
    const wins = await page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[]);
    const errs = await page.locator('.text-danger:visible, .invalid-feedback:visible, .error-msg:visible').allInnerTexts().catch(() => [] as string[]);
    const said = [await toasts(), ...wins, ...errs].map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ');
    await app.note(`App said: ${said || '(nothing)'}`);
    return said;
  };
}

test('Duplicate supplier Invoice No. is refused on Kirana purchase bill (max 16 chars)',
  { tag: ['@TC_GRBI_019', '@p1', '@purchase', '@grocery', '@invoice-no'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_019', createsData: true });
  const inv = `INV-${os.freshName('x').slice(2)}`;     // INV-<ddHHmmss>: 12 characters
  let duplicate = '';
  await app.useCompany(CO);

  try {
    await test.step("1-2. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await newPurchase(app);
    });

    await test.step('3. Invoice No.: INV-1001, Enter, Enter; Product QA_Item_GST12, Qty 1, Rate 80, Enter to the end; F10 / End: the first bill saves', async () => {
      await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv} (stands in for INV-1001)` });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2);
      await itemLine(app);
      await pur.savePurchaseBill(app);
      await pur.findBill(app, inv);        // the first bill is in the list: it saved
    });

    await test.step("4. Press Alt+P again, pick QA_Supplier_Reg, Start Manual Entry", async () => {
      await newPurchase(app);
    });

    await test.step('5. Invoice No.: type INV-1001, Enter; read any message', async () => {
      const said = listen(app);
      await app.fill('input[id^="txtentryNo"]', inv, { note: `the same Invoice No. ${inv}` });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(2.5);
      duplicate = await said();
    });

    await test.step('6. If no message yet, add the same item line and press F10 / End; read the message', async () => {
      if (DUPLICATE.test(duplicate) || app.failed) return;
      const said = listen(app);
      await app.press('Enter', { optional: true, note: 'Invoice Date: today' });
      await app.sleep(2);
      await itemLine(app);
      await app.click('button[id^="btnSave"] >> visible=true', { note: 'F10 / End Save' });
      await app.sleep(2.5);
      await pur.gstSummarySave(app);
      await pur.enterOnBillValue(app);
      await app.sleep(2.5);
      duplicate = await said();
    });

    await test.step('7. Clear Invoice No. and type 17 characters ABCDEFGHIJ1234567; read what the field keeps', async () => {
      if (!app.failed) expect(duplicate, 'the second bill with the same supplier and Invoice No. is refused (duplicate message at Invoice No. or at save)').toMatch(DUPLICATE);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'Alert: OK (when shown)' });
      await app.click('input[id^="txtentryNo"]', { note: 'Invoice No.' });
      await app.press('Control+a', { target: 'input[id^="txtentryNo"]' });
      await app.press('Delete', { target: 'input[id^="txtentryNo"]', note: 'clear Invoice No.' });
      for (const ch of LONG) await app.press(ch, { target: 'input[id^="txtentryNo"]', note: `type ${LONG}` });
      await app.sleep(1);
      const kept = await app.readValue('input[id^="txtentryNo"]', 'inv_kept', { note: 'what Invoice No. keeps' });
      if (!app.failed) expect(kept, 'Invoice No. keeps at most 16 characters (ABCDEFGHIJ123456)').toBe(LONG.slice(0, 16));
    });

    await test.step('8. Close with Esc + Yes', async () => {
      for (let i = 0; i < 2; i++) {
        await app.press('Escape', { optional: true, note: 'Esc' });
        await app.sleep(1);
        await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
        await app.sleep(1.5);
      }
      await os.home(app);
      // expected: only one bill with this Invoice No. in the Purchase > Bill list
      await pur.findBill(app, inv);
      const rows = await app.page.evaluate((no) => {
        const seen = new Set<string>();
        document.querySelectorAll('[role=row][row-index]').forEach((r) => {
          const c = r.querySelector('[col-id="partyBillNo"]') as HTMLElement | null;
          if (c && (c.innerText || '').trim() === no) seen.add(r.getAttribute('row-index') || '');
        });
        return seen.size;
      }, inv).catch(() => -1);
      if (!app.failed) expect(rows, `only one bill with Invoice No. ${inv} is in the Purchase > Bill list`).toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('9. Afterwards delete the saved bill (Purchase > Bill list > row Action > Delete > Yes)', async () => {
        await pur.deleteBill(app, inv);   // every step optional
        await pur.deleteBill(app, inv);   // a second bill with the same number, when a defect let it save
        await os.home(app);
      });
    });
  }
});
