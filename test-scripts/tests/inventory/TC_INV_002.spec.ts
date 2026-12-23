// TC_INV_002: Numbering Style = Automatic: open Create Item   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet).
// Settings: the sheet's steps 1-2 SET "Barcode Numbering Style" = Automatic and "Barcode Required" = Master wise. Both sit in
// the Barcode Management area, which is treated as one-way and never changed by a script (REPORT.md: TC_GARM_025/031/046).
// Here they are only CHECKED (app.assertSetting): the test fails until a QA company has them (QA Garment's baseline is
// Barcode Required = Parameter wise). NEEDS USER DECISION (a QA company with these barcode settings).
// "Pattern Start From" is read from the Control Room (sheet precondition: note its value).
// Test data the script makes itself: two NEW items QA_BC_INV_002_1/_2_<time> (barcode from the app), Unit PCS, first
// HSN/SAC and tax category, Company Others, Sale rate 100, no opening stock. Both deleted at the end.
// QUESTION: spec D1 (e2e_specs/barcode-generation-scanning.md) saw the Barcode EMPTY and EDITABLE with Automatic + Batch
// wise; whether it is pre-filled with Master wise is UNVERIFIED. The sheet's expected is asserted.
// QUESTION: "starts from the Pattern Start From value" is read as: the barcode is a number not below that value.
// Destructive: creates two items and deletes them; no setting is changed.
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

test('Numbering Style = Automatic: open Create Item → QA Garment (Automatic, Master wise) → Barcode pre-filled from the pattern and disabled → saved item keeps it → next Create Item shows previous + 1',
  { tag: ['@TC_INV_002', '@p2', '@inventory', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_002', createsData: true });
  const first = os.freshName('QA_BC_INV_002_1');
  let firstSaved = false;
  let code1 = '';
  let start = '';

  try {
    await app.useCompany(CO);
    await app.assertSetting('Barcode Management = Yes');   // precondition, only read

    await test.step('1. Open Control Room (gear icon at the top) > Configure, and type the setting name in Search: "Barcode Numbering Style"; select Automatic, click Save, confirm Yes, Yes', async () => {
      // checked, not set (one-way area: see the header)
      await app.assertSetting('Barcode Numbering Style = Automatic');
      halt(app);
      start = (await cr.readSetting(app.page, 'Pattern Start From')).value.trim();
      await app.note(`Pattern Start From = ${JSON.stringify(start)}`);
      expect(start, '"Pattern Start From" has a value').toMatch(/\d/);
    });

    await test.step('2. Open Control Room (gear icon at the top) > Configure, and type the setting name in Search: "Barcode Required"; select Master wise and Save if it is different', async () => {
      await app.assertSetting('Barcode Required = Master wise');
    });

    await test.step('3. Reload the page (F5) so the screens read the new settings', async () => {
      await app.reload();
      await os.home(app);
    });

    await test.step('4. Open Master > Inventory Master > Item (Item List)', async () => {
      await itemList(app);
    });

    await test.step('5. Press F2 (or click Create) to open Create Item', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Item');
      await app.sleep(3);
    });

    await test.step('6. Read the Barcode field: note its value and try to type in it', async () => {
      code1 = await shownBarcode(app);
      await app.note(`Barcode pre-filled: ${JSON.stringify(code1)}`);
      expect(code1, 'Barcode field is pre-filled (a number)').toMatch(/^\d+$/);
      expect(BigInt(code1) >= BigInt(start.replace(/\D/g, '') || '0'), `barcode ${code1} starts from the "Pattern Start From" value ${start}`).toBe(true);
      await app.assertDisabled('#txtBarcode', { note: 'Barcode field is disabled (cannot type)' });
    });

    await test.step('7. Fill the other mandatory fields, press F10 / End (Save), answer No to Opening', async () => {
      await basics(app, first, 100);
      const toasts = os.watchToasts(app);
      await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'F10 / End (Save)' });
      await app.waitText('Do you want to add item Opening', { note: 'Saved: the opening stock question' });
      firstSaved = true;
      await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
      await app.sleep(3);
      halt(app);
      expect(await toasts(), 'the item is saved').toMatch(/Record Saved Successfully/i);
      // expected 2: Edit/F3 shows the same barcode
      await openEdit(app, first);
      expect(await shownBarcode(app), `the saved item keeps barcode ${code1}`).toBe(code1);
      await closeForm(app);
    });

    await test.step('8. Press F2 again to open a second Create Item and read the Barcode field', async () => {
      await itemList(app);
      await app.press('F2', { note: 'Create/F2 (second item)' });
      await app.waitText('Create Item');
      await app.sleep(3);
      const code2 = await shownBarcode(app);
      await app.note(`Second Create Item barcode: ${JSON.stringify(code2)}`);
      expect(code2, 'second barcode is a number').toMatch(/^\d+$/);
      expect(BigInt(code2), `the next number of the series (${code1} + 1)`).toBe(BigInt(code1) + 1n);
    });

    await test.step('9. Press Esc; delete both test items; restore the original Control Room values', async () => {
      await closeForm(app);   // the second item is never saved
      await deleteItem(app, first);
      firstSaved = false;
      await itemList(app, first);
      await app.assertNotVisible(`xpath=${ROW(first)}`, { note: 'test item deleted' });
      // no Control Room value was changed by this script (checked only)
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (firstSaved) await deleteItem(app, first);
      await os.home(app);
    });
  }
});
