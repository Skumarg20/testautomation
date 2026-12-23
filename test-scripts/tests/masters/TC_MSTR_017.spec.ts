// TC_MSTR_017: Delete an item with zero stock but with no transactions vs stock > 0   (P2; scenario IM-12b)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run), which used the shared QA_Item_GST12 as item B.
// Test data the script makes itself: item A QA_A_MSTR017_<time> (No to the opening prompt) and item B
// QA_B_MSTR017_<time> with opening stock 5 entered from the opening prompt (Yes).
// QUESTION: the window that "Yes" on "Do you want to add item Opening" opens was never recorded for a plain item. It is
// taken as the opening-stock grid of Master > Opening Balance > Stock (column OpeningQty, F10 Save; inventory/TC_CMAS_203).
// The stock of B is read before the delete, so a wrong opening entry fails there and not at the delete.
// Company: QA GST Billing General (the sheet asks for a disposable QA company: this is a QA test company).
// Destructive: item A is deleted by the case; item B stays (the sheet: "item B cannot be cleaned up from the UI").
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';
import * as td from '../../lib/testData';

// ---- Item master steps, local to this spec (lib/ has no item-master helper). Selectors and keys are the ones of the
// specs that passed live: masters/TC_MSTR_002 + TC_MSTR_005 (Create Item: Unit / HSN/SAC / Tax Category typed and
// picked from the suggestion list, Company through 'Select Agency', F10, opening question), TC_MSTR_012 (row + F3 =
// 'Modify Item', #btnSave = F10 Update) and TC_CMAS_063 (row Delete button, confirmation, #btnYes).
const SEARCH = 'input[placeholder="Search here.."]';
/** XPath string literal of any text (also one with both kinds of quotes). */
const xq = (s: string): string => (!s.includes('"') ? `"${s}"` : !s.includes("'") ? `'${s}'`
  : `concat(${s.split('"').map((p) => `"${p}"`).join(`,'"',`)})`);
const rowX = (name: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()=${xq(name)}]]`;
const num = (s: string | null | undefined): number => os.num(s);

/** Master > Inventory Master > Item (its key Alt+I): the 'Item List'; `search` is typed key by key in its Search box. */
async function itemList(app: App, search = ''): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  if (search) {
    await app.fill(SEARCH, search, { note: `Search ${search} (typed key by key)` });
    await app.sleep(3);
  }
}

/** Rows of the open Item List whose Product is exactly `name` (spaces at the ends ignored, as normalize-space does). */
async function rowCount(app: App, name: string): Promise<number> {
  return app.page.locator(`xpath=${rowX(name)}`).count();
}

/** Texts of the column headed `header` (a regex source, e.g. '^Sale Rate$') in the rows whose Product is `name`. */
async function listCells(app: App, name: string, header: string): Promise<string[]> {
  return app.page.evaluate(([n, h]) => {
    const re = new RegExp(h, 'i');
    const head = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((x) => re.test(((x as HTMLElement).innerText || '').trim()));
    if (!head) return [];
    const id = head.getAttribute('col-id');
    const idx = [...document.querySelectorAll('[role=row][row-index] [col-id="Product"]')]
      .filter((c) => ((c as HTMLElement).innerText || '').trim() === n.trim())
      .map((c) => c.closest('[role=row]')?.getAttribute('row-index'));
    return [...new Set(idx)].map((i) => {
      const c = [...document.querySelectorAll(`[role=row][row-index="${i}"] [col-id="${id}"]`)].pop() as HTMLElement | undefined;
      return c ? (c.innerText || '').trim() : '';
    });
  }, [name, header] as [string, string]);
}

/** F2 / Create on the Item List: the 'Create Item' window. */
async function createForm(app: App): Promise<void> {
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
}

/** Type `typed` in a lookup box and take the suggestion `option` (never Esc: Esc closes the whole form). */
async function pick(app: App, box: string, typed: string, option: string): Promise<void> {
  await app.click(box);
  await app.fill(box, typed, { note: `${box}: ${typed}` });
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="option"][normalize-space()=${xq(option)}]`, { note: `Pick ${option}` });
  await app.sleep(1);
}

async function unitPcs(app: App): Promise<void> {
  await pick(app, '#unit', 'PCS', 'PCS');
  await app.assertValue('#unit', 'PCS');
}

async function hsn(app: App): Promise<void> {
  await pick(app, '#hsn', '12345678', '12345678');
  const v = await app.readValue('#hsn', 'hsn');
  if (!app.failed) expect(v, 'HSN/SAC is 12345678').toMatch(/^12345678\b/);
}

async function taxCategory(app: App): Promise<void> {
  await pick(app, '#taxxCategory', 'GST Sale - 12', 'GST Sale - 12%');
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
}

/** Company box: type the name; in 'Select Agency' click its row. */
async function company(app: App, name = 'Others'): Promise<void> {
  await app.click('#txtcompName');
  await app.fill('#txtcompName', name, { note: `Company ${name}` });
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()=${xq(name)}]`, { insideModal: true, note: `Row ${name}` });
  await app.sleep(2);
  await app.assertValue('#txtcompName', name);
}

/** Product, then the mandatory masters: Unit PCS (unless unit = false), HSN/SAC 12345678, GST Sale - 12%, Company Others. */
async function mandatory(app: App, product: string, unit = true): Promise<void> {
  await app.fill('#txtProduct', product, { note: `Product ${product}` });
  if (unit) await unitPcs(app);
  await hsn(app);
  await taxCategory(app);
  await company(app);
}

/** F10 Save -> toast 'Record saved successfully' and the alert 'Do you want to add item Opening' -> No. */
async function saveNoOpening(app: App): Promise<void> {
  await app.press('F10', { note: 'F10 Save' });
  await app.waitText('Do you want to add item Opening');
  await app.assertText('Record saved successfully');
  await app.click('#btnNo', { insideModal: true, note: 'Opening: No' });
  await app.sleep(2);
}

/** Item List -> search `name` -> click its row (highlighted) -> F3: 'Modify Item' of `name`. */
async function openModify(app: App, name: string): Promise<void> {
  await itemList(app, name);
  await app.click(`xpath=${rowX(name)}//div[@col-id="Product"]`, { note: `Select ${name}` });
  await app.sleep(1);
  await app.press('F3', { note: 'F3 Edit' });
  await app.waitText('Modify Item');
  await app.sleep(2);
}

/** In the open Item List: select the row of `name`, its Delete button, 'Are you sure ...' -> Yes. */
async function deleteRow(app: App, name: string): Promise<void> {
  await app.click(`xpath=${rowX(name)}//div[@col-id="Product"]`, { note: `Select ${name}` });
  await app.sleep(1);
  await app.click(`xpath=${rowX(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: 'Delete' });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}

/** Clean-up: delete every listed row of `name` (an item with stock or transactions stays: the app refuses). */
async function removeItem(app: App, name: string): Promise<void> {
  await itemList(app, name);
  for (let i = 0; i < 3 && (await rowCount(app, name)); i++) await deleteRow(app, name);
}

/** Number of toasts the page recorded so far; toastsSince gives the texts of the later ones. */
async function toastMark(app: App): Promise<number> {
  return (await getToasts(app.page)).length;
}
async function toastsSince(app: App, mark: number): Promise<string> {
  return (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ');
}
/** Text of the open windows (alerts / confirmations). */
async function windowsText(app: App): Promise<string> {
  return app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ')).join(' | '));
}

test('Delete an item with zero stock but with no transactions vs stock > 0', { tag: ['@TC_MSTR_017', '@p2', '@masters', '@item-master'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_017', createsData: true });
  const a = os.freshName('QA_A_MSTR017');
  const b = os.freshName('QA_B_MSTR017');
  let mark = 0;

  try {
  await test.step('Precondition: item A (no transactions, opening 0) and item B (no transactions, opening stock 5 from the opening prompt)', async () => {
    await app.useCompany(os.COMPANY);
    await itemList(app);
    await createForm(app);
    await mandatory(app, a);
    await saveNoOpening(app);
    await mandatory(app, b);
    await app.press('F10', { note: 'F10 Save item B' });
    await app.waitText('Do you want to add item Opening');
    await app.assertText('Record saved successfully');
    await app.click('#btnYes', { insideModal: true, note: 'Opening: Yes' });
    await app.sleep(4);
    await app.click(`xpath=(//div[@role="row"][.//*[normalize-space(text())=${xq(b)}]]//div[@col-id="OpeningQty"])[1]`, { note: 'Opening Qty of item B' });
    await app.sleep(1);
    await app.press('Control+a');
    await app.press('5', { note: 'Opening 5' });
    await app.press('Enter');
    await app.sleep(1);
    await app.click('xpath=//button[contains(normalize-space(),"Save") and contains(.,"F10")]', { note: 'F10 Save the opening' });
    await app.sleep(3);
    const sa = await td.itemStock(app, a);
    const sb = await td.itemStock(app, b);
    if (!app.failed) {
      expect(sa, 'item A stock').toBe(0);
      expect(sb, 'item B stock (opening 5)').toBe(5);
    }
  });
  await test.step('1-2. Open Master > Inventory Master > Item; search item A, select it, click "Delete", answer "Yes"', async () => {
    await itemList(app, a);
    await deleteRow(app, a);
  });
  await test.step('3. Read the toast', async () => {
    // Item A: "Record deleted successfully"
    await app.assertText('Record deleted successfully');
  });
  await test.step('4. Search item B, select it, click "Delete", answer "Yes"', async () => {
    await itemList(app, b);
    mark = await toastMark(app);
    await deleteRow(app, b);
  });
  await test.step('5. Read the toast', async () => {
    const said = `${await toastsSince(app, mark)} | ${await windowsText(app)}`;
    await app.note(`App answer to Delete of item B: ${said}`);
    await app.screenshot('TC_MSTR_017');
    if (!app.failed) {
      // Item B: refused with an error toast (seen live: "Opening Available In Main Store")
      expect(said, 'item B is not deleted').not.toMatch(/deleted successfully/i);
      expect(said, 'item B refused: Opening Available In Main Store').toMatch(/Opening Available In Main Store/i);
    }
  });
  await test.step('6. Search both items again', async () => {
    await itemList(app, a);
    if (!app.failed) expect(await rowCount(app, a), 'item A disappears').toBe(0);
    await itemList(app, b);
    if (!app.failed) expect(await rowCount(app, b), 'item B stays').toBe(1);
  });

  } finally {
  await app.cleanup(async () => {
    await removeItem(app, a);
    await os.home(app);
  });
  }
});
