// TC_PUR_064: Return and voucher both raised for the same goods (double reduction)   (P2)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase return (Select Party, 'Bill Details' #returnOfBill Manual, own Dr. Note No.) from
// lib/outstandingMoreSteps.purchaseReturn (FE_OS_042, live 14-Dec-2026); Debit Note voucher (menu, txtEntryDate, Ledger
// Master, drAmount, Bill Adjustment, F10 / print Format, list col-ids voucherNo / tmp_amount / entryDate, Del Delete)
// from accounting/TC_ACC_034; footer Invoice Value from lib/purchaseSteps.invoiceValue.
// Company: QA GST Billing General (os.COMPANY): the sheet's QA Billing General has no GST, and 224.00 = 2 x 100 + 12%.
// Test data the script makes itself: a NEW registered supplier (QA_Supp_PUR_064_<time>, test GSTIN) and its purchase
// bill of QA_Item_GST12 10 x 100 (stock for the return and a supplier balance to reduce).
// Data notes: the sheet's 'Mode Of Payment' window on the return is made sure with 'Mode of Payment required in
// Purchase' = Yes (put back by the fixture). The return gets its own Dr. Note No. (live 14-Dec: DN00001 already existed).
// Destructive: saves a purchase bill, a purchase return and a debit note voucher; all three are deleted at the end
// (sheet expected 3), QA company only.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const GST = 12;
const QTY = 2;
const RATE = 100;
const AMOUNT = QTY * RATE * (100 + GST) / 100;          // 224.00
const money = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** '1,120.00 Cr' -> 1120 (a payable); '50.00 Dr' -> -50 */
const cr = (s: string) => (/Dr/i.test(s) ? -os.num(s) : os.num(s));

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

/** Alt+P purchase bill of `supplier`: Invoice No. `inv`, line 1 = ITEM qty x rate; saved. */
async function savedPurchase(app: App, supplier: string, inv: string, qty: number, rate: number): Promise<void> {
  await pur.home(app);
  await app.press('Alt+p', { note: 'Alt+P: new Purchase Bill' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await pur.pickParty(app, supplier);
  await pur.billHeader(app, inv);
  await pur.itemLine(app, 0, ITEM, qty, 0, rate);
  const toasts = os.watchToasts(app);
  await pur.savePurchaseBill(app);
  expect(await toasts(), `purchase bill ${inv} is saved`).toMatch(/Purchase Bill saved successfully/i);
  await pur.leaveBill(app);
}

/** Purchase > Return list ('Purchase Return debit Note List'). */
async function returnList(app: App): Promise<void> {
  await omore.purchaseList(app, 'Return');
  await app.waitText('Purchase Return');
  await app.sleep(2);
}

/** Accounting Trans. > Debit Note ('Debit Note Voucher List'). */
async function debitNoteList(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: fold the Purchase group' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]', { note: 'Side menu: Accounting Trans.' });
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]', { note: 'Accounting Trans. > Debit Note' });
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
}

/** Clean-up: Purchase > Return list -> the Dr. Note's row menu -> Delete -> Yes (a stock warning is OK'd). */
async function deleteReturn(app: App, no: string): Promise<void> {
  await returnList(app);
  const row = pur.listRow(no);
  await app.click(`xpath=${row}`, { note: `Row of Dr. Note ${no}` });
  await app.sleep(1);
  await app.click(`xpath=${row}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row menu (three dots)' });
  await app.sleep(1.5);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { note: 'Delete' });
  for (let q = 0; q < 3; q++) {
    const top = app.page.locator('ngb-modal-window').last();
    if (!(await top.waitFor({ state: 'visible', timeout: q ? 4000 : 10000 }).then(() => true, () => false))) break;
    const text = ((await top.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    if (/stock going in negative/i.test(text)) {
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { insideModal: true, note: `OK: ${text.slice(0, 80)}` });
    } else if (/do you want to delete|are you sure/i.test(text)) {
      await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes"]', { insideModal: true, note: `Yes: ${text.slice(0, 80)}` });
    } else break;
    await app.sleep(2);
  }
  await os.home(app);
}

test('Return and voucher both raised for the same goods (double reduction) → new registered supplier + purchase 10 x QA_Item_GST12 → Purchase > Return (Manual) 2 x 100 = 224.00 → Mode Of Payment SAVE → Debit Note voucher Dr supplier 224 / Cr Purchase 224 → saved → supplier ledger reduced twice (2 x 224.00) → both deleted',
  { tag: ['@TC_PUR_064', '@p2', '@purchase', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_064', createsData: true });
  const supplier = os.freshName('QA_Supp_PUR_064');
  const inv = os.freshName('QA064');
  let drNo = '';
  let vno = '';
  let balBefore = 0;

  // preconditions: the supplier, stock of the item (a purchase of this run), the supplier balance noted
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Mode of Payment required in Purchase = Yes');
  await td.ensureItem(app, ITEM);
  await newRegisteredSupplier(app, supplier);
  await savedPurchase(app, supplier, inv, 10, RATE);
  balBefore = cr(await omore.ledgerBalance(app, supplier));
  expect(balBefore, 'supplier balance before = the purchase of this run (10 x 100 + 12%)').toBe(1120);

  try {
    await test.step("1. Open Purchase > Return. The 'Purchase Return debit Note List' opens (filter: Today)", async () => {
      await returnList(app);
      await app.assertText('Purchase Return debit Note List');
    });

    await test.step("2. Click Create/F2. The 'Select Party' window opens by itself", async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.sleep(2);
      await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
      await app.waitText('Select Party');
    });

    await test.step('3. Type QA_Supplier_Reg in the search box and pick it with Enter', async () => {
      // the supplier of this run (see the header): the sheet's QA_Supplier_Reg is shared by other cases
      await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Search ${supplier}` });
      await app.sleep(2.5);
      await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: `Party ${supplier}` });
      await app.press('Enter');
      await app.waitText('Bill Details');
      await app.sleep(1);
    });

    await test.step('4. Check the header: Party Name = QA_Supplier_Reg, Entry Date = today, Dr. Note shows the next number (e.g. DN00001); note the Dr. Note number', async () => {
      await app.assertValue('[formcontrolname="ledgerName"]', supplier, { note: 'Party Name' });
      await app.assertValue('input[id^="txtbillDate"]', '{today}', { note: 'Entry Date = today' });
      const shown = await app.readValue('[formcontrolname="entryNo"]', 'drShown', { note: 'Dr. Note number proposed' });
      expect(shown, 'Dr. Note shows the next number (e.g. DN00001)').toMatch(/\d/);
    });

    await test.step('5. In the bill-details window set Return of bill = Manual', async () => {
      await app.select('#returnOfBill', 'Manual', { note: 'Return of bill: Manual' });
      await app.click('role=button:Ok', { insideModal: true });
      await app.sleep(2);
      // live 14-Dec-2026 (FE_OS_042): the proposed DN00001 already existed -> each return gets its own number
      const given = `DN${Date.now().toString().slice(-7)}`;
      await app.fill('[formcontrolname="entryNo"]', given, { note: `Dr. Note No. ${given}` });
      drNo = await app.readValue('[formcontrolname="entryNo"]', 'drNo', { note: 'Dr. Note No. noted' });
    });

    await test.step("6. Click the Product cell of row 1; in 'Select Item' type QA_Item_GST12 in Search and click the row", async () => {
      await pur.pickItemAt(app, 0, ITEM);
    });

    await test.step('7. Type Quantity 2, press Enter, type Rate 100, press Enter', async () => {
      await pur.cellAt(app, 0, 'quantity', QTY);
      await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: Enter (when the column is there)' });
      await pur.cellAt(app, 0, 'salePurchaseRate', RATE);
      await app.assertVisible(pur.invoiceValue(money(AMOUNT)), { note: `Return value ${money(AMOUNT)} (2 x 100 + 12%)` });
    });

    await test.step('8. Press End (focus goes to Bill Value), press End again', async () => {
      await app.press('End', { note: 'End: Bill Value' });
      await app.sleep(2);
      await app.press('End', { note: 'End again' });
      await app.sleep(2.5);
    });

    await test.step("9. In the 'Mode Of Payment' window click SAVE", async () => {
      const toasts = os.watchToasts(app);
      if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app, 'Yes');
      await app.waitText('Mode Of Payment');
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'SAVE in Mode Of Payment' });
      await app.sleep(2);
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
      for (let t = 0; t < 40 && !/Saved Successfully/i.test(await toasts()); t++) await app.sleep(0.5);
      expect(await toasts(), 'the purchase return is saved').toMatch(/Saved Successfully/i);
      await app.press('Escape', { optional: true });
      await os.home(app);
      await returnList(app);
      expect(await app.page.locator(`xpath=${pur.listRow(drNo)}`).count(), `Dr. Note ${drNo} is in the return list`).toBeGreaterThan(0);
    });

    await test.step("10. Open Accounting Trans. > Debit Note. The 'Debit Note Voucher List' opens", async () => {
      await debitNoteList(app);
    });

    await test.step('11. Click Create/F2 (if a transaction-preferences window appears, click its Save)', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.sleep(2);
      await app.click('xpath=//ngb-modal-window[contains(.,"Preference")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true, note: 'Transaction preferences: Save (when shown)' });
      await app.waitText('Debit Note Voucher');
      await app.sleep(2);
    });

    await test.step('12. Check the Date field = today and note the Voucher No.', async () => {
      await app.assertValue('input[id^="txtEntryDate"]', '{today}', { note: 'Date = today' });
      // QUESTION: the Voucher No. box of the entry was never recorded live; it is read from the list after the save (step 14)
      await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
    });

    await test.step("13. Row 1 (Dr): QA_Supplier_Reg, 224; Row 2 (Cr): Purchase, 224; Narration 'same goods as return'", async () => {
      await app.waitText('Ledger Master');
      await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', supplier, { insideModal: true });
      await app.sleep(2.5);
      await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: `Row 1: ${supplier}` });
      await app.press('Enter');
      await app.sleep(2.5);
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { note: 'Row 1 Dr amount' });
      await app.sleep(1);
      await app.press('Control+a', { target: '#txt-drAmount-0' });
      await app.fill('#txt-drAmount-0', AMOUNT, { insideModal: true, note: `Dr ${AMOUNT}` });
      await app.press('Enter', { target: '#txt-drAmount-0' });
      await app.sleep(1.5);
      // Bill-By-Bill supplier: the Bill Adjustment window -> Advance (TC_ACC_034, live 11-Dec-2026)
      await app.waitText('Bill Adjustment', { optional: true, timeoutMs: 8000 });
      await app.select('xpath=(//ngb-modal-window)[last()]//select[option[normalize-space()="Advance"]]', 'Advance', { ifText: 'Bill Adjustment', optional: true });
      await app.sleep(2);
      await app.press('Enter', { ifText: 'Bill Adjustment' });
      await app.sleep(3);
      await app.press('F10', { ifText: 'Bill Adjustment' });
      await app.sleep(2);
      await app.waitText('Ledger Master', { optional: true, timeoutMs: 10000 });
      await app.press('Enter', { unlessText: 'Ledger Master' });
      await app.waitText('Ledger Master');
      await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Purchase', { insideModal: true });
      await app.sleep(2.5);
      await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Purchase"]', { insideModal: true, note: 'Row 2: Purchase' });
      await app.press('Enter');
      await app.sleep(2.5);
      await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="ledgerLinkID"])[1][normalize-space(.)="Purchase"]', { note: 'Row 2 account Purchase' });
      await app.assertVisible(`xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"${money(AMOUNT)}")]`, { note: `Row 2 Cr ${money(AMOUNT)}` });
      await app.fill('textarea#remark', 'same goods as return', { note: 'Narration' });
    });

    let warning = '';
    await test.step('14. Press End to save; if a confirm window shows, click Save', async () => {
      const toasts = os.watchToasts(app);
      await app.press('End', { note: 'End: save' });
      await app.sleep(2);
      warning = (await omore.windowsText(app)).replace(/\s+/g, ' ').trim();
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="Save" or normalize-space()="SAVE"]', { optional: true, insideModal: true, unlessText: 'Format', note: 'Confirm window: Save (when shown)' });
      await app.waitText('Format');                 // saved: the print window (TC_ACC_034)
      await app.click('role=button:Close', { insideModal: true });
      await app.sleep(3);
      await app.press('Escape', { optional: true });
      await app.click('role=button:Close', { optional: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      warning = `${warning} ${await toasts()}`.trim();
      await debitNoteList(app);
      const row = `xpath=(//div[@role="row"][.//div[@col-id="tmp_amount" and contains(.,"${money(AMOUNT)}")]][.//div[@col-id="entryDate" and normalize-space(.)="{today}"]])[last()]`;
      await app.assertVisible(row, { note: `Debit note ${money(AMOUNT)} of today is listed` });
      vno = await app.readValue(`${row}//div[@col-id="voucherNo"]`, 'vno', { note: 'Voucher No.' });
    });

    await test.step('15. Read any warning', async () => {
      await app.note(`Warning on the debit note save: ${warning || '(none)'}`);
      // QUESTION: expected 1 is 'record whether the app warns' (no check documented); what is asserted is that the
      // voucher is NOT refused (it saved, step 14), which is the double reduction of expected 2.
      expect(warning, 'the debit note is not refused as already returned').not.toMatch(/already (returned|adjusted)|not allowed/i);
    });

    await test.step('16. Open the ledger of QA_Supplier_Reg', async () => {
      const after = cr(await omore.ledgerBalance(app, supplier));
      // expected 2: two debits of 224.00 (return + voucher): the payable falls by 448.00
      expect(after, `supplier balance = ${balBefore} - 2 x ${AMOUNT} (return + voucher, a double reduction)`).toBeCloseTo(balBefore - 2 * AMOUNT, 2);
    });
  } finally {
    // expected 3: delete both test documents (and the purchase this run made)
    await app.cleanup(async () => {
      if (vno) {
        await debitNoteList(app);
        await app.click(`xpath=(//div[@role="row"][.//div[@col-id="voucherNo" and normalize-space(.)="${vno}"]])[1]//div[@col-id="entryDate"]`, { note: `Voucher ${vno}` });
        await app.sleep(1);
        await app.press('Enter');
        await app.sleep(4);
        await app.click('role=button:Del Delete');
        await app.waitText('Are you sure you want to delete the selected Record?');
        await app.click('#btnYes', { insideModal: true });
        await app.sleep(4);
        await app.waitText('Debit Note Voucher List');
        await app.assertNotVisible(`xpath=//div[@role="row"][.//div[@col-id="voucherNo" and normalize-space(.)="${vno}"]]`, { note: 'Debit note deleted' });
      }
      if (drNo) {
        await deleteReturn(app, drNo);
        await returnList(app);
        await app.assertNotVisible(`xpath=${pur.listRow(drNo)}`, { note: `Dr. Note ${drNo} deleted` });
      }
      const del = await omore.deletePurchaseBill(app, inv);
      expect(del.stillListed, `purchase bill ${inv} deleted`).toBe(false);
      await os.home(app);
    });
  }
});
