// TC_GRBI_049: Disc % pick order and the change-discount popup (Don't Store / Product Special / Agency Discount)   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) clicked "Don't Store" instead of the sheet's 'Product Special' and
// depended on a 5% special discount nobody had set up.
// Sale bill flow as in the passing grocery cases (TC_GRBI_043 / 051 / 057, lib/invoiceTemplateSteps.groceryBill): type
// the item in the Product cell, Enter, M.R.P lot window 'Closing Qty.' Enter, #txt-quantity-0, #txt-salePurchaseRate-0,
// Disc % #txt-discount1-0.
// Test data the script makes itself: a NEW customer per run (QA_Party_GRBI049_<time>, created from Select Party, so no
// other run's special discount is on it). Its 5% special discount for QA_Item_GST12 is stored by the script through the
// same popup ('Product Special', in a first bill closed without saving) because Master > Rate Master > Party wise
// Special Rate was never recorded.
// QUESTION: the agency discount 3% and item master discount 2% of the preconditions are not set by the script (their
// screens were never recorded); with the special discount present 5.00 is first in the pick order anyway.
// QUESTION: step 8 reads the stored discount in 'Party wise Special Rate' (screen never recorded): the spec reads it as
// the Disc % prefilled in a new bill for the same party and item (the special rate is first in the pick order).
// QUESTION: whether 'Product Special' stores at once or only when the bill is saved is not known; the sheet closes the
// bill without saving and then reads the stored value, so the spec does the same.
// Settings: Control Room 'Party Wise Special Discount' = Yes and 'Ask Party in Retail Billing #1' = Ask (put back after).
// Destructive: stores special discounts (5%, then 7%) for the new party; no bill is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA GST Grocery';
const ITEM = 'QA_Item_GST12';
const DISC = '#txt-discount1-0';
const POPUP = (b: string) => `xpath=//ngb-modal-window//button[normalize-space()="${b}"]`;

/** Close the open bill without saving (Esc + Yes) and go home. */
async function closeBill(app: App): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'exit without saving? Yes' });
    await app.sleep(1);
  }
  await os.home(app);
}

/** New Sale Bill (Alt+N) for `party` (created when missing), QA_Item_GST12, M.R.P lot, Qty 1, Rate Enter: cursor on Disc %. */
async function lineToDisc(app: App, party: string, open = true): Promise<void> {
  if (open) await os.newSaleBill(app);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', party, { insideModal: true, note: `Search ${party}` });
  await app.sleep(2.5);
  if (!app.failed && !(await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${party}"]`).count())) {
    await app.note(`TEST DATA: ${party} is missing: creating it`);
    await os.createParty(app, party);
  } else {
    await os.pickParty(app, party);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party ${party}` });
  await app.sleep(3);
  for (const ch of ITEM) await app.press(ch, { note: `Product: type ${ITEM}` });
  await app.sleep(1.5);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ITEM}"]`);
  await app.press('Enter', { note: `Take ${ITEM}` });
  await app.waitText('Closing Qty.');
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the M.R.P lot' });
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '1', { note: 'Qty 1' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', note: 'Rate: keep it' });
  await app.sleep(1.5);
  await app.assertVisible(DISC, { note: 'cursor on Disc %' });
}

/** Type `pct` in Disc % and press Enter. */
async function typeDisc(app: App, pct: number): Promise<void> {
  await app.press('Control+A', { target: DISC });
  for (const ch of String(pct)) await app.press(ch, { target: DISC, note: `Disc % ${pct}` });
  await app.press('Enter', { target: DISC });
  await app.sleep(1.5);
}

test("Disc % pick order and the change-discount popup (Don't Store / Product Special / Agency Discount) → QA GST Grocery, Party Wise Special Discount = Yes → new party with special discount 5% for QA_Item_GST12 → Sale Bill: Disc % 5.00 prefilled → type 7 → popup Don't Store / Product Special / Agency Discount → Product Special → 7% stored as the party special discount",
  { tag: ['@TC_GRBI_049', '@p2', '@sales', '@discount'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_049', createsData: true });
  const party = os.freshName('QA_Party_GRBI049');

  await app.useCompany(CO);
  await app.ensureSetting('Party Wise Special Discount = Yes');
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask');
  // precondition data (sheet): the party's special discount 5% for QA_Item_GST12 - stored through the same popup
  await lineToDisc(app, party);
  await typeDisc(app, 5);
  await app.click(POPUP('Product Special'), { insideModal: true, note: 'TEST DATA: store 5% as the party special discount' });
  await app.sleep(1.5);
  await closeBill(app);

  try {
    await test.step('1. Press Alt+N (or Sale > Bill > Create): a new Sale Bill opens with Party = Cash Account', async () => {
      await os.newSaleBill(app);
      await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Party = Cash Account' });
    });

    await test.step("2-3. Party Name: Space, pick the party, Enter; Product: QA_Item_GST12, Enter; take the M.R.P lot; Qty 1, Enter; Rate Enter", async () => {
      await lineToDisc(app, party, false);   // the bill of step 1, its Select Party already open
    });

    await test.step('4. Read Disc % (do not change yet)', async () => {
      const disc = await app.readValue(DISC, 'disc_prefill', { note: 'Disc % prefilled' });
      if (app.failed) return;
      expect(os.num(disc), 'Disc % 5.00 is prefilled (special rate first, then agency 3, then item 2)').toBe(5);
    });

    await test.step('5-6. Type 7 in Disc % and press Enter; read the popup buttons', async () => {
      await typeDisc(app, 7);
      await app.screenshot('TC_GRBI_049_popup');
      await app.assertVisible(POPUP("Don't Store"), { note: "popup button Don't Store" });
      await app.assertVisible(POPUP('Product Special'), { note: 'popup button Product Special' });
      await app.assertVisible(POPUP('Agency Discount'), { note: 'popup button Agency Discount' });
    });

    await test.step("7. Click 'Product Special'", async () => {
      await app.click(POPUP('Product Special'), { insideModal: true, note: 'Product Special' });
      await app.sleep(1.5);
      await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"7.00")]', { note: 'line Disc % 7.00' });
    });

    await test.step("8. Close the bill with Esc + Yes; open Party wise Special Rate for the party and read the item's discount", async () => {
      await closeBill(app);
      // read through a new bill: the special rate is the first source of the prefilled Disc % (see QUESTION in the header)
      await lineToDisc(app, party);
      const disc = await app.readValue(DISC, 'disc_after', { note: 'Disc % prefilled for the party now' });
      if (!app.failed) expect(os.num(disc), 'Product Special stores 7% as the party special discount').toBe(7);
    });
  } finally {
    await app.cleanup(async () => {
      await closeBill(app);
    });
  }
});
