// TC_MSTR_004: After IM-02 answer No (or dismiss) to the opening-stock prompt   (P2; scenario IM-03b)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item per run (QA_Item_MSTR004_<time>; the sheet's QA-<ddmm>-Item-1),
// Unit PCS, HSN/SAC 12345678, Tax Category GST Sale - 12%, Company Others (picked, not created).
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates the item and deletes it again (the sheet's last expected result).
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

test('After IM-02 answer No (or dismiss) to the opening-stock prompt', { tag: ['@TC_MSTR_004', '@p2', '@masters', '@item-master'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_004', createsData: true });
  const item = os.freshName('QA_Item_MSTR004');

  try {
  await test.step('1. Open Master > Inventory Master > Item (the "Item List" window opens)', async () => {
    await app.useCompany(os.COMPANY);
    await itemList(app);
  });

  await test.step('2. Press F2 or click "Create" (the "Create Item" window opens with Product empty)', async () => {
    await createForm(app);
    await app.assertValue('#txtProduct', '');
  });

  await test.step('3. In Product type QA-<ddmm>-Item-1', async () => {
    await app.fill('#txtProduct', item, { note: `Product ${item}` });
  });
  await test.step('4. In Unit (Unit 1st) type PCS and pick PCS from the suggestion list (do not press Esc: Esc closes the whole form)', async () => {
    await unitPcs(app);
  });
  await test.step('5. In HSN/SAC type 12345678 and pick it from the list (SpaceBar also opens the HSN List)', async () => {
    await hsn(app);
  });
  await test.step('6. In Tax Category type GST Sale - 12% and pick it', async () => {
    await taxCategory(app);
  });
  await test.step('7. In Company type Others; in the "Select Agency" window click (or press Enter on) the row "Others"', async () => {
    await company(app);
  });

  await test.step('8-9. Press F10 (or click "Save"); toast "Record saved successfully" appears, then the alert "Do you want to add item Opening"', async () => {
    await app.press('F10', { note: 'F10 Save' });
    await app.waitText('Do you want to add item Opening');
    await app.assertText('Record saved successfully');
  });

  await test.step('10. When the alert "Do you want to add item Opening" appears, click "No"', async () => {
    await app.click('#btnNo', { insideModal: true, note: 'Opening: No' });
    await app.sleep(3);
    // The alert closes on "No" and no Opening window opens
    await app.assertNoText('Do you want to add item Opening');
    if (!app.failed) expect(await app.page.locator('ngb-modal-window:visible').count(), 'no window (Opening) open after No').toBe(0);
  });

  await test.step('11. Check the Create Item form is cleared for the next item, then press Esc to close it', async () => {
    await app.assertText('Create Item');
    await app.assertValue('#txtProduct', '');
    await app.press('Escape', { note: 'Esc closes Create Item' });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'close? Yes (when asked)' });
    await app.sleep(1.5);
  });

  await test.step('12. Open Master > Inventory Master > Item and search the product', async () => {
    await itemList(app, item);
    // The item is listed exactly once in the Item List
    if (!app.failed) expect(await rowCount(app, item), `${item} rows in the Item List`).toBe(1);
  });

  await test.step('13. Read the Stock column of its row', async () => {
    const stock = await listCells(app, item, '^Stock$');
    if (!app.failed) {
      expect(stock.length, 'Stock cell of the row read').toBe(1);
      expect(num(stock[0]), 'Stock column shows 0').toBe(0);
    }
    // the same through the shared reader (lib/testData itemStock)
    const n = await td.itemStock(app, item);
    if (!app.failed) expect(n, 'Stock of the item (Item List)').toBe(0);
  });

  await test.step('Expected: the item can still be deleted (Delete > Yes gives "Record deleted successfully")', async () => {
    await itemList(app, item);
    await deleteRow(app, item);
    await app.assertText('Record deleted successfully');
    await itemList(app, item);
    if (!app.failed) expect(await rowCount(app, item), `${item} gone from the Item List`).toBe(0);
  });

  } finally {
  await app.cleanup(async () => {
    await removeItem(app, item);
    await os.home(app);
  });
  }
});
