// TC_INV_006: Delete an item, then reuse its barcode on a new item (duplicates not allowed)   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet). Setting checked only: Barcode Management = Yes.
// Setting changed (precondition 5): "Barcode Duplicate allowed?" (select#ddl1006, Item Master setting; set live by
// sales/TC_SALE_166, passed) = No with app.setSetting; the fixture puts the original value back, pass or fail.
// Test data the script makes itself (precondition 6): item A QA_BC_INV_006_A_<time> with a NEW barcode 9<7 clock digits>
// (replaces the sheet's 98765432) and NO opening stock; item C QA_BC_INV_006_C_<time>. C is deleted at the end.
// Expected (sheet): reuse is allowed; "Duplicate Barcode Not Allowed" here reproduces defect MB-035359 (the test then fails).
// Destructive: creates two items and deletes them; changes one setting (put back).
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

test('Delete an item, then reuse its barcode on a new item (duplicates not allowed) → QA Garment, Duplicate allowed? = No → item A with a barcode, deleted → item C with that barcode saves "Record Saved Successfully" and keeps it (no "Duplicate Barcode Not Allowed", MB-035359)',
  { tag: ['@TC_INV_006', '@p2', '@inventory', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_006', createsData: true });
  const itemA = os.freshName('QA_BC_INV_006_A');
  const itemC = os.freshName('QA_BC_INV_006_C');
  const barcode = freshBarcode();
  let aSaved = false;
  let cSaved = false;
  let toasts = async () => '';

  try {
    await app.useCompany(CO);
    await app.assertSetting('Barcode Management = Yes');   // precondition, only read
    await app.setSetting('Barcode Duplicate allowed? = No');   // precondition 5 (put back by the fixture)
    await app.reload();
    const madeA = await createItem(app, itemA, barcode);    // precondition 6: item A, no opening stock
    aSaved = true;
    if (!app.failed) expect(madeA, 'item A is saved').toMatch(/Record Saved Successfully/i);

    await test.step('1. Open Master > Inventory Master > Item', async () => {
      await itemList(app);
    });

    await test.step('2. Search item A, click Delete on its row and confirm Yes', async () => {
      await app.fill(SEARCH, itemA, { note: `Search ${itemA}` });
      await app.sleep(3);
      await app.click(`xpath=${ROW(itemA)}//div[@col-id="Product"]`, { note: `Row ${itemA}` });
      await app.click(`xpath=${ROW(itemA)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${itemA}` });
      await app.waitText('Are you sure you want to delete the selected Record?');
      await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Yes' });
      await app.sleep(3);
      aSaved = false;
    });

    await test.step('3. Search again: item A must not be listed', async () => {
      await itemList(app, itemA);
      await app.assertNotVisible(`xpath=${ROW(itemA)}`, { note: 'item A is not listed' });
    });

    await test.step('4. Press F2 to open Create Item', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Item');
      await app.sleep(3);
    });

    await test.step("5. In Barcode type 98765432 (the deleted item's barcode)", async () => {
      await typeBarcode(app, barcode);   // item A's barcode (see the data note)
    });

    await test.step('6. Fill the other mandatory fields with a new Product name QA-BC-<date>-C', async () => {
      await basics(app, itemC, 100);
    });

    await test.step('7. Press F10 / End (Save) and read the message; answer No to Opening', async () => {
      toasts = os.watchToasts(app);
      await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'F10 / End (Save)' });
      await app.sleep(3);
      halt(app);
      const windows = (await app.page.locator(`${MODAL}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');
      expect(`${await toasts()} | ${windows}`, 'no "Duplicate Barcode Not Allowed" message (MB-035359)').not.toMatch(/Duplicate Barcode Not Allowed|duplicate/i);
      await app.waitText('Do you want to add item Opening', { note: 'Saved: the opening stock question' });
      cSaved = true;
      await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
      await app.sleep(3);
      halt(app);
      const said = await toasts();
      await app.note(`After saving C: ${said || '(none)'}`);
      expect(said, 'Save is allowed: "Record Saved Successfully"').toMatch(/Record Saved Successfully/i);
      expect(said, 'no "Duplicate Barcode Not Allowed" message').not.toMatch(/duplicate/i);
      // item C is listed with barcode 98765432
      await itemList(app, itemC);
      await app.assertVisible(`xpath=${ROW(itemC)}`, { note: 'item C is listed' });
      await openEdit(app, itemC);
      expect(await shownBarcode(app), `item C has barcode ${barcode}`).toBe(barcode);
      await closeForm(app);
    });

    await test.step('8. Delete the new item and restore the Control Room value', async () => {
      await deleteItem(app, itemC);
      cSaved = false;
      await itemList(app, itemC);
      await app.assertNotVisible(`xpath=${ROW(itemC)}`, { note: 'item C deleted' });
      // the setting is put back by the fixture (app.setSetting journal)
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (cSaved) await deleteItem(app, itemC);
      if (aSaved) await deleteItem(app, itemA);
      await os.home(app);
    });
  }
});
