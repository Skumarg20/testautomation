// TC_CACC_156: Price difference credit note with a zero-qty item saves without the batch popup   (P2)
// Source: D:\Accounting 18_12.xlsx (manual-QA review 18-Dec-2026: Status 'Not clear', remark 'Related to sale Module') +
// backend/config/case_details.json TC_CACC_156. Written 18-Dec-2026 from the sheet steps (no spec existed); the case's own
// steps are kept, as the review asks for 'Not clear' cases.
// Company: QA GST Chemist (the sheet's QA Chemist). Control Room 'Sale Difference In Credit Note' (ddl4523) = Yes, put back
// by the fixture. The price-difference credit note is taken as Sale > Return (+) (the web has no separate 'Price Diff.
// C/N' screen in the menu data; the old notes say GST credit notes go through Sale > Return / Price Diff. Sale C/N).
// QUESTION (sheet: UNVERIFIED): which screen is the price-difference credit note; the run records what the app does.
// Test data the script makes itself: a NEW debtor QA_Party_C156_<time> and a credit sale bill of QA_Item_GST12 1 x 100
// (first batch offered), so the party's balance moves only by this test.
// Destructive: creates a party, a sale bill and (if the app saves it) a credit note in the QA company.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const ITEM = 'QA_Item_GST12';

/** Line 1 of the open sale document: ITEM (first batch if a batch window opens), qty, rate. */
async function gstLine(app: App, qty: number, rate: number): Promise<string> {
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${ITEM}"]`, { insideModal: true, note: `Row ${ITEM}` });
  const toasts = os.watchToasts(app);
  await app.press('Enter', { note: `Take ${ITEM}` });
  await app.sleep(3);
  let said = '';
  if (await os.seen(app, 'Closing Qty.')) {
    said += ' [batch window: ' + (await om.windowsText(app)).replace(/\s+/g, ' ').slice(0, 300) + ']';
    await app.press('Enter', { note: 'Take the first batch' });
    await app.sleep(2.5);
  }
  // live 19-Dec-2026 (QA GST Chemist): the batch (QAB1) is taken by itself and the cursor waits in the 'PCS' cell, which
  // has no #txt-quantity-0 id; the quantity is typed into the focused cell. The Chemist grid shows M.R.P, not a Rate.
  const qtyBox = (await app.page.locator('#txt-quantity-0:visible').count()) ? '#txt-quantity-0' : '';
  if (qtyBox) {
    await app.press('Control+a', { target: qtyBox });
    await app.fill(qtyBox, qty, { note: `Qty ${qty}` });
    await app.press('Enter', { target: qtyBox });
  } else {
    await app.page.keyboard.press('Control+a');
    await app.page.keyboard.type(String(qty));
    await app.note(`Qty ${qty} typed in the focused PCS cell`);
    await app.page.keyboard.press('Enter');
  }
  await app.sleep(2);
  if (await os.seen(app, 'Closing Qty.')) {
    said += ' [batch window after the qty: ' + (await om.windowsText(app)).replace(/\s+/g, ' ').slice(0, 300) + ']';
    await app.press('Enter', { note: 'Take the first batch' });
    await app.sleep(2.5);
  }
  if (await app.page.locator('#txt-salePurchaseRate-0:visible').count()) {
    await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
    await app.fill('#txt-salePurchaseRate-0', rate, { note: `Rate ${rate}` });
    await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  } else {
    said += ` [no Rate box on the line: rate ${rate} not typed]`;
    await app.note(`no Rate box on the line: rate ${rate} not typed (grid: ${(await app.page.locator('.ag-header-cell').allInnerTexts()).join('|')})`);
  }
  await app.sleep(1.5);
  await app.press('Escape', { optional: true, ifText: "Don't Store", note: 'Discount store popup' });
  await app.screenshot(`TC_CACC_156_line_qty_${qty}`);
  return `${await toasts()} ${said}`.trim();
}

test("Price difference credit note with a zero-qty item → QA GST Chemist, Sale Difference In Credit Note = Yes → new debtor + sale bill QA_Item_GST12 1 x 100 → Sale > Return (credit note) for the party, QA_Item_GST12 Qty 0 at the rate difference 10 → F10 → no 'batch required' popup → saved → party credited by the difference",
  { tag: ['@TC_CACC_156', '@p2', '@accounting', '@sale-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_156', createsData: true });
  const party = os.freshName('QA_Party_C156');
  let balBefore = '';

  await test.step('1. Log in and open QA Chemist', async () => {
    await app.useCompany('QA GST Chemist');
  });

  await test.step('2. Set Control Room > Sale Difference In Credit Note = Yes, F10', async () => {
    await app.ensureSetting('Sale Difference In Credit Note = Yes');
  });

  await test.step('Precondition: a sale bill for the party with QA_Item_GST12 (batch item)', async () => {
    await os.newSaleBill(app);
    await os.createParty(app, party);
    const said = await gstLine(app, 1, 100);
    await app.note(`sale line: ${said || '(no message)'}`);
    // live 19-Dec-2026: F10 x3 left the Chemist bill unsaved (focus in Patient Name, toast 'Stock Going In Negative!'):
    // the footer 'F10 / End Save' button is clicked and every message is logged
    const toasts = os.watchToasts(app);
    await app.click('xpath=(//button[contains(normalize-space(.),"Save") and contains(normalize-space(.),"F10")])[1]', { note: 'F10 / End Save (button)' });
    for (let t = 0; t < 20 && !/Saved Successfully/i.test(await toasts()) && !(await app.page.locator('ngb-modal-window:visible').count()); t++) await app.sleep(0.5);
    if (/Mode Of Payment/i.test(await om.windowsText(app))) {
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE (credit bill)' });
    }
    for (let t = 0; t < 30 && !/Saved Successfully/i.test(await toasts()); t++) await app.sleep(0.5);
    const billSaid = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ');
    await app.note(`sale bill save: ${billSaid}`);
    await app.screenshot('TC_CACC_156_bill_save');
    expect(billSaid, 'the precondition sale bill saves').toMatch(/Sale Bill Saved Successfully/i);
    await app.click('role=button:Close', { insideModal: true, optional: true });
    await os.leave(app);
    balBefore = await om.ledgerBalance(app, party);
    await app.note(`party balance after the sale bill: ${balBefore}`);
  });

  let said = '';
  await test.step('3. Open the price-difference credit note for the sale bill (Sale > Return +)', async () => {
    await os.home(app);
    await app.openScreen('sale_return', { note: 'Sale > Return > + (new Credit Note)' });
    await app.waitText('Select Party');
    await app.sleep(2);
    await os.pickParty(app, party);
    await app.sleep(3);
    await app.screenshot('TC_CACC_156_return_open');
    if (await os.seen(app, 'Returns of Bills')) {
      await app.note('Returns of Bills: ' + (await om.windowsText(app)).replace(/\s+/g, ' ').slice(0, 400));
      await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { insideModal: true, note: 'Close Bill Details: manual price-difference note' });
      await app.sleep(3);
    }
  });

  await test.step('4. Party QA_Party_Debtor; item QA_Item_GST12 with Qty 0 and the rate difference', async () => {
    said = await gstLine(app, 0, 10);
    await app.note(`zero-qty line: ${said || '(no message)'}`);
    await app.screenshot('TC_CACC_156_zero_qty_line');
  });

  await test.step('5. Press F10 / End', async () => {
    const toasts = os.watchToasts(app);
    for (let i = 0; i < 3 && !(await app.page.locator('ngb-modal-window:visible').count()); i++) {
      await app.press('F10', { note: 'F10 Save' });
      await app.sleep(3);
    }
    if (/Allow Without Bill No/.test(await om.windowsText(app))) await app.click('#btnYes', { insideModal: true, note: 'Allow Without Bill No.? Yes' });
    await app.sleep(2);
    if (/Mode Of Payment/.test(await om.windowsText(app))) {
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE, nothing paid' });
    }
    for (let t = 0; t < 16 && !/Saved Successfully/i.test(await toasts()); t++) await app.sleep(0.5);
    said += ' ' + `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ');
    await app.note(`F10: ${said}`);
    await app.screenshot('TC_CACC_156_save');
  });

  await test.step("Expected: no 'batch required' popup for the zero-qty line; the credit note saves; the party is credited by the difference", async () => {
    expect.soft(said, "no 'batch required' popup").not.toMatch(/batch\s*(is\s*)?required|select\s*batch/i);
    expect(said, 'the credit note saves').toMatch(/Saved Successfully/i);
    await os.leave(app);
    const after = await om.ledgerBalance(app, party);
    await app.note(`party balance: ${balBefore} -> ${after}`);
    const signed = (s: string) => os.num(s) * (/cr/i.test(s) ? -1 : 1);
    const credited = Math.round((signed(balBefore) - signed(after)) * 100) / 100;
    expect([10, 11.2], `the party is credited by the difference (10, or 11.20 with GST 12%); credited ${credited}`).toContain(credited);
  });

  await os.home(app);
});
