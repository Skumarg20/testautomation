// TC_MSTR_040: Item created in company A must not appear in company B's Item List   (P2; scenario IM-24)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run).
// Companies: A = QA GST Billing General, B = QA GST Grocery (the sheet: "e.g. QA Billing General (A) and QA Grocery (B)";
// both are QA test companies of the same login).
// Test data the script makes itself: the item QA_OnlyA_M040_<time> in A, and in B a NEW debtor
// QA_Party_MSTR040_<time> to open the sale bill (the bill is never saved).
// Destructive: creates the item in A (deleted at the end) and the party in B (it stays).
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
    // a key lost while the list re-renders: typed once more (the Search box value is still asserted by the steps)
    if (!app.failed && (await app.page.locator(SEARCH).first().inputValue().catch(() => '')) !== search) {
      await app.fill(SEARCH, search, { note: `Search ${search} again (the box did not hold the whole name)` });
      await app.sleep(3);
    }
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

const COMPANY_B = 'QA GST Grocery';

test('Item Of Company A Not In Company B → Create QA_OnlyA_MSTR040 In QA GST Billing General → Listed In A → Switch To QA GST Grocery → Not In Item List → Not Offered In Sale Bill', { tag: ['@TC_MSTR_040', '@p2', '@masters', '@item-master', '@company'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_040', createsData: true });
  // 22 characters: live 24-Dec-2026 the B Item List Search box held only 24 of the 25 characters of
  // QA_OnlyA_MSTR040_<ddHHmmss> (the list search keeps a limited length, itemmaster.component searchTextLimit)
  const item = os.freshName('QA_OnlyA_M040');
  const party = os.freshName('QA_Party_MSTR040');

  try {
  await test.step('1. In company A create item QA-<ddmm>-OnlyA (mandatory fields, No to opening)', async () => {
    await app.useCompany(os.COMPANY);
    await itemList(app);
    await createForm(app);
    await mandatory(app, item);
    await saveNoOpening(app);
  });
  await test.step('2. Search it in the Item List of A', async () => {
    await itemList(app, item);
    // Company A lists the item
    if (!app.failed) expect(await rowCount(app, item), `${item} in A's Item List`).toBe(1);
  });
  await test.step('3. Switch to company B from the company selection', async () => {
    await os.home(app);
    await app.useCompany(COMPANY_B);
  });
  await test.step('4. Open Master > Inventory Master > Item in B and search QA-<ddmm>-OnlyA', async () => {
    await itemList(app, item);
    await app.assertText('Item List');
    await app.assertValue(SEARCH, item, { note: 'the Search box holds the name' });
    // Company B's Item List does not show it
    if (!app.failed) expect(await rowCount(app, item), `${item} in B's Item List`).toBe(0);
    await app.screenshot('TC_MSTR_040_B_list');
  });
  await test.step('5. In B open Sale > Bill and type QA-<ddmm>-OnlyA in the item column', async () => {
    await os.newSaleBill(app);
    await os.createParty(app, party);
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
    await app.waitText('Select Item');
    await app.sleep(1.5);
    await app.fill('input#searchItems', item, { insideModal: true, note: `Item column: ${item}` });
    await app.sleep(3);
    // live 25-Dec-2026 (pool8 run 2, fail_step_123 screenshot): for a name it does not know, the Select Item window shows
    // '<typed name> Not Found!' under the search box and then trims the last character of the box itself, so the box no
    // longer holds the whole name; the app's answer for the typed name is asserted instead (approved by the user)
    await app.assertVisible(`xpath=//*[contains(normalize-space(),${xq(`${item} Not Found!`)})][not(*[contains(normalize-space(),${xq(`${item} Not Found!`)})])]`,
      { note: `the Select Item window says '${item} Not Found!'` });
    // Company B's sale bill does not offer it
    await app.assertNotVisible(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()=${xq(item)}]`, { note: `${item} not offered in B` });
    await app.screenshot('TC_MSTR_040_B_bill');
    // and no item is picked: line 1 of the bill stays without an item
    await app.press('Escape', { note: 'Esc: close Select Item without picking' });
    await app.sleep(1.5);
    if (!app.failed) {
      const line1 = await app.page.locator('#txt-itemLinkID-0').first().inputValue().catch(() => '');
      expect(line1.includes(item), `no item is picked on line 1 (the item box holds '${line1}')`).toBe(false);
    }
    await os.home(app);   // leaves the bill without saving
  });

  } finally {
  await app.cleanup(async () => {
    await os.home(app);
    await app.useCompany(os.COMPANY);
    await removeItem(app, item);
    await os.home(app);
  });
  }
});
