// TC_MSTR_033: Search / filter the Item List by the new item name   (P2; scenario IM-18)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run).
// Test data the script makes itself: the precondition item QA_Item_MSTR033_<time> (HSN/SAC 12345678, GST Sale - 12%,
// as TC_MSTR_004 makes it). Expected tax split derived from that category: IGST 12 = CGST 6 + SGST 6.
// The Search box is typed key by key (app.fill types one key at a time; the sheet: "pasting may not filter").
// The Tax Info panel is read as the text of the element holding "Tax Info" and the four labels (its layout was never
// recorded): each label must be followed by its value.
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates the item; deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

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
  // books1 run 24-Dec-2026: the opening question came 0.3 s after F10, before the toast, so an at-once check missed it.
  // The toast is waited for (it is still required); a toast shown in the 15 s before also counts (TOAST_GRACE_MS)
  await app.click('#btnNo', { insideModal: true, note: 'Opening: No' });
  await app.waitText('Record saved successfully');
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

test('Search Item List By New Item Name → QA GST Billing General → Create QA_Item_MSTR033 → Type In Search → Only Matching Rows → Tax Info HSN 12345678, IGST 12, CGST 6, SGST 6 → Clear → All Back', { tag: ['@TC_MSTR_033', '@p2', '@masters', '@item-master'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_033', createsData: true });
  const item = os.freshName('QA_Item_MSTR033');
  const productCells = () => app.page.evaluate(() => [...document.querySelectorAll('[role=row][row-index] [col-id="Product"]')]
    .map((c) => ((c as HTMLElement).innerText || '').trim()).filter(Boolean));

  try {
  await test.step('Precondition: an item QA-<ddmm>-Item-1 saved (TC_MSTR_004)', async () => {
    await app.useCompany(os.COMPANY);
    await itemList(app);
    await createForm(app);
    await mandatory(app, item);
    await saveNoOpening(app);
  });
  await test.step('1. Open Master > Inventory Master > Item', async () => {
    await itemList(app);
  });
  await test.step('2. Click in the "Search" box above the grid', async () => {
    await app.click(SEARCH, { note: 'Search box' });
  });
  await test.step('3. Type QA-<ddmm>-Item-1 key by key (pasting may not filter)', async () => {
    await app.fill(SEARCH, item, { note: `Search ${item} (key by key)` });
    await app.sleep(3);
  });
  await test.step('4. Look at the rows', async () => {
    if (!app.failed) {
      const shown = await productCells();
      // Only rows matching the text are shown and the item is among them
      expect(shown, 'rows after the search').toContain(item);
      expect(shown.filter((n) => !n.toLowerCase().includes(item.toLowerCase())), 'rows that do not match the text').toEqual([]);
    }
  });
  await test.step('5. Select the row and read the Tax Info panel', async () => {
    await app.click(`xpath=${rowX(item)}//div[@col-id="Product"]`, { note: `Select ${item}` });
    await app.sleep(2);
    await app.assertText('Tax Info');
    if (!app.failed) {
      const panel = await app.page.evaluate(() => {
        const head = [...document.querySelectorAll('body *')].find((e) => e.children.length === 0 && /^\s*Tax Info\s*$/i.test((e as HTMLElement).innerText || ''));
        let box: HTMLElement | null = (head as HTMLElement) || null;
        while (box && !/SGST/i.test(box.innerText || '')) box = box.parentElement;
        return box ? box.innerText.replace(/\s+/g, ' ') : '';
      });
      await app.note(`Tax Info panel: ${panel}`);
      // the panel is either "label value" pairs or a row of labels over a row of values
      const table = /HSN\/SAC\s*:?\s*IGST\s*%\s*:?\s*CGST\s*%\s*:?\s*SGST\s*%\s*:?\s*(\S+)\s+(\S+)\s+(\S+)\s+(\S+)/i.exec(panel);
      const pair = (re: RegExp) => (re.exec(panel) || [])[1] ?? '';
      const got = table
        ? { hsn: table[1], igst: table[2], cgst: table[3], sgst: table[4] }
        : { hsn: pair(/HSN\/SAC\s*:?\s*(\S+)/i), igst: pair(/IGST\s*%?\s*:?\s*(\S+)/i), cgst: pair(/CGST\s*%?\s*:?\s*(\S+)/i), sgst: pair(/SGST\s*%?\s*:?\s*(\S+)/i) };
      // Tax Info shows HSN/SAC 12345678, IGST % 12, CGST % 6, SGST % 6
      expect(got.hsn, 'Tax Info: HSN/SAC').toBe('12345678');
      expect(num(got.igst), 'Tax Info: IGST %').toBe(12);
      expect(num(got.cgst), 'Tax Info: CGST %').toBe(6);
      expect(num(got.sgst), 'Tax Info: SGST %').toBe(6);
    }
    await app.screenshot('TC_MSTR_033');
  });
  await test.step('6. Clear the search box', async () => {
    const filtered = app.failed ? [] : await productCells();
    await app.fill(SEARCH, '', { note: 'Clear the search box' });
    await app.sleep(3);
    if (!app.failed) {
      const all = await productCells();
      // Clearing the box shows all items again
      expect(all.length, 'rows after clearing').toBeGreaterThan(filtered.length);
      expect(all.some((n) => !n.toLowerCase().includes(item.toLowerCase())), 'other items are listed again').toBe(true);
    }
  });

  } finally {
  await app.cleanup(async () => {
    await removeItem(app, item);
    await os.home(app);
  });
  }
});
