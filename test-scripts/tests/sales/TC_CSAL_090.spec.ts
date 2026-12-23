// TC_CSAL_090: Load Pending Orders = Automatic loads the party's pending order when the party is selected in a bill   (P2)
// Source: test-cases/trades/common_sale.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run). Windows as seen live: 'Pending Orders of <party>'
// (TC_CSAL_101, 18-Nov-2026) and the pending-document pattern of TC_CSAL_093 (tick the row, F10 Save, then the
// '... Item' window, F10 Save). Bill / party / item steps: lib/outstandingSteps (live-verified).
// Test data the script makes itself: a NEW party per run (QA_Party_090_<time>) and ONE Sale Order for it
// (QA_Item_Exempt qty 2 x 50 = 100.00), so the party has exactly one pending order.
// Data notes: company QA GST Billing General (lib/outstandingSteps); Control Room 'Load Pending Orders' has 2 rows in
// the crawl (ddl3056, ddl3092): '#1' = Sale Bill assumed. Settings are put back by the fixture.
// QUESTION: the sheet names the window 'Pending Sale Order'; live (TC_CSAL_101) the title read 'Pending Orders of <party>'.
// The check takes both wordings of the sheet's words (Pending ... Order).
// Destructive: creates a party and a sale order (left pending); the bills are closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const SETTING = 'Load Pending Orders #1';
const AMOUNT = 100;            // QA_Item_Exempt 2 x 50
const M = 'ngb-modal-window';
const modalsText = async (app: App) => (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join('\n');

/** Sale > Order > +: new party (Create/F2), QA_Item_Exempt for AMOUNT, F10. Returns the order no. */
async function saleOrder(app: App, party: string): Promise<string> {
  await os.home(app);
  await app.openScreen('sale_order', { note: 'Sale > Order > +' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await os.createParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party);
  await os.itemLine(app, AMOUNT);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'orderNo', { note: 'Order No.' });
  const toasts = os.watchToasts(app);
  for (let i = 0; i < 3 && !/Successfully/.test(await toasts()); i++) {
    await app.press('F10', { note: 'F10 Save the order' });
    await app.sleep(3);
    if (/Mode Of Payment/i.test(await modalsText(app))) await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, optional: true });
  }
  expect(await toasts(), 'the sale order is saved').toMatch(/Order.*Saved Successfully|Saved Successfully/i);
  await os.home(app);
  return no;
}

test("Load Pending Orders = Automatic loads the party's pending order when the party is selected in a bill",
  { tag: ['@TC_CSAL_090', '@p2', '@sales', '@sale-order'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_090', createsData: true });
  const party = os.freshName('QA_Party_090');
  let order = '';

  await test.step('Precondition: QA_Party1 has exactly one pending Sale Order', async () => {
    await app.useCompany(os.COMPANY);
    await app.setSetting('Sale Order = Yes');
    order = await saleOrder(app, party);
  });

  await test.step("1. Open Settings (gear icon) > Control Room > Configure, search the setting by name 'Load Pending Orders', set Automatic and save", async () => {
    await app.setSetting(`${SETTING} = Automatic`);
  });

  await test.step('2. Open Sale > Bill > + (Create), press Enter in Party and select QA_Party1', async () => {
    await os.newSaleBill(app);
    await os.pickParty(app, party);
    await app.sleep(3);
  });

  await test.step('3. Look at the item grid; then Esc > Yes to close without saving', async () => {
    expect(await modalsText(app), 'Automatic: no question / order window after the party').not.toMatch(/Pending\s+(Sale\s+)?Orders?/i);
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${os.ITEM}")]`, { note: 'the pending order item is in the grid' });
    await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity"][contains(.,"2")]', { note: 'with the order quantity 2' });
    await app.screenshot('TC_CSAL_090_automatic');
    await os.home(app);                          // Esc > 'Transaction data will be loss' Yes
  });

  await test.step("4. Set 'Load Pending Orders' = Selection and save", async () => {
    await app.setSetting(`${SETTING} = Selection`);
  });

  await test.step('5. Open Sale > Bill > + (Create) and select QA_Party1 again', async () => {
    await os.newSaleBill(app);
    await os.pickParty(app, party);
    await app.sleep(3);
    const t = await modalsText(app);
    expect(t, "Selection: a 'Pending Sale Order' window opens").toMatch(/Pending\s+(Sale\s+)?Orders?/i);
    expect(t, `the window lists the order ${order}`).toContain(order);
    await app.screenshot('TC_CSAL_090_selection');
    await app.click(`xpath=(//ngb-modal-window//div[@role="row"][contains(.,"${order}")]//div[@col-id="0"])[1]`, { insideModal: true, note: `Choose order ${order}` });
    await app.click('role=button:F10 Save', { insideModal: true, note: 'F10 Save' });
    await app.waitText('Pending Order Item');
    expect(await modalsText(app), "a 'Pending Order Item' window lets you pick the items").toContain(os.ITEM);
    await app.click('role=button:F10 Save', { insideModal: true, note: 'F10 Save (take the items)' });
    await app.sleep(2);
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${os.ITEM}")]`, { note: 'the chosen items are in the grid' });
    await os.home(app);                          // nothing saved
  });
});
