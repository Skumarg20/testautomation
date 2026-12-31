// TC_MSTR_017: Delete an item with zero stock but with no transactions vs stock > 0   (P2; scenario IM-12b)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 478 (Priyanka Dixit): remark
//   "Item with 0 stock and no transaction will deleted".
// Rewritten 16-Dec-2026 over the old AI script (never run), which used the shared QA_Item_GST12 as item B.
// Test data the script makes itself: item A QA_A_MSTR017_<time> (No to the opening prompt) and item B
// QA_B_MSTR017_<time> with opening stock 5 entered from the opening prompt (Yes).
// Live 30-Dec-2026 (baseline run, anuj): "Yes" on 'Do you want to add item Opening' opens a small window 'Opening'
//   (Item Name, Store Name 'Main Store', Opening Qty. *, Save, Close; ItemOpeningCreateItem, form control itemOpening),
//   not the opening-stock grid the draft looked for (lib/trackerF1Steps openingWindow). The refusal of item B is a toast
//   that the page recorder does not keep: it is read with deleteAndRead (every .notifier__notification text).
// The stock of B is read before the delete, so a wrong opening entry fails there and not at the delete.
// Company: QA GST Billing General (the sheet asks for a disposable QA company: this is a QA test company).
// Destructive: item A is deleted by the case; item B stays (the sheet: "item B cannot be cleaned up from the UI"); a
// B of an earlier run that never got its opening (Stock 0) is deleted in the clean-up.
// Written 16-Dec-2026 from the sheet steps; fixed 30-Dec-2026 by tracker agent F1 (STATUS_F1.md has the live result).
// Live status 30-Dec-2026: PASS - runs/F1_6/anuj/TC_MSTR_017-1 (18:32, QA GST Billing General, login anuj) (artifacts/tracker_2026-12-30).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import * as f1 from '../../lib/trackerF1Steps';

const m8 = f1.m8;

test('Delete an item with zero stock but with no transactions vs stock > 0 → item A (opening No, stock 0) and item B (opening 5 from the opening prompt) → Item List → delete A, Yes → "Record deleted successfully" → delete B (Yes when asked) → refused with an error toast ("Opening Available In Main Store" / "... Cannot Be Deleted!") → A gone, B still listed',
  { tag: ['@TC_MSTR_017', '@p2', '@masters', '@item-master'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_017', createsData: true });
  const a = os.freshName('QA_A_MSTR017');
  const b = os.freshName('QA_B_MSTR017');
  let delA = { asked: false, said: '' };
  let delB = { asked: false, said: '' };

  try {
  await test.step('Precondition: item A (no transactions, opening 0) and item B (no transactions, opening stock 5 from the opening prompt)', async () => {
    await app.useCompany(os.COMPANY);
    await m8.itemList(app);
    await m8.createForm(app);
    await m8.mandatory(app, a);
    await m8.saveNoOpening(app);
    // the form stays open for the next item after the opening question
    await m8.mandatory(app, b);
    const read = f1.toasts(app);
    await app.press('F10', { note: 'F10 Save item B' });
    await app.waitText('Do you want to add item Opening');
    const saved = await f1.said(app, read, /saved successfully/i, 6000);
    if (!app.failed) expect(saved, 'item B saved').toMatch(/saved successfully/i);
    await app.click('#btnYes', { insideModal: true, note: 'Opening: Yes' });
    await app.sleep(2);
    const opening = await f1.openingWindow(app, b, 5);
    if (!app.failed) expect(opening, 'the opening of item B is saved').toMatch(/success/i);
    await os.home(app);
    const sa = await td.itemStock(app, a);
    const sb = await td.itemStock(app, b);
    if (!app.failed) {
      expect(sa, 'item A stock').toBe(0);
      expect(sb, 'item B stock (opening 5)').toBe(5);
    }
  });
  await test.step('1-2. Open Master > Inventory Master > Item; search item A, select it, click "Delete", answer "Yes"', async () => {
    await m8.itemList(app, a);
    delA = await f1.deleteAndRead(app, a);
  });
  await test.step('3. Read the toast', async () => {
    // Item A: "Record deleted successfully"
    if (!app.failed) {
      expect(delA.asked, 'item A: the confirmation is asked').toBe(true);
      expect(delA.said, 'item A: "Record deleted successfully"').toMatch(/Record deleted successfully/i);
    }
  });
  await test.step('4. Search item B, select it, click "Delete", answer "Yes"', async () => {
    await m8.itemList(app, b);
    delB = await f1.deleteAndRead(app, b);
  });
  await test.step('5. Read the toast', async () => {
    await app.screenshot('TC_MSTR_017');
    if (!app.failed) {
      // Item B: refused with an error toast (seen live: "Opening Available In Main Store")
      expect(delB.said, 'item B is not deleted').not.toMatch(/deleted successfully/i);
      // live 30-Dec-2026 (run F1_5, ajay): with B's stock 5 shown in the list the app refused at once, without the
      // confirmation, with "Item May Have Billed Or Stock, So Cannot Be Deleted!" (the code's deleteProhibited); after a
      // Yes the server's refusal reads "Opening Available In Main Store" (baseline run, TC_MSTR_016). Either refusal toast.
      expect(delB.said, 'item B refused with an error toast (stock / opening: cannot be deleted)').toMatch(/Opening Available In Main Store|Cannot Be Deleted/i);
    }
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'Close the alert (when one is shown)' });
  });
  await test.step('6. Search both items again', async () => {
    await m8.itemList(app, a);
    if (!app.failed) expect(await m8.rowCount(app, a), 'item A disappears').toBe(0);
    await m8.itemList(app, b);
    if (!app.failed) expect(await m8.rowCount(app, b), 'item B stays').toBe(1);
  });

  } finally {
  await app.cleanup(async () => {
    await m8.leaveItemForm(app);
    await m8.removeItem(app, a);
    // item B rows of EARLIER runs of this spec that never got their opening (Stock 0, no bills: deletable)
    await f1.removeOwn(app, 'QA_B_MSTR017', /^QA_B_MSTR017_\d{8}$/, { stockZero: true, keep: [b] });
    await os.home(app);
  });
  }
});
