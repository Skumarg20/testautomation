// TC_INV_010: Scan the barcode of an item with no stock   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet). Settings checked only (never changed): Pick item from barcode = Yes, Barcode Management = Yes.
// The negative-stock setting is READ (precondition 5: "it decides the result"): Control Room 'Negative stock allowed'
// (label as sales/TC_CSAL_078, passed).
// Test data the script makes itself (precondition 4): a NEW item QA_BC_INV_010_<time> with a NEW barcode 9<7 clock digits>
// (replaces the sheet's 98765433) and no opening stock. Deleted at the end. Party QA_Party_Debtor (created when missing).
// Expected (sheet): either an alert ("stock not available" / "Barcode Not Available") and no line, or the item loads with
// stock going negative - which one follows the negative-stock setting: No -> the alert and no line; Yes / Item wise -> the
// item loads. A different item must never be loaded.
// QUESTION: the intended behaviour and the controlling setting are UNVERIFIED (spec D5 saw both outcomes on one company).
// Destructive: creates one item (deleted); the bill is never saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Garment';
const MODAL = 'ngb-modal-window';
const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${n}"]]`;
const DUP = /duplicate\s*barcode|barcode\s*already\s*exists|duplicate/i;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const freshBarcode = () => `9${String(Date.now()).slice(-7)}`;

async function itemList(app: App, search = ''): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  if (search) {
    await app.fill(SEARCH, search, { note: `Search ${search}` });
    await app.sleep(3);
  }
}

async function typeBarcode(app: App, code: string): Promise<void> {
  await app.click('#txtBarcode', { note: 'Barcode field' });
  await app.press('Control+a', { target: '#txtBarcode' });
  await app.press('Backspace', { target: '#txtBarcode' });
  for (const ch of code) await app.press(ch, { target: '#txtBarcode', note: `Barcode ${code}` });
  await app.sleep(1);
}

/** Mandatory fields of Basic Info: Product, Unit PCS, first HSN/SAC, first tax category, Company Others, Sale rate. */
async function basics(app: App, name: string, rate: number): Promise<void> {
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code (shown by a setting): the name' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category (GST %) list' });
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
  await app.fill('#txtratea', rate, { note: `Sale rate ${rate}` });
}

async function openEdit(app: App, name: string): Promise<void> {
  await itemList(app, name);
  await app.click(`xpath=${ROW(name)}//div[@col-id="Product"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit (F3) ${name}` });
  await app.waitText('Modify Item');
  await app.sleep(2);
}

async function deleteItem(app: App, name: string): Promise<void> {
  await itemList(app, name);
  await app.click(`xpath=${ROW(name)}//div[@col-id="Product"]`, { optional: true, note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Delete ${name}` });
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Yes' });
  await app.sleep(3);
}

/** Item List > F2 > Barcode `barcode` > mandatory fields > Save > No opening. Returns the toasts seen after the save. */
async function createItem(app: App, name: string, barcode: string, rate = 100): Promise<string> {
  await itemList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
  await typeBarcode(app, barcode);
  await basics(app, name, rate);
  const toasts = os.watchToasts(app);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'F10 / End (Save)' });
  await app.waitText('Do you want to add item Opening', { note: 'Saved: the opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  return toasts();
}

/** Barcode shown in the open Create / Modify Item form. */
async function shownBarcode(app: App): Promise<string> {
  halt(app);
  return (await app.page.locator('#txtBarcode').first().inputValue()).trim();
}

/** Esc out of the open item form (Yes when asked). */
async function closeForm(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1);
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true });
  await app.sleep(1.5);
}

import * as cr from '../../lib/controlRoom';

const PARTY = 'QA_Party_Debtor';
const lineCell = (app: App, col: string) => app.page.locator(`xpath=(//div[@row-index="0"]//div[@col-id="${col}"])[1]`).innerText().then((t) => t.trim()).catch(() => '');

async function leave(app: App): Promise<void> {
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.clickText('Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

test('Scan the barcode of an item with no stock → QA Garment → new item with a barcode, no stock → Sale Bill: scan it → negative not allowed: alert and no line; allowed: the item loads → never a different item',
  { tag: ['@TC_INV_010', '@p2', '@inventory', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_010', createsData: true });
  const item = os.freshName('QA_BC_INV_010');
  const barcode = freshBarcode();
  let saved = false;
  let negative = '';
  let toasts = async () => '';

  try {
    await app.useCompany(CO);
    await app.assertSetting('Pick item from barcode = Yes');   // precondition, only read
    await app.assertSetting('Barcode Management = Yes');       // precondition, only read
    halt(app);
    negative = (await cr.readSetting(app.page, 'Negative stock allowed')).value.trim();
    await app.note(`Control Room 'Negative stock allowed' = ${negative}`);
    const made = await createItem(app, item, barcode);   // precondition 4: no opening stock
    saved = true;
    if (!app.failed) expect(made, 'the stock-less item is saved').toMatch(/Record Saved Successfully/i);

    await test.step('1. Open Sale > Bill (Alt+N); a new "Sale Bill" tab opens', async () => {
      await os.home(app);
      await app.openScreen('sale_bill', { note: 'Sale > Bill (Alt+N)' });
      await app.waitText('Invoice Value');
      await app.sleep(4);
    });

    await test.step('2. In Party type a debtor / cash party name and pick it in "Select Party"', async () => {
      await app.click('[formcontrolname="ledgerName"]', { note: 'Party' });
      await app.press('Space', { unlessText: 'Select Party', note: 'Open Select Party' });
      await app.waitText('Select Party');
      await app.sleep(1.5);
      await app.fill(`xpath=//${MODAL}//input[@id="SearchBox"]`, PARTY, { insideModal: true, note: `Search ${PARTY}` });
      await app.sleep(2.5);
      if (!app.failed && !(await app.page.locator(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="${PARTY}"]`).count())) {
        await app.note(`TEST DATA: ${PARTY} is missing: creating it`);
        await os.createParty(app, PARTY);
      } else {
        await os.pickParty(app, PARTY);
      }
      await app.assertValue('[formcontrolname="ledgerName"]', PARTY, { note: `Party ${PARTY}` });
    });

    await test.step('3. Press Enter until the cursor is in the Barcode cell of the first grid row (if focus stops on Store, press Enter there)', async () => {
      for (let i = 0; i < 4 && !app.failed; i++) {
        if (await app.page.locator('#txt-tmp_barcode-0:focus').count()) break;
        await app.press('Enter', { note: 'Enter (towards the Barcode cell)' });
        await app.sleep(1);
      }
      if (!app.failed && !(await app.page.locator('#txt-tmp_barcode-0:focus').count())) {
        await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'Barcode cell of line 1' });
      }
      await app.assertVisible('#txt-tmp_barcode-0', { note: 'the Barcode cell of line 1 is being edited' });
    });

    await test.step('4. Type 98765433 in the Barcode cell and press Enter', async () => {
      toasts = os.watchToasts(app);
      await app.fill('#txt-tmp_barcode-0', barcode, { note: `Scan ${barcode} (the stock-less item)` });
      await app.press('Enter', { target: '#txt-tmp_barcode-0' });
      await app.sleep(3);
    });

    await test.step('5. Read any alert and look at the line', async () => {
      halt(app);
      const windows = (await app.page.locator(`${MODAL}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ');
      const said = `${await toasts()} | ${windows}`.replace(/\s+/g, ' ');
      const line = await lineCell(app, 'itemLinkID');
      await app.note(`Negative stock allowed = ${negative}; app said: ${said}; line 1 item: ${JSON.stringify(line)}`);
      test.info().annotations.push({ type: 'result', description: `negative stock = ${negative}; alert: ${said.slice(0, 200)}; line: ${line || '(none)'}` });
      await app.screenshot('TC_INV_010_scan');
      expect(line === '' || line === item, `a different item is never loaded (line 1 = ${JSON.stringify(line)})`).toBe(true);
      if (/^no$/i.test(negative)) {
        expect(said, 'negative stock not allowed: an alert ("stock not available" / "Barcode Not Available")').toMatch(/stock not available|Barcode Not Available|not available/i);
        expect(line, 'and no line').toBe('');
      } else {
        expect(line, `negative stock allowed (${negative}): the item loads (stock goes negative)`).toBe(item);
      }
    });

    await test.step('6. Leave the bill without saving; delete the test item', async () => {
      await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Close the alert (OK)' });
      await leave(app);
      await deleteItem(app, item);
      saved = false;
      await itemList(app, item);
      await app.assertNotVisible(`xpath=${ROW(item)}`, { note: 'test item deleted' });
    });
  } finally {
    await app.cleanup(async () => {
      await leave(app);
      if (saved) await deleteItem(app, item);
      await os.home(app);
    });
  }
});
