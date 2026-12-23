// TC_INV_005: Duplicate allowed = Yes: second item with the same barcode   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet). Setting checked only: Barcode Management = Yes.
// Setting changed: "Barcode Duplicate allowed?" (select#ddl1006, Item Master setting; set live by sales/TC_SALE_166, passed)
// = Yes with app.setSetting; the fixture puts the original value back, pass or fail.
// Test data the script makes itself (precondition 5): item A QA_BC_INV_005_A_<time> with a NEW barcode 9<7 clock digits>
// (replaces the sheet's 98765432), item B QA_BC_INV_005_B_<time> with the same barcode. Both deleted at the end.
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

test('Duplicate allowed = Yes: second item with the same barcode → QA Garment → item A with a barcode → Duplicate allowed? = Yes → item B with the same barcode saves ("Record Saved Successfully", no duplicate message) → both items keep the barcode',
  { tag: ['@TC_INV_005', '@p2', '@inventory', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_005', createsData: true });
  const itemA = os.freshName('QA_BC_INV_005_A');
  const itemB = os.freshName('QA_BC_INV_005_B');
  const barcode = freshBarcode();
  let aSaved = false;
  let bSaved = false;
  let toasts = async () => '';

  try {
    await app.useCompany(CO);
    await app.assertSetting('Barcode Management = Yes');   // precondition, only read
    const madeA = await createItem(app, itemA, barcode);   // precondition 5: item A with the barcode
    aSaved = true;
    if (!app.failed) expect(madeA, 'item A is saved').toMatch(/Record Saved Successfully/i);

    await test.step('1. Open Control Room (gear icon at the top) > Configure, and type the setting name in Search: "Barcode Duplicate allowed?"', async () => {
      await os.home(app);
    });

    await test.step('2. Select Yes, click Save, confirm Yes, Yes; reload (F5)', async () => {
      await app.setSetting('Barcode Duplicate allowed? = Yes');
      await app.assertSetting('Barcode Duplicate allowed? = Yes');
      await app.reload();
      await os.home(app);
    });

    await test.step('3. Open Master > Inventory Master > Item (Item List)', async () => {
      await itemList(app);
    });

    await test.step('4. Press F2 (or click Create) to open Create Item', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Item');
      await app.sleep(3);
    });

    await test.step('5. In Barcode type the same barcode 98765432', async () => {
      await typeBarcode(app, barcode);   // item A's barcode (see the data note)
    });

    await test.step('6. Fill the other mandatory fields with a new Product name QA-BC-<date>-B', async () => {
      await basics(app, itemB, 100);
    });

    await test.step('7. Press F10 / End (Save); answer No to Opening', async () => {
      toasts = os.watchToasts(app);
      await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'F10 / End (Save)' });
      await app.waitText('Do you want to add item Opening', { note: 'Saved: the opening stock question' });
      bSaved = true;
      await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
      await app.sleep(3);
      halt(app);
      const said = await toasts();
      await app.note(`After saving B: ${said || '(none)'}`);
      expect(said, 'toast "Record Saved Successfully"').toMatch(/Record Saved Successfully/i);
      expect(said, 'no duplicate message').not.toMatch(/duplicate/i);
    });

    await test.step('8. Search QA-BC-<date>-B in Item List and open it with Edit/F3', async () => {
      await itemList(app, itemB);
      await app.assertVisible(`xpath=${ROW(itemB)}`, { note: 'QA-BC-<date>-B is listed' });
      await openEdit(app, itemB);
      expect(await shownBarcode(app), `Edit/F3 of B shows barcode ${barcode}`).toBe(barcode);
      await closeForm(app);
      await openEdit(app, itemA);
      expect(await shownBarcode(app), `item A still has barcode ${barcode}`).toBe(barcode);
      await closeForm(app);
    });

    await test.step('9. Delete both test items; restore the original Control Room value', async () => {
      await deleteItem(app, itemB);
      bSaved = false;
      await deleteItem(app, itemA);
      aSaved = false;
      await itemList(app, 'QA_BC_INV_005');
      await app.assertNotVisible(`xpath=${ROW(itemA)}`, { note: 'item A deleted' });
      await app.assertNotVisible(`xpath=${ROW(itemB)}`, { note: 'item B deleted' });
      // the setting is put back by the fixture (app.setSetting journal)
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (bSaved) await deleteItem(app, itemB);
      if (aSaved) await deleteItem(app, itemA);
      await os.home(app);
    });
  }
});
