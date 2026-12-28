// TC_MSTR_101: Item created in company A absent from company B   (P2)
// Source: D:\Merged_Test_Cases.xlsx (Tester Priyanka, remark "Working fine") + test-cases/library/masters.yaml.
// Steps (sheet): A: Master > Inventory Master > Item > F2 > QA-<run>-Item (Unit PCS, HSN, Tax GST 12%, Company Others) >
// F10; switch to B from the Organisation List; B: Item List, type the name key by key in Search; Sale > Bill in B,
// search the item in Product; back to A, search again, then delete the item.
// Expected (sheet): company B - item not found in the Item List nor on the bill; company A - item found.
// Companies: A = QA GST Billing General, B = QA Computer Hardware. The sheet names A = QA Billing General and B = QA Grocery;
// the run login (anuj) has no QA Grocery and its QA Billing General opens a sale bill on Cash Account, so two QA
// companies every QA login has are used (both are separate companies, which is all the case needs).
// Screens / ids: Create Item keys as the passed TC_MSTR_096 (Tax Category typed and picked from its list) and
// lib/testData.ensureItem (HSN Space/Enter, Company Others from 'Select Agency'); sale bill Alt+N, line 1 Space opens
// 'Select Item' with input#searchItems (lib/outstandingSteps.itemLine); item row Delete Griddeletetbtn* (TC_MSTR_162).
// Test data the script makes itself: a NEW item QA-<ddHHmmss>-Item per run, deleted at the end (no opening stock, no bill).
// Destructive: creates one item in company A and deletes it; the bill in B is never saved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const A = 'QA GST Billing General';
const B = 'QA Computer Hardware';
const M = 'ngb-modal-window';
const SEARCH = 'input[placeholder="Search here.."]';
const YES = `${M} #btnYes >> visible=true`;
const TAX = 'GST Sale - 12%';
const PARTY = 'QA_Party_Debtor';
const itemRow = (item: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/** Master > Inventory Master > Item (Alt+I): the 'Item List'. */
async function itemList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(3);
}

/** Type `name` key by key in the Item List Search box (as the sheet says), then let the list filter. */
// live 25-Dec-2026 (run 1, anuj): the last key ('m') was lost while the list filtered on each key; the missing end of
// the name is typed again, key by key, until the box holds all of it (a QA would retype the lost letter).
// run 2: clearing the box with fill('') sends a Delete key, and the Item List took it as "delete the selected Record"
// (a confirmation popped up): the box is never cleared with Delete - Control+A and the typed keys replace the text.
async function searchKeyByKey(app: App, name: string): Promise<void> {
  const box = app.page.locator(SEARCH).first();
  await app.click(SEARCH, { note: 'Item List Search' });
  await box.press('Control+a');
  await box.pressSequentially(name, { delay: 100 });
  await app.sleep(3);
  let got = (await box.inputValue()).trim();
  for (let k = 0; k < 3 && got !== name && name.startsWith(got); k++) {
    await box.click();
    await box.press('End');
    await box.pressSequentially(name.slice(got.length), { delay: 200 });
    await app.sleep(3);
    got = (await box.inputValue()).trim();
  }
  await app.note(`Search typed key by key: '${got}'`);
  await noDeleteConfirmation(app);
  expect(got, 'the Search box holds the whole name').toBe(name);
}

/** Safety: a "delete the selected Record?" confirmation must never be open here: answered No, and the test fails. */
async function noDeleteConfirmation(app: App): Promise<void> {
  const ask = app.page.locator(`${M}:visible`).filter({ hasText: /delete the selected Record/i });
  if (await ask.count()) {
    await ask.locator('#btnNo').first().click().catch(() => undefined);
    await app.sleep(1);
    throw new Error('a "delete the selected Record?" confirmation opened while typing in the Item List Search (answered No)');
  }
}

const rows = (app: App, item: string) => app.page.locator(`xpath=${itemRow(item)}`).count();

/** Item List > F2: Product, Unit 1st PCS, the first HSN, Tax Category GST Sale - 12%, Company Others; F10; opening: No. */
async function createItem(app: App, item: string): Promise<string> {
  await itemList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(4);
  if (!(await app.page.locator('#txtProduct:visible').count())) {
    await app.press('F2', { note: 'Create/F2 again (the Create Item form did not open)' });
    await app.sleep(4);
  }
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', item.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter', { note: 'Take PCS' });
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.click('#taxxCategory', { note: 'Tax Category' });
  await app.press('Control+a', { target: '#taxxCategory' });
  for (const k of TAX) await app.press(k === ' ' ? 'Space' : k, { target: '#taxxCategory' });
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="${TAX}"]`, { note: `Pick ${TAX}` });
  await app.sleep(1);
  await app.assertValue('#taxxCategory', TAX);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  return toasts();
}

/** Clean-up: delete the item from the Item List of the open company when it is listed (Delete, Yes). */
async function deleteItem(app: App, item: string): Promise<void> {
  await itemList(app);
  await app.fill(SEARCH, item, { note: `Search ${item}` });
  await app.sleep(3);
  if (!(await rows(app, item))) return;
  await app.click(`xpath=${itemRow(item)}`, { note: `Row ${item}` });
  await app.click(`xpath=${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${item}` });
  await app.click(YES, { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}

test('Item Created In Company A Absent From Company B → QA GST Billing General → Item List → F2 → QA-<run>-Item, PCS, HSN, GST Sale - 12%, Others → F10 → Switch To QA Computer Hardware → Item List Search Key By Key → Sale Bill Product Search → Not Found In B → Back To A → Found → Delete',
  { tag: ['@TC_MSTR_101', '@p2', '@masters', '@item'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_101', createsData: true });
  const item = `QA-${stamp()}-Item`;
  let made = false;
  try {
    await test.step(`1-2. Company A (${A}): Master > Inventory Master > Item, F2, create ${item} (Unit PCS, HSN, ${TAX}, Company Others), F10`, async () => {
      await app.useCompany(A);
      const said = await createItem(app, item);
      made = true;
      await app.note(`Save of ${item}: ${said || '(no message)'}`);
      if (app.failed) return;
      expect(said, `${item} is saved in ${A}`).toMatch(/saved successfully/i);
    });

    await test.step(`3-4. Switch to company B (${B}) from the Organisation List; Item List: type the name key by key in Search`, async () => {
      await app.useCompany(B);
      await itemList(app);
      await searchKeyByKey(app, item);
      if (app.failed) return;
      await app.screenshot('TC_MSTR_101_B_item_list');
      expect(await rows(app, item), `company B: ${item} is NOT in the Item List`).toBe(0);
    });

    await test.step('5. Sale > Bill in B: search the item in Product', async () => {
      await os.home(app);
      await app.press('Alt+n', { note: 'Sale > Bill (Alt+N)' });
      await app.waitText('Party Name');
      // run 2: 'Select Party' opened a few seconds after 'Party Name' showed; it is waited for, and QA_Party_Debtor is
      // taken (only the item lookup matters, the bill is never saved)
      await app.waitText('Select Party', { optional: true, note: "the new bill's 'Select Party' (when it opens)" });
      await app.sleep(1);
      if (await os.seen(app, 'Select Party')) await os.pickParty(app, PARTY);
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1 (Product)' });
      await app.waitText('Select Item');
      await app.sleep(1.5);
      await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
      await app.sleep(3);
      if (app.failed) return;
      await app.screenshot('TC_MSTR_101_B_bill');
      const hits = await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`).count();
      expect(hits, `company B: ${item} is NOT offered on the sale bill`).toBe(0);
      await os.home(app);
    });

    await test.step(`6. Switch back to A (${A}), search again: found; then delete the item`, async () => {
      await app.useCompany(A);
      await itemList(app);
      await searchKeyByKey(app, item);
      if (app.failed) return;
      await app.screenshot('TC_MSTR_101');
      expect(await rows(app, item), `company A: ${item} is in the Item List`).toBe(1);
      await deleteItem(app, item);
      await app.fill(SEARCH, item, { note: `Search ${item}` });
      await app.sleep(3);
      if (app.failed) return;
      expect(await rows(app, item), `${item} is deleted from company A`).toBe(0);
      made = false;
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (made) {
        await app.useCompany(A);
        await deleteItem(app, item);
      }
      await os.home(app);
    });
  }
});
