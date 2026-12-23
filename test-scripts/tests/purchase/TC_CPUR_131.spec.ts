// TC_CPUR_131: Purchase return Bill Details defaults to the party's last purchase bill   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (old AI robot steps, never run: read for the menu path only) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Rewritten 16-Dec-2026: the old AI script only looked for the words 'Bill Details'; this one makes the two bills itself
//   and checks Bill No., Date and Amount against the later bill, and the items offered after Ok.
// Test data made: a fresh supplier QA_Sup_CPUR131_<time> (so that "the last bill of the party" is surely this run's bill)
//   and two purchase bills of it: QA-PB-<time>-A 500.00 (older) then QA-PB-<time>-B 1,000.00 (later), each of
//   QA_Item_Exempt at 50 (om.purchaseBill: 10 and 20 pieces). Both bills are deleted in the clean-up; the supplier stays.
// Data notes: the sheet names QA_Supplier; a fresh supplier of this run is used instead because other runs of the day
//   also bill QA_Supplier and its "last bill" would then not be known. The return itself is left with Esc (nothing saved).
// Live flow (purchase/TC_PUR_020, passed): Return > Create, Start Manual Entry, Enter on the date, the Bill Details opened
//   for the default party closed with x, Party Name + Space -> Select Party -> Enter -> 'Bill Details' ('Returns of Bills').
//   The sheet's step 4 (type a Debit Note number, Enter) comes after the party in the sheet; live the window opens on the
//   party's Enter, so the Debit Note no. is not typed first.
// Company: QA GST Billing General (os.COMPANY).
// Destructive: yes (two bills saved and deleted again).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

// ---------------------------------------------------------------- local helpers
/** Today as dd-mm-yyyy or dd/mm/yyyy. */
function todayRe(): RegExp {
  const [d, m, y] = os.todayDash().split('-');
  return new RegExp(`${d}[-/.]${m}[-/.]${y}`);
}

/** Values of the visible inputs of the top window (the Bill Details window). */
async function windowInputs(app: App): Promise<string[]> {
  return app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    if (!m) return [] as string[];
    return [...m.querySelectorAll('input')].filter((i) => (i as HTMLElement).getClientRects().length).map((i) => (i as HTMLInputElement).value);
  }).catch(() => [] as string[]);
}
// ---------------------------------------------------------------- end of local helpers

test('Purchase return Bill Details defaults to the party\'s last purchase bill → two bills of the party → Return > Create → party → Bill Details: Single → Bill No., Date and Amount of the last bill → Ok lists its items',
  { tag: ['@TC_CPUR_131', '@p2', '@purchase', '@return'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_131', createsData: true });
  const sup = os.freshName('QA_Sup_CPUR131');
  const stamp = Date.now().toString().slice(-7);
  const invA = `QA-PB-${stamp}-A`;
  const invB = `QA-PB-${stamp}-B`;
  const made: string[] = [];

  try {
    await test.step('Data: two purchase bills of the party (older first, then a later one); note the last bill number and amount', async () => {
      await app.useCompany(os.COMPANY);
      await om.purchaseBill(app, sup, invA, 500);
      if (!app.failed) made.push(invA);
      await om.purchaseBill(app, sup, invB, 1000);
      if (!app.failed) made.push(invB);
      await app.note(`Last bill of ${sup}: ${invB}, 1,000.00, today`);
    });

    await test.step("1. Open Purchase > Return; the 'Purchase Return Debit Note List' opens; click Create", async () => {
      await os.home(app);
      await app.openScreen('purchase_return');
      await app.sleep(3);
      await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
      await app.sleep(1.5);
    });

    await test.step('2. Bill Date: today', async () => {
      await app.press('Enter', { note: 'Entry date: today' });
      await app.sleep(2);
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="×"]', { optional: true, insideModal: true, note: 'Close Bill Details opened for the default party' });
      await app.sleep(1);
    });

    await test.step("3-4. Select the party; the 'Bill Details' window opens", async () => {
      await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
      await app.press('Space', { note: 'Open Select Party' });
      await app.waitText('Select Party');
      await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', sup, { insideModal: true, note: `Search ${sup}` });
      await app.sleep(2.5);
      await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${sup}"]`, { insideModal: true });
      await app.press('Enter');
      await app.waitText('Returns of Bills');
      await app.sleep(1.5);
    });

    await test.step('5-6. Return of Bills: Single; read Bill No., Date and Amount', async () => {
      await app.assertValue('#returnOfBill', 'Single', { note: 'Return of Bills: Single' });
      await app.screenshot('TC_CPUR_131_bill_details');
      const billNo = await app.readValue('#txtbillNo', 'billNo', { note: 'Bill No.' });
      const amount = await app.readValue('#txttotaliteminvoice', 'amount', { note: 'Amount' });
      const inputs = await windowInputs(app);
      await app.note(`Bill Details: Bill No. '${billNo}', Amount '${amount}', inputs ${JSON.stringify(inputs)}`);
      if (!app.failed) {
        expect(billNo.trim(), 'Bill No. defaults to the last purchase bill of the party').toBe(invB);
        expect(os.num(amount), "Amount shows that bill's amount").toBe(1000);
        expect(inputs.some((v) => todayRe().test(v)), "Date shows that bill's date (today)").toBe(true);
      }
    });

    await test.step('7. Click Ok and look at the items listed', async () => {
      await app.click('xpath=//ngb-modal-window//button[@id="ok"]', { insideModal: true, note: 'Ok' });
      await app.waitText('Loading Bills');
      await app.sleep(1.5);
      await app.screenshot('TC_CPUR_131_items');
      await app.assertVisible(`xpath=//ngb-modal-window//div[@role="row" and contains(.,"${os.ITEM}")]`, { note: `the item of ${invB} (${os.ITEM}) is listed to tick` });
      await app.assertVisible(`xpath=//ngb-modal-window//div[@role="row" and contains(.,"${os.ITEM}")]//div[@col-id][normalize-space(translate(.," "," "))="20 + 0"]`,
        { note: `qty of ${invB}: 20 + 0 (not the 10 of ${invA})` });
    });

    await test.step('8. Esc without saving', async () => {
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      for (const inv of made.reverse()) {
        const r = await om.deletePurchaseBill(app, inv);
        if (r.stillListed) await app.note(`Clean-up: ${inv} is still listed: ${r.said}`);
      }
      await os.home(app);
    });
  }
});
