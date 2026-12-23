// TC_CPUR_070: Purchase order draft opened, edited and closed with back still shows in drafts   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (no script existed for this case).
// Company: QA GST Billing General (os.COMPANY), as for every purchase case of this chunk.
// Test data the script makes itself: a NEW supplier per run (QA_Supp_070_<time>, created from Select Party as
// outstandingMoreSteps.createSupplier does) so its draft and orders are told apart from any other; the purchase order
// draft (QA_Item_GST12 Qty 3) is made by the script (Purchase > Order > Create, item, Draft button).
// Screens: Purchase Drafts list route /purchase/purchasedraft, columns Bill Date (billdate), Party (partyname), Type
// (datatypename), Amount (backend/knowledge/purchase.yaml). NOT recorded live (TODO live): the Purchase > Order entry
// form, its Draft button (btnDraft<n> is the purchase bill's), the side-menu titles 'Order' / 'Purchase Draft'.
// QUESTION: backend/knowledge/purchase.yaml says opening a draft shows 'Draft will be deleted' and the draft is removed
// once opened (that is the bug of jira MBC-18239); the sheet expects it to stay listed - the sheet is asserted.
// Destructive: creates one supplier and one draft (the draft is deleted in clean-up when the list offers Delete).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const lower = (s: string) => `translate(${s},"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")`;

/** Side menu Purchase > `title` (letter case ignored). */
async function purchaseMenu(app: App, title: string): Promise<void> {
  await pur.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: fold the other group' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase' });
  await app.sleep(2);
  await app.click(`xpath=//a[starts-with(@id,"menu-3-") and ${lower('@title')}="${title.toLowerCase()}"]`, { note: `Purchase > ${title}` });
  await app.sleep(3);
}

const draftRow = (party: string) => `xpath=//div[@role="row"][.//div[@col-id="partyname"][normalize-space()="${party}"]]`;

test('Purchase order draft opened, edited and closed with back still shows in drafts',
  { tag: ['@TC_CPUR_070', '@p3', '@purchase', '@draft'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_070', createsData: true });
  const supplier = os.freshName('QA_Supp_070');

  try {
    await test.step('Precondition: a purchase order of the supplier saved as Draft (Purchase > Order > Create, item, Draft button)', async () => {
      await app.useCompany(os.COMPANY);
      await td.ensureItem(app, ITEM);
      await purchaseMenu(app, 'Order');
      await app.press('F2', { note: 'Create' });
      await app.sleep(3);
      await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Date: keep today' });
      await app.waitText('Select Party');
      await td.pickOrCreateSupplier(app, supplier);
      await pur.closePendingWindow(app);
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, unlessText: 'Select Item', note: 'Line 1: Product cell' });
      await pur.pickItemAt(app, 0, ITEM);
      await pur.cellAt(app, 0, 'quantity', 3);
      await app.screenshot('TC_CPUR_070_order');
      await app.click('button[id^="btnDraft"] >> visible=true', { note: 'Draft' });
      await app.sleep(3);
      await pur.leaveBill(app);
    });

    await test.step('1. Open Purchase > Purchase Draft', async () => {
      await purchaseMenu(app, 'Purchase Draft');
      await app.assertVisible(draftRow(supplier), { note: `The purchase order draft of ${supplier} is listed` });
    });

    await test.step('2. Open the purchase order draft', async () => {
      await app.click(`${draftRow(supplier)}//div[@col-id="partyname"]`, { note: `Draft of ${supplier}` });
      await app.press('Enter', { note: 'Open the draft' });
      await app.sleep(4);
      await app.note(`Window on opening: ${(await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ').slice(0, 160) || '(none)'}`);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or @id="btnOk" or normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Yes"]',
        { optional: true, insideModal: true, note: 'Go on opening the draft (when asked)' });
      await app.sleep(3);
      await app.assertValue('[formcontrolname="ledgerName"]', supplier, { note: 'The draft is open' });
    });

    await test.step('3. Change Qty on line 1 (e.g. 3 -> 5) and press Enter', async () => {
      // live 19-Dec-2026 (run 1): the draft opens with the focus on the Entry Date (#txtbillDate..), no cell editor open.
      // Go to the line's Qty cell first; Enter opens its editor when the click did not.
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity" or @col-id="unitToEnteredValue"])[1]', { note: 'Line 1: Qty cell' });
      await app.sleep(1);
      if (!(await app.page.locator('#txt-quantity-0, #txt-unitToEnteredValue-0').first().isVisible().catch(() => false))) {
        await app.press('Enter', { note: 'Edit the Qty cell' });
        await app.sleep(1);
      }
      await pur.cellAt(app, 0, 'quantity', 5);
    });

    await test.step('4. Press Esc (Back) and answer Yes to leave without saving', async () => {
      await pur.leaveBill(app);
    });

    await test.step('5. Open Purchase > Purchase Draft again', async () => {
      await purchaseMenu(app, 'Purchase Draft');
      await app.screenshot('TC_CPUR_070_drafts');
      await app.assertVisible(draftRow(supplier), { note: 'The purchase order draft is still listed' });
      await purchaseMenu(app, 'Order');
      await app.fill('#SearchBox >> visible=true', supplier, { optional: true, note: `Search ${supplier}` });
      await app.sleep(2.5);
      expect(await app.page.locator(`xpath=//div[@role="row"][.//div[normalize-space()="${supplier}"]]`).count(),
        'No new order appears in Purchase > Order list').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await purchaseMenu(app, 'Purchase Draft');
      await pur.deleteListRow(app, supplier, 'partyname');   // every step optional
      await pur.home(app);
    });
  }
});
