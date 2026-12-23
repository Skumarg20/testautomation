// TC_MSTR_041: Item create/list/update/delete via API   (P2; scenario IM-25)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The DevTools Network tab of the sheet is the page's own responses, recorded by the spec (every URL with "item/"):
// method, URL, status, request body and response body.
// Test data the script makes itself: QA_Api_MSTR041_<time>, Sale Rate 50 on create and 175 on the update (the sheet
// only says "change Sale Rate").
// QUESTION: the sheet marks the delete call UNVERIFIED (DELETE item/save from the UI, or POST Item/Delete); either is
// taken. "The new item id" is taken as any id-like field of the item/Save response with a number above 0.
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates, edits and deletes the item.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';
import type { Response } from '@playwright/test';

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

type Call = { at: number; method: string; url: string; status: number; req: string; body: string };

/** An id-like field (name containing "id") with a number > 0, anywhere in a JSON value. */
function hasId(v: unknown): boolean {
  if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if (/id$/i.test(k) && Number(x) > 0) return true;
      if (hasId(x)) return true;
    }
    return false;
  }
  return typeof v === 'number' && v > 0;
}

test('Item create/list/update/delete via API', { tag: ['@TC_MSTR_041', '@p2', '@masters', '@item-master', '@api'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_041', createsData: true });
  const item = os.freshName('QA_Api_MSTR041');
  const calls: Call[] = [];
  const pending: Promise<void>[] = [];
  const onResponse = (r: Response) => {
    if (!/\/item\//i.test(r.url())) return;
    pending.push((async () => {
      calls.push({ at: calls.length, method: r.request().method(), url: r.url(), status: r.status(), req: r.request().postData() || '', body: await r.text().catch(() => '') });
    })());
  };
  const mark = async () => { await Promise.all(pending); return calls.length; };
  const since = async (n: number) => { await Promise.all(pending); return calls.slice(n); };
  const brief = (cs: Call[]) => cs.map((c) => `${c.method} ${c.url.replace(/^.*?\/\/[^/]+/, '')} ${c.status}`).join(' ; ');
  app.page.on('response', onResponse);

  try {
  await test.step('1. Create an item (mandatory fields) and press F10; find POST item/Save and read status and response', async () => {
    await app.useCompany(os.COMPANY);
    await itemList(app);
    await createForm(app);
    await mandatory(app, item);
    await app.fill('#txtratea', 50, { note: 'Sale Rate 50' });
    const n = await mark();
    await saveNoOpening(app);
    const cs = await since(n);
    await app.note(`calls of the save: ${brief(cs)}`);
    if (!app.failed) {
      const save = cs.findIndex((c) => c.method === 'POST' && /\/item\/save(\?|$)/i.test(c.url));
      expect(save, 'POST item/Save was sent').toBeGreaterThanOrEqual(0);
      // Create: POST item/Save returns 200 and the new item id, followed by POST item/SavePriceList
      expect(cs[save].status, 'item/Save status').toBe(200);
      let json: unknown = null;
      try { json = JSON.parse(cs[save].body); } catch { json = cs[save].body; }
      expect(hasId(json), `item/Save response has the new item id: ${cs[save].body.slice(0, 300)}`).toBe(true);
      const price = cs.findIndex((c, i) => i > save && c.method === 'POST' && /\/item\/savepricelist/i.test(c.url));
      expect(price, 'POST item/SavePriceList follows item/Save').toBeGreaterThan(save);
    }
  });
  await test.step('2. Open the Item List; find POST item/ListNew and check the new item is in the response', async () => {
    const n = await mark();
    await itemList(app, item);
    const cs = await since(n);
    await app.note(`calls of the list: ${brief(cs)}`);
    if (!app.failed) {
      const lists = cs.filter((c) => c.method === 'POST' && /\/item\/listnew/i.test(c.url));
      expect(lists.length, 'POST item/ListNew was sent').toBeGreaterThan(0);
      // List: the response contains the new product
      expect(lists.some((c) => c.body.includes(item)), 'a ListNew response contains the new product').toBe(true);
    }
  });
  await test.step('3. Edit the item (F3, change Sale Rate, F10); find the item/Save request of the update', async () => {
    await openModify(app, item);
    await app.fill('#txtratea', 175, { note: 'Sale Rate 175' });
    const n = await mark();
    await app.press('F10', { note: 'F10 Update' });
    await app.sleep(3);
    await app.assertText('Record updated successfully');
    const cs = await since(n);
    await app.note(`calls of the update: ${brief(cs)}`);
    if (!app.failed) {
      const save = cs.find((c) => /\/item\/save(\?|$)/i.test(c.url));
      expect(save, 'item/Save of the update was sent').toBeTruthy();
      // Update: item/Save returns 200 and the payload has the changed rate
      expect(save!.status, 'item/Save (update) status').toBe(200);
      expect(save!.req, 'update payload has the changed rate 175').toMatch(/(?<![\d.])175(\.0+)?(?![\d.])/);
    }
  });
  await test.step('4. Delete the item (Delete > Yes); find the delete request and its response', async () => {
    await itemList(app, item);
    const n = await mark();
    await deleteRow(app, item);
    await app.assertText('Record deleted successfully');
    const cs = await since(n);
    await app.note(`calls of the delete: ${brief(cs)}`);
    if (!app.failed) {
      const del = cs.find((c) => c.method === 'DELETE' || /\/item\/delete/i.test(c.url));
      expect(del, 'the delete request was sent (DELETE item/save or POST Item/Delete)').toBeTruthy();
      // Delete: the request returns success
      expect(del!.status, 'delete status').toBeGreaterThanOrEqual(200);
      expect(del!.status, 'delete status').toBeLessThan(300);
      expect(del!.body, 'delete response').not.toMatch(/error|fail|exception/i);
    }
    // ... and the item is absent from the next list call
    const m = await mark();
    await itemList(app, item);
    const after = await since(m);
    if (!app.failed) {
      const lists = after.filter((c) => /\/item\/listnew/i.test(c.url));
      expect(lists.length, 'a list call after the delete').toBeGreaterThan(0);
      expect(lists.some((c) => c.body.includes(item)), 'the deleted item in the next list response').toBe(false);
      expect(await rowCount(app, item), `${item} in the Item List`).toBe(0);
    }
    await app.screenshot('TC_MSTR_041');
  });

  } finally {
  await app.cleanup(async () => {
    app.page.off('response', onResponse);
    await removeItem(app, item);
    await os.home(app);
  });
  }
});
