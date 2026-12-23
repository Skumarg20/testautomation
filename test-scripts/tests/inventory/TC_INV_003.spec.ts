// TC_INV_003: Barcode field length and case   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet). Setting checked only (never changed): Barcode Management = Yes.
// Test data the script makes itself: a NEW item QA_BC_INV_003_<time>; the lower-case barcode is 'qabc' + 5 clock digits
// (the sheet's qabc12345 could sit on a leftover item of an earlier run), expected upper case 'QABC' + the same digits.
// Field facts (e2e_specs/barcode-generation-scanning.md, read live 2026-10-09 on a Garments company): #txtBarcode
// maxlength 45, texttransform="uppercase".
// QUESTION: whether the STORED value is upper case (CSS text-transform may only change the display) is UNVERIFIED; the
// sheet's expected 3 (Edit/F3 shows QABC12345) is asserted on the box's value.
// Destructive: creates one item and deletes it.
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

const LONG = 'ABCDEFGHIJ1234567890ABCDEFGHIJ1234567890ABCDEF';   // 46 characters (sheet)

test('Barcode field length and case → QA Garment → 46 characters typed, 45 kept → lower-case barcode shown in UPPER CASE → Edit/F3 shows it in upper case',
  { tag: ['@TC_INV_003', '@p2', '@inventory', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_003', createsData: true });
  const item = os.freshName('QA_BC_INV_003');
  const digits = String(Date.now()).slice(-5);
  const lower = `qabc${digits}`;
  const upper = lower.toUpperCase();
  let saved = false;

  try {
    await app.useCompany(CO);
    await app.assertSetting('Barcode Management = Yes');   // precondition, only read

    await test.step('1. Open Master > Inventory Master > Item (Item List)', async () => {
      await itemList(app);
    });

    await test.step('2. Press F2 (or click Create) to open Create Item', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Item');
      await app.sleep(3);
    });

    await test.step('3. In Barcode type 46 characters: ABCDEFGHIJ1234567890ABCDEFGHIJ1234567890ABCDEF', async () => {
      expect(LONG.length, 'the typed text has 46 characters').toBe(46);
      await typeBarcode(app, LONG);
    });

    await test.step('4. Count how many characters the field kept', async () => {
      const kept = await shownBarcode(app);
      await app.note(`Barcode kept ${kept.length} characters: ${kept}`);
      expect(kept.length, 'the Barcode field takes at most 45 characters').toBe(45);
      expect(kept.toUpperCase(), 'the first 45 characters are kept, the 46th is not accepted').toBe(LONG.slice(0, 45));
    });

    await test.step('5. Clear the field and type a lower-case barcode: qabc12345', async () => {
      await typeBarcode(app, lower);
    });

    await test.step('6. Read the case of the text shown in the field', async () => {
      halt(app);
      const box = app.page.locator('#txtBarcode').first();
      const value = (await box.inputValue()).trim();
      const transform = await box.evaluate((e) => getComputedStyle(e).textTransform);
      await app.note(`Barcode value ${JSON.stringify(value)}, text-transform ${transform}`);
      expect(value.toUpperCase(), `the field holds ${upper}`).toBe(upper);
      expect(value === upper || transform === 'uppercase', `lower-case letters are shown in UPPER CASE (${upper})`).toBe(true);
    });

    await test.step('7. Fill the other mandatory fields, press F10 / End (Save), answer No to Opening', async () => {
      await basics(app, item, 100);
      const toasts = os.watchToasts(app);
      await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'F10 / End (Save)' });
      await app.waitText('Do you want to add item Opening', { note: 'Saved: the opening stock question' });
      saved = true;
      await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
      await app.sleep(3);
      halt(app);
      expect(await toasts(), 'the item is saved').toMatch(/Record Saved Successfully/i);
    });

    await test.step('8. Open the item with Edit/F3 and read the Barcode field', async () => {
      await openEdit(app, item);
      expect(await shownBarcode(app), `Edit/F3 shows ${upper}`).toBe(upper);
    });

    await test.step('9. Press Esc, then delete the test item', async () => {
      await closeForm(app);
      await deleteItem(app, item);
      saved = false;
      await itemList(app, item);
      await app.assertNotVisible(`xpath=${ROW(item)}`, { note: 'test item deleted' });
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (saved) await deleteItem(app, item);
      await os.home(app);
    });
  }
});
