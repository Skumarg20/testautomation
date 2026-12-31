// TC_MSTR_035: Billing prohibited = No/Yes on an item   (P2; scenario IM-19b)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 558 (Priyanka Dixit): remark
//   "Prohibited item will not visible on transaction".
// Rewritten 16-Dec-2026 over the old AI script (never run), which used the shared QA_Item_Hidden in QA Garment.
// Test data the script makes itself: a NEW item QA_Proh_MSTR035_<time> (M.R.P 100, Sale Rate 50 so it can be billed)
// and a NEW Bill-By-Bill debtor QA_Party_MSTR035_<time> (the sheet's QA_Party_Debtor; created in Select Party of the
// first bill, lib/priyankaMastersSteps createDebtor). No bill is saved (the sheet: "Esc out of the bill without saving").
// Screens: the Prohibited box sits on the form's Advance Info part (check box #moreInfo, tab 'Other Info'; as
//   masters/TC_CMAS_062 and M8's Visibility probe): lib/trackerF1Steps findProhibited finds the <select> by its label.
// Live 30-Dec-2026 (baseline run, anuj): the draft stopped at 'Select Agency' (the row click only highlighted 'Others';
//   lib/trackerM8Steps company presses Enter) and its clean-up then looped on the open form.
// Live 30-Dec-2026 (run F1_3, anuj): with Prohibited = Yes the item IS listed in the bill's Select Item, and taking it
//   gives "Item Prohibited !" (not added). With Prohibited = No the item (saved with Opening "No", so no stock) was
//   refused with "Stock Not Available. Select Another Item" - this company does not bill without stock. So the item
//   gets an Opening Qty of 5 at its save (the sheet's step 10 says "No"; the stock is test data so that the bill step
//   tests the Prohibited flag only). The prohibited attempt then has stock too: only the flag can refuse it.
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates the item (it stays: an item with an opening cannot be deleted) and the party (it stays).
// Written 16-Dec-2026 from the sheet steps; fixed 30-Dec-2026 by tracker agent F1 (STATUS_F1.md has the live result).
// Live status 30-Dec-2026: PASS - runs/F1_4/anuj/TC_MSTR_035-1 (19:55, QA GST Billing General, login anuj) (artifacts/tracker_2026-12-30).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as f1 from '../../lib/trackerF1Steps';
import * as pm from '../../lib/priyankaMastersSteps';

const m8 = f1.m8;

/** The Prohibited box of the open item form (null fails the step). */
async function prohibited(app: App): Promise<string> {
  const sel = await f1.findProhibited(app);
  await app.note(`Prohibited box: ${sel ?? 'NOT found'}`);
  if (!app.failed) expect(sel, 'the item form has a Prohibited box (Advance Info > Other Info)').toBeTruthy();
  return sel ?? '#noProhibitedBox';
}

/** Sale > Bill for the party; in the item column type `item` and try to add it with Qty 1. */
async function tryBill(app: App, item: string, party: string, create: boolean): Promise<{ offered: boolean; added: boolean; said: string }> {
  await os.newSaleBill(app);
  // Account Group chosen (priyankaMastersSteps.createDebtor): the Create Ledger form opens with the group used last on the login
  if (create) await pm.createDebtor(app, party); else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  const read = f1.toasts(app);
  const r = await m8.saleItemListed(app, item);
  const offered = r.rows > 0;
  if (offered) {
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()=${m8.xq(item)}]`, { insideModal: true, note: `Row ${item}` });
    await app.press('Enter', { note: `Take ${item}` });
    await app.sleep(3);
    if (await app.page.locator('#txt-quantity-0:visible').count()) {
      await app.press('Control+a', { target: '#txt-quantity-0' });
      await app.fill('#txt-quantity-0', 1, { note: 'Qty 1' });
      await app.press('Enter', { target: '#txt-quantity-0' });
      await app.sleep(1.5);
    }
  }
  const added = (await app.page.locator(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,${m8.xq(item)})]`).count()) > 0;
  const said = `${await read()} ${offered ? await m8.windowsText(app) : ''}`.replace(/\s+/g, ' ').trim();
  await app.note(`Bill with ${item}: Select Item rows ${r.rows} (${r.total}), added ${added}; app said: ${said || '(nothing)'}`);
  return { offered, added, said };
}

test('Billing prohibited = No/Yes on an item → F2, QA-<ddmm>-Proh with Unit / HSN / Tax Category / Company → Advance Info > Prohibited = Yes → F10, opening Yes 5 (stock for the bill) → F3 shows Yes → Sale > Bill: the item cannot be billed (not offered, or refused) → F3, Prohibited = No, F10 → F3 shows No → Sale > Bill: the item is added normally',
  { tag: ['@TC_MSTR_035', '@p2', '@masters', '@item-master', '@sale'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_035', createsData: true });
  const item = os.freshName('QA_Proh_MSTR035');
  const party = os.freshName('QA_Party_MSTR035');

  try {
  await test.step('1. Open Master > Inventory Master > Item (the "Item List" window opens)', async () => {
    await app.useCompany(os.COMPANY);
    await m8.itemList(app);
  });
  await test.step('2. Press F2 or click "Create" (the "Create Item" window opens with Product empty)', async () => {
    await m8.createForm(app);
    await app.assertValue('#txtProduct', '');
  });
  await test.step('3-7. In Product type QA-<ddmm>-Proh; Unit PCS, HSN/SAC 12345678, Tax Category GST Sale - 12%, Company Others', async () => {
    await m8.mandatory(app, item);
    await app.fill('#txtmrp', 100, { note: 'M.R.P 100' });
    await app.fill('#txtratea', 50, { note: 'Sale Rate 50' });
  });
  await test.step('8. In the other info part set "Prohibited" = Yes', async () => {
    const box = await prohibited(app);
    await app.select(box, 'Yes', { note: 'Prohibited = Yes' });
    if (!app.failed) expect(await m8.selectedText(app, box), 'Prohibited shows Yes').toBe('Yes');
  });
  await test.step('9-10. Press F10 (or click "Save"); when the alert "Do you want to add item Opening" appears, click "No" (here: Yes, Opening Qty 5 - test data, see the header)', async () => {
    const read = f1.toasts(app);
    await app.press('F10', { note: 'F10 Save' });
    await app.waitText('Do you want to add item Opening');
    const saved = await f1.said(app, read, /saved successfully|error|fail/i, 6000);
    await app.note(`Save: ${saved}`);
    if (!app.failed) expect(saved, '"Record saved successfully"').toMatch(/saved successfully/i);
    await app.click('#btnYes', { insideModal: true, note: 'Opening: Yes (stock for the bill step, test data)' });
    await app.sleep(2);
    const opening = await f1.openingWindow(app, item, 5);
    if (!app.failed) expect(opening, 'the opening of 5 is saved (test data)').toMatch(/success/i);
    await m8.leaveItemForm(app);
  });
  await test.step('Expected: F3 on the item shows the saved Prohibited value (Yes)', async () => {
    await m8.openModify(app, item);
    const box = await prohibited(app);
    if (!app.failed) expect(await m8.selectedText(app, box), 'saved Prohibited = Yes').toBe('Yes');
    await m8.leaveItemForm(app);
    await os.home(app);
  });
  await test.step('11-12. Open Sale > Bill and pick party QA_Party_Debtor; in the item column type QA-<ddmm>-Proh and try to add it with Qty 1', async () => {
    const r = await tryBill(app, item, party, true);
    await app.screenshot('TC_MSTR_035_yes');
    if (!app.failed) {
      // With Prohibited = Yes the item cannot be billed (not offered, or refused with a message)
      expect(r.added, 'the prohibited item is not on the bill').toBe(false);
      if (r.offered) expect(r.said, 'offered but refused: with a message').not.toBe('');
    }
  });
  await test.step('13. Esc out of the bill without saving; edit the item (F3), set Prohibited = No, F10, and repeat the bill step', async () => {
    await os.home(app);
    await m8.openModify(app, item);
    const box = await prohibited(app);
    await app.select(box, 'No', { note: 'Prohibited = No' });
    const read = f1.toasts(app);
    await app.press('F10', { note: 'F10 Update' });
    const said = await f1.said(app, read, /updated successfully|error|fail/i, 8000);
    await app.note(`Update: ${said}`);
    if (!app.failed) expect(said, '"Record updated successfully"').toMatch(/Record updated successfully/i);
    await m8.leaveItemForm(app);
    await m8.openModify(app, item);
    const box2 = await prohibited(app);
    if (!app.failed) expect(await m8.selectedText(app, box2), 'saved Prohibited = No').toBe('No');
    await m8.leaveItemForm(app);
    await os.home(app);
    const r = await tryBill(app, item, party, false);
    await app.screenshot('TC_MSTR_035_no');
    if (!app.failed) {
      // With Prohibited = No it is added to the bill normally
      expect(r.offered, 'the item is offered in Select Item').toBe(true);
      expect(r.added, 'the item is added on line 1').toBe(true);
    }
    await os.home(app);   // leaves the bill without saving
  });

  } finally {
  await app.cleanup(async () => {
    await m8.leaveItemForm(app);
    // the item has an opening of 5, so the app keeps it ("Opening Available In Main Store"); items of earlier runs of
    // this spec without stock (run F1_3 gave none) are deleted
    await f1.removeOwn(app, 'QA_Proh_MSTR035', /^QA_Proh_MSTR035_\d{8}$/, { stockZero: true, keep: [item] });
    await os.home(app);
  });
  }
});
