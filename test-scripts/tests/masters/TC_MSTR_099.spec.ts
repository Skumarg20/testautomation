// TC_MSTR_099: Unit in Decimal = No, then a decimal quantity on a bill   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data the script makes itself: a NEW item QA_NoDec_MSTR_099_<time> (the sheet's QA-<run>-NoDec): Unit 1st PCS,
// Unit in Decimal No, the first HSN/SAC and a tax category of the lists, Company Others, no opening stock.
// Expected (sheet): Qty 1.5 is refused (or rounded to a whole number) with a message that decimals are not allowed; Qty 2
// is accepted. The bill is never saved (Esc, discard).
// Setting: "Decimal for Quanity" = 2 (QA baseline of QA Billing General); ensured, put back by the fixture if changed.
// Screens: Create Item as lib/testData.ensureItem / masters/TC_MSTR_096 (passed): #txtProduct, #unit, #deciaml (Unit in
// Decimal, after Unit-2 in the cursor order seen in QA Chemist, masters/TC_CHEM_083), #hsn, tax category, #txtcompName;
// the sale bill: Alt+N, Select Party (the Cash ledger), Select Item (#searchItems), Qty box #txt-quantity-0 (lib/outstandingSteps).
// Company: QA Billing General (sheet).
// Destructive: creates one item (deleted at the end when the app allows it); no bill is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const MODAL = 'ngb-modal-window';
const QTY = '#txt-quantity-0';
const ITEM_ROW = (n: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${n}"]]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Unit in Decimal = No, then a decimal quantity on a bill → item with Unit in Decimal No → Sale Bill Qty 1.5 refused or rounded with a "decimal" message → Qty 2 accepted',
  { tag: ['@TC_MSTR_099', '@p2', '@masters', '@item', '@boundary'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_099', createsData: true });
  const item = os.freshName('QA_NoDec_MSTR_099');
  let itemSaved = false;
  let said = '';

  try {
    await app.useCompany(COMPANY);
    await app.ensureSetting('Decimal for Quanity = 2');

    await test.step('1. Open Master > Inventory Master > Item, press F2', async () => {
      await os.home(app);
      await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
      await app.waitText('Item List');
      await app.sleep(2);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Item');
      await app.sleep(3);
    });

    await test.step('2. Product: QA-<run>-NoDec; Unit 1st: PCS; Unit in Decimal: No; fill HSN/SAC, Tax Category, Company; press F10', async () => {
      const code = app.page.locator('#txtItemCode');
      if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
        await app.fill('#txtItemCode', item.slice(0, 20), { note: 'Item Code (shown by a setting): the name' });
      }
      await app.fill('#txtProduct', item, { note: `Product ${item}` });
      await app.click('#unit', { note: 'Unit 1st' });
      await app.sleep(1);
      for (const k of 'PCS') await app.press(k);
      await app.sleep(2);
      await app.press('Enter');
      await app.sleep(1);
      await app.assertValue('#unit', 'PCS');
      await app.select('#deciaml', 'No', { note: 'Unit in Decimal: No' });
      await app.assertValue('#deciaml', 'No');
      await app.click('#hsn', { note: 'HSN/SAC' });
      await app.sleep(1);
      await app.press('Space', { note: 'HSN list' });
      await app.sleep(2);
      await app.press('Enter', { note: 'Take the first HSN' });
      await app.sleep(1.5);
      await app.press('Space', { note: 'Tax Category list' });
      await app.sleep(2);
      await app.press('Enter', { note: 'Take a tax category' });
      await app.sleep(1.5);
      await app.click('#txtcompName', { note: 'Company' });
      await app.press('Space');
      await app.waitText('Select Agency');
      await app.sleep(1.5);
      await app.fill(`xpath=//${MODAL}//input[@id="SearchBox" or contains(@placeholder,"Search")]`, 'Others', { insideModal: true });
      await app.sleep(2);
      await app.click(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="Others"]`, { insideModal: true, note: 'Others' });
      await app.press('Enter');
      await app.sleep(1.5);
      await app.assertValue('#txtcompName', 'Others');
      await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'F10 Save' });
      await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
      itemSaved = true;
      await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
      await app.sleep(3);
    });

    await test.step('3. Open Sale > Bill; Party: Cash Account', async () => {
      await os.newSaleBill(app);
      await app.fill(`xpath=//${MODAL}//input[@id="SearchBox"]`, 'Cash', { insideModal: true, note: 'Search Cash' });
      await app.sleep(2.5);
      await app.click(`xpath=(//${MODAL}//div[@role="gridcell"][starts-with(normalize-space(),"Cash")])[1]`, { insideModal: true, note: 'Cash Account' });
      await app.press('Enter', { note: 'Take Cash Account' });
      await app.sleep(3);
      halt(app);
      const party = (await app.page.locator('[formcontrolname="ledgerName"]').first().inputValue()).trim();
      expect(party, 'the party is the Cash ledger (Cash Account)').toMatch(/^Cash/i);
    });

    await test.step('4. Product: QA-<run>-NoDec; Qty: 1.5; press Enter', async () => {
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
      await app.waitText('Select Item');
      await app.sleep(1.5);
      await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
      await app.sleep(3);
      await app.click(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
      await app.press('Enter', { note: `Take ${item}` });
      await app.sleep(3);
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
      halt(app);
      if (!(await app.page.locator(`${QTY}:visible`).count())) {
        await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
        await app.sleep(1);
      }
      const toasts = os.watchToasts(app);
      await app.press('Control+a', { target: QTY });
      for (const k of '1.5') await app.press(k, { target: QTY, note: 'Qty 1.5' });
      await app.press('Enter', { target: QTY });
      await app.sleep(2);
      said = `${await toasts()} ${((await app.page.locator(`${MODAL}:visible`).last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ')}`.trim();
    });

    await test.step('5. Read the message and the Qty field', async () => {
      halt(app);
      const qty = await lineQty(app);
      await app.screenshot('TC_MSTR_099_qty_1_5');
      await app.note(`After Qty 1.5 + Enter: Qty '${qty}', message '${said || '(none)'}'`);
      expect(os.num(qty), 'Qty 1.5 is refused or rounded to a whole number').not.toBe(1.5);
      expect(Number.isInteger(os.num(qty)), 'the Qty left on the line is a whole number').toBe(true);
      expect(said, 'a message says decimals are not allowed').toMatch(/decimal/i);
      // QUESTION: the exact message and whether the app blocks or rounds are UNVERIFIED (sheet); any message naming decimals counts.
      await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Close the message (OK)' });
    });

    await test.step('6. Change Qty to 2 and continue; then Esc and discard the bill', async () => {
      if (!(await app.page.locator(`${QTY}:visible`).count())) {
        await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
        await app.sleep(1);
      }
      const toasts = os.watchToasts(app);
      await app.press('Control+a', { target: QTY });
      await app.press('2', { target: QTY, note: 'Qty 2' });
      await app.press('Enter', { target: QTY });
      await app.sleep(2);
      halt(app);
      const qty = await lineQty(app);
      const after = await toasts();
      await app.screenshot('TC_MSTR_099_qty_2');
      expect(os.num(qty), 'Qty 2 is accepted').toBe(2);
      expect(after, 'no decimal message for Qty 2').not.toMatch(/decimal/i);
      await os.home(app);   // Esc, "exit without saving?" Yes: the bill is discarded
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (!itemSaved) return;
      await app.press('Alt+i', { note: 'Item List (clean-up)' });
      await app.waitText('Item List');
      await app.sleep(2);
      await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
      await app.sleep(3);
      await app.click(`xpath=${ITEM_ROW(item)}`, { optional: true, note: `Row ${item}` });
      await app.click(`xpath=${ITEM_ROW(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Delete ${item}` });
      await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Yes' });
      await app.sleep(3);
      await os.home(app);
    });
  }
});

/** Qty of line 1: the open Qty box, else the Qty cell text. */
async function lineQty(app: App): Promise<string> {
  const box = app.page.locator(`${QTY}:visible`);
  if (await box.count()) return (await box.first().inputValue()).trim();
  return (await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]').innerText().catch(() => '')).trim();
}
