// TC_INV_007: Edit an item and keep its own barcode   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet). Setting checked only: Barcode Management = Yes.
// Setting changed (precondition 4): "Barcode Duplicate allowed?" (select#ddl1006, Item Master setting; set live by
// sales/TC_SALE_166, passed) = No with app.setSetting; the fixture puts the original value back, pass or fail.
// Test data the script makes itself (precondition 5): item A QA_BC_INV_007_A_<time> with a NEW barcode 9<7 clock digits>
// (replaces the sheet's 98765432), Sale rate 100 (the edit makes it 101 = Sale rate + 1). Deleted at the end.
// Sale rate box: #txtratea (inventory/TC_INV_024, passed).
// Destructive: creates one item, edits and deletes it; changes one setting (put back).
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

test('Edit an item and keep its own barcode → QA Garment, Duplicate allowed? = No → item A (barcode, Sale rate 100) → Edit/F3, Sale rate 101 → F10 saved, no "Duplicate barcode" pop-up (MB-031744) → barcode unchanged, Sale rate 101',
  { tag: ['@TC_INV_007', '@p2', '@inventory', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_007', createsData: true });
  const itemA = os.freshName('QA_BC_INV_007_A');
  const barcode = freshBarcode();
  const rate = 100;
  let aSaved = false;
  let said = '';

  try {
    await app.useCompany(CO);
    await app.assertSetting('Barcode Management = Yes');   // precondition, only read
    await app.setSetting('Barcode Duplicate allowed? = No');   // precondition 4 (put back by the fixture)
    await app.reload();
    const madeA = await createItem(app, itemA, barcode, rate);   // precondition 5
    aSaved = true;
    if (!app.failed) expect(madeA, 'item A is saved').toMatch(/Record Saved Successfully/i);

    await test.step('1. Open Master > Inventory Master > Item', async () => {
      await itemList(app);
    });

    await test.step('2. Search item A and click Edit (F3) on its row', async () => {
      await openEdit(app, itemA);
    });

    await test.step('3. Leave Barcode as 98765432; change only another field, e.g. Sale rate + 1', async () => {
      expect(await shownBarcode(app), `Barcode is ${barcode}`).toBe(barcode);
      await app.press('Control+a', { target: '#txtratea' });
      await app.fill('#txtratea', rate + 1, { note: `Sale rate ${rate} + 1 = ${rate + 1}` });
    });

    await test.step('4. Press F10 / End (Save)', async () => {
      const toasts = os.watchToasts(app);
      await app.click('xpath=//button[contains(normalize-space(.),"Save") or contains(normalize-space(.),"Update")]', { note: 'F10 / End (Save)' });
      await app.sleep(4);
      await app.click('#btnNo', { insideModal: true, optional: true, ifText: 'Do you want to add item Opening', note: 'No opening stock (when asked)' });
      await app.sleep(1);
      halt(app);
      const windows = (await app.page.locator(`${MODAL}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');
      said = `${await toasts()} | ${windows}`;
    });

    await test.step('5. Read the message; reopen the item with Edit/F3', async () => {
      halt(app);
      await app.note(`After the update: ${said}`);
      expect(said, 'the update is saved (saved message)').toMatch(/(saved|updated)\s*successfully/i);
      expect(said, 'no "Duplicate barcode" / "Duplicate barcode is found" pop-up').not.toMatch(/duplicate\s*barcode/i);
      await openEdit(app, itemA);
      expect(await shownBarcode(app), `Barcode is still ${barcode}`).toBe(barcode);
      const shownRate = os.num(await app.page.locator('#txtratea').first().inputValue());
      expect(shownRate, `the new Sale rate ${rate + 1} is shown`).toBe(rate + 1);
      await closeForm(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (aSaved) await deleteItem(app, itemA);
      await os.home(app);
    });
  }
});
