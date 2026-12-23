// TC_INV_004: Duplicate allowed = No: save a second item with an existing barcode   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet). Setting checked only: Barcode Management = Yes.
// Setting changed: "Barcode Duplicate allowed?" (select#ddl1006, an Item Master setting, not the Barcode Management area;
// set live by sales/TC_SALE_166, passed) = No with app.setSetting; the fixture puts the original value back, pass or fail.
// Test data the script makes itself (precondition 5): item A QA_BC_INV_004_A_<time> with a NEW barcode 9<7 clock digits>
// (the sheet's 98765432 is replaced: leftovers of earlier runs could carry it), no opening stock; item B
// QA_BC_INV_004_B_<time> with the same barcode. Both deleted at the end (B only if the app saved it).
// QUESTION: refusal text is UNVERIFIED (sheet: like "Duplicate Barcode Not Allowed"; MB-038597 wants "Barcode already exists
// for item: <A>"); either form is accepted. Spec D2 saw the refusal intermittently (saved 3 times, refused 2).
// Destructive: creates items and deletes them; changes one setting (put back).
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

const REFUSED = /Duplicate Barcode Not Allowed|Barcode already exists|duplicate\s*barcode/i;

test('Duplicate allowed = No: save a second item with an existing barcode → QA Garment → item A with a barcode → Duplicate allowed? = No → item B with the same barcode → save refused with a duplicate-barcode message, B not listed, A unchanged',
  { tag: ['@TC_INV_004', '@p2', '@inventory', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_004', createsData: true });
  const itemA = os.freshName('QA_BC_INV_004_A');
  const itemB = os.freshName('QA_BC_INV_004_B');
  const barcode = freshBarcode();
  let aSaved = false;
  let said = '';

  try {
    await app.useCompany(CO);
    await app.assertSetting('Barcode Management = Yes');   // precondition, only read
    // precondition 5: item A with the barcode, no opening stock
    const madeA = await createItem(app, itemA, barcode);
    aSaved = true;
    if (!app.failed) expect(madeA, 'item A is saved').toMatch(/Record Saved Successfully/i);

    await test.step('1. Open Control Room (gear icon at the top) > Configure, and type the setting name in Search: "Barcode Duplicate allowed?"', async () => {
      await os.home(app);
    });

    await test.step('2. Select No, click Save and confirm Yes, Yes', async () => {
      await app.setSetting('Barcode Duplicate allowed? = No');
      await app.assertSetting('Barcode Duplicate allowed? = No');
    });

    await test.step('3. Reload the page (F5)', async () => {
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

    await test.step('6. In Barcode type the same barcode 98765432', async () => {
      await typeBarcode(app, barcode);   // item A's barcode (see the data note)
    });

    await test.step('7. Fill the other mandatory fields with a new Product name QA-BC-<date>-B', async () => {
      await basics(app, itemB, 100);
    });

    await test.step('8. Press F10 / End (Save)', async () => {
      const toasts = os.watchToasts(app);
      await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'F10 / End (Save)' });
      await app.sleep(4);
      halt(app);
      const windows = (await app.page.locator(`${MODAL}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');
      said = `${await toasts()} | ${windows}`;
    });

    await test.step('9. Read the message shown', async () => {
      halt(app);
      await app.note(`After saving B: ${said}`);
      await app.screenshot('TC_INV_004_refused');
      expect(said, 'Save is refused with a duplicate-barcode message').toMatch(REFUSED);
      expect(said, 'no save message for B').not.toMatch(/Record Saved Successfully/i);
      expect(said, 'B is not saved (no opening stock question)').not.toMatch(/Do you want to add item Opening/i);
      await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Close the message (OK)' });
    });

    await test.step('10. Press Esc, open Item List and search QA-BC-<date>-B', async () => {
      await closeForm(app);
      await itemList(app, itemB);
      await app.assertNotVisible(`xpath=${ROW(itemB)}`, { note: 'QA-BC-<date>-B is NOT listed in Item List' });
      // expected 3: item A is unchanged
      await openEdit(app, itemA);
      expect(await shownBarcode(app), `item A still has barcode ${barcode}`).toBe(barcode);
      await closeForm(app);
    });

    await test.step('11. Delete the test items and set "Barcode Duplicate allowed?" back to its original value', async () => {
      await deleteItem(app, itemB);   // only there if the app wrongly saved it (every step optional)
      await deleteItem(app, itemA);
      aSaved = false;
      await itemList(app, itemA);
      await app.assertNotVisible(`xpath=${ROW(itemA)}`, { note: 'item A deleted' });
      // the setting is put back to its original value by the fixture (app.setSetting journal)
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteItem(app, itemB);
      if (aSaved) await deleteItem(app, itemA);
      await os.home(app);
    });
  }
});
