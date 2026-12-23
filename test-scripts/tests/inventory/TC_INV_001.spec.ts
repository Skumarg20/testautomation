// TC_INV_001: Type a barcode in Create Item > Barcode and save the item   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet). Setting checked only (never changed): Barcode Management = Yes (Barcode Management area is
// treated as one-way, artifacts/convert/REPORT.md).
// Test data the script makes itself: a NEW item QA_BC_INV_001_A_<time> with a NEW 8-digit barcode 9<7 clock digits>
// (the sheet's 98765432 is replaced: a leftover item of an earlier run could already carry it). Unit PCS, the first
// HSN/SAC and tax category of the lists, Company Others, Sale rate 100, no opening stock. Deleted at the end.
// Screens: Create Item as masters/TC_MSTR_099 and lib/testData.ensureItem; Barcode box #txtBarcode (maxlength 45, upper
// case, e2e_specs/barcode-generation-scanning.md); Item List row Edit (Grideditbtn) / Delete (Griddeletetbtn).
// QUESTION: on QA Garment (Barcode Required = Parameter wise) it is not seen live whether Create Item shows #txtBarcode;
// the spec fails if it does not.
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

test('Type a barcode in Create Item > Barcode and save the item → QA Garment → new item with a new barcode → saved "Record Saved Successfully", listed → Edit/F3 shows the same barcode, no duplicate message',
  { tag: ['@TC_INV_001', '@p2', '@inventory', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_001', createsData: true });
  const item = os.freshName('QA_BC_INV_001_A');
  const barcode = freshBarcode();
  let saved = false;
  let said = '';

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

    await test.step(`3. Click the Barcode field (first field of Basic Info) and type 98765432`, async () => {
      // the run's own barcode (see the data note at the top)
      await typeBarcode(app, barcode);
      await app.assertValue('#txtBarcode', barcode);
    });

    await test.step('4. In Basic Info fill the mandatory fields: Product name (e.g. QA-BC-<date>-A), Unit, HSN/SAC, GST %, Sale rate', async () => {
      await basics(app, item, 100);
    });

    let toasts = async () => '';
    await test.step('5. Press F10 / End (Save)', async () => {
      toasts = os.watchToasts(app);
      await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'F10 / End (Save)' });
      await app.waitText('Do you want to add item Opening', { note: 'Saved: the opening stock question' });
      saved = true;
    });

    await test.step('6. When asked to add Opening stock, answer No', async () => {
      await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
      await app.sleep(3);
    });

    await test.step('7. Read the message shown after save', async () => {
      halt(app);
      said = await toasts();
      await app.note(`Messages after save: ${said || '(none)'}`);
      expect(said, 'toast "Record Saved Successfully"').toMatch(/Record Saved Successfully/i);
      expect(said, 'no duplicate-barcode message').not.toMatch(DUP);
    });

    await test.step('8. In Item List search the new Product name and click Edit (F3) on its row', async () => {
      await itemList(app, item);
      await app.assertVisible(`xpath=${ROW(item)}`, { note: 'the item appears in Item List' });
      await openEdit(app, item);
    });

    await test.step('9. Read the Barcode field', async () => {
      halt(app);
      const shown = (await app.page.locator('#txtBarcode').first().inputValue()).trim();
      expect(shown, `Edit/F3 shows exactly ${barcode}`).toBe(barcode);
    });

    await test.step('10. Press Esc to close without changes; afterwards delete the test item (Delete on its row, confirm Yes)', async () => {
      await app.press('Escape', { note: 'Esc: close without changes' });
      await app.sleep(1);
      await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true });
      await deleteItem(app, item);
      saved = false;
      await itemList(app, item);
      await app.assertNotVisible(`xpath=${ROW(item)}`, { note: 'the test item is deleted' });
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (saved) await deleteItem(app, item);
      await os.home(app);
    });
  }
});
