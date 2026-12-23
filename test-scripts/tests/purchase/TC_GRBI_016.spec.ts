// TC_GRBI_016: Purchase Qty and Free accept up to 99999.99; Qty default 0.00   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) filled the values programmatically (fill skips the key filter of
// the field) and did not check Free left empty.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual
// Entry -> Invoice No. Enter, Enter -> Product cell (type the item, Enter) -> M.R.P Enter -> #txt-quantity-0 -> #txt-free-0.
// Values are TYPED key by key (as a user does) and read from the box before Enter and from the grid cell after Enter.
// Test data the script makes itself: a NEW Invoice No. per run (QA-G16_<ddHHmmss>); supplier created when missing.
// Not destructive: the bill is closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const MAX = 99999.99;

/** Alt+P -> 'Select Party' -> the supplier (created when missing) -> Enter -> 'Start Manual Entry' when asked. */
async function newPurchase(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
}

/** Line 1 cell `col` (`back`: double-click the cell to edit it again): select all and type `text` key by key; returns
 *  what the box keeps before Enter. */
async function typeIn(app: App, col: 'quantity' | 'free', text: string, back = false): Promise<string> {
  const box = `#txt-${col}-0`;
  if (back) {
    // TODO live: a double-click opens the grid cell's editor again
    await app.dblclick(`xpath=(//div[@row-index="0"]//div[@col-id="${col}"])[1]`, { note: `back to ${col} of line 1` });
    await app.sleep(0.8);
  }
  await app.assertVisible(box, { note: `${col} box is open` });
  await app.press('Control+a', { target: box });
  if (text === '') await app.press('Delete', { target: box, note: `${col}: cleared` });
  for (const ch of text) await app.press(ch, { target: box, note: `${col}: type ${text}` });
  await app.sleep(0.8);
  return app.readValue(box, `${col}_typed`, { note: `${col} box keeps` });
}

/** Enter on the box, then the value the grid cell of line 1 shows. */
async function enterAndRead(app: App, col: 'quantity' | 'free'): Promise<string> {
  await app.press('Enter', { target: `#txt-${col}-0` });
  await app.sleep(1.2);
  return app.readValue(`xpath=(//div[@row-index="0"]//div[@col-id="${col}"])[1]`, `${col}_cell`, { note: `${col} of line 1 after Enter` });
}

test('Purchase Qty and Free accept up to 99999.99; Qty default 0.00',
  { tag: ['@TC_GRBI_016', '@p2', '@purchase', '@grocery', '@quantity'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_016', createsData: false });
  const inv = os.freshName('QA-G16');
  await app.useCompany(CO);

  try {
    await test.step("1-2. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await newPurchase(app);
    });

    await test.step('3. Invoice No. QA-G16, Enter, Enter', async () => {
      await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv} (QA-G16 + run time)` });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2);
    });

    await test.step('4. Product QA_Item_GST12, Enter; M.R.P Enter', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
      for (const ch of ITEM) await app.press(ch, { note: `Product: type ${ITEM}` });
      await app.sleep(2);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ITEM}"]`, { note: `${ITEM} in the item list` });
      await app.press('Enter', { note: `Take ${ITEM}` });
      await app.sleep(2);
      await app.press('Enter', { note: 'M.R.P: as offered' });
      await app.sleep(1.2);
      await app.assertVisible('#txt-quantity-0', { note: 'cursor on Qty' });
    });

    await test.step('5. Look at Qty: it shows 0.00 by default', async () => {
      const qty = await app.readValue('#txt-quantity-0', 'qty_default', { note: 'Qty before typing' });
      if (!app.failed) expect(qty.trim(), 'Qty default is 0.00').toBe('0.00');
    });

    await test.step('6. Qty: select all, type 99999.99, Enter', async () => {
      const typed = await typeIn(app, 'quantity', '99999.99');
      const cell = await enterAndRead(app, 'quantity');
      if (app.failed) return;
      expect(os.num(typed), 'Qty box keeps 99999.99').toBe(MAX);
      expect(os.num(cell), '99999.99 is accepted in Qty').toBe(MAX);
    });

    await test.step('7. Free: type 99999.99, Enter', async () => {
      const typed = await typeIn(app, 'free', '99999.99');
      const cell = await enterAndRead(app, 'free');
      if (app.failed) return;
      expect(os.num(typed), 'Free box keeps 99999.99').toBe(MAX);
      expect(os.num(cell), '99999.99 is accepted in Free').toBe(MAX);
    });

    await test.step('8. Go back to Qty, select all and type 100000, Enter; then do the same in Free', async () => {
      const toasts = os.watchToasts(app);
      const qTyped = await typeIn(app, 'quantity', '100000', true);
      const qCell = await enterAndRead(app, 'quantity');
      const qMsg = `${await toasts()} ${(await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' ')}`.trim();
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Alert: OK (when shown)' });
      const fTyped = await typeIn(app, 'free', '100000', !(await app.page.locator('#txt-free-0').isVisible().catch(() => false)));
      const fCell = await enterAndRead(app, 'free');
      const fMsg = `${await toasts()} ${(await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' ')}`.trim();
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Alert: OK (when shown)' });
      await app.note(`Qty 100000: box "${qTyped}", cell "${qCell}", said "${qMsg}"; Free 100000: box "${fTyped}", cell "${fCell}", said "${fMsg}"`);
      if (app.failed) return;
      expect(os.num(qCell) > MAX && !qMsg, '100000 is not accepted in Qty (not kept / error)').toBe(false);
      expect(os.num(fCell) > MAX && !fMsg, '100000 is not accepted in Free (not kept / error)').toBe(false);
    });

    await test.step('9. Clear Free (empty) and press Enter', async () => {
      await typeIn(app, 'free', '', true);
      const cell = await enterAndRead(app, 'free');
      if (app.failed) return;
      expect(os.num(cell), 'Free can be left empty (0 / blank kept, no error)').toBe(0);
      await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Free")]', { note: 'no message asks for Free' });
    });

    await test.step('10. Close with Esc + Yes (no save)', async () => {
      await app.press('Escape', { optional: true, note: 'Esc' });
      await app.sleep(1);
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
      await app.sleep(1.5);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
