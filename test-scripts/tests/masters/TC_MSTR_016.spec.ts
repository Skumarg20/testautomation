// TC_MSTR_016: Delete an item that has transactions   (P2; scenario IM-12)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run), which tried to delete the shared QA_Item_GST12.
// Test data the script makes itself (precondition "create QA-<ddmm>-Used, purchase 5 PCS, sell 1 PCS"):
//   - a NEW item QA_Used_MSTR016_<time> (M.R.P 100, Sale Rate 50),
//   - a NEW supplier QA_Supp_MSTR016_<time> (created in Select Party, lib/testData pickOrCreateSupplier) and a purchase
//     bill QA16-<time> of 5 PCS at 40 (lib/purchaseSteps, as in the purchase specs),
//   - a NEW Bill-By-Bill debtor QA_Party_MSTR016_<time> (lib/outstandingSteps createParty) and a credit sale bill of 1 PCS.
// The sheet's QA_Supplier_Reg / QA_Party_Debtor are replaced by fresh parties (never depend on earlier data).
// Expected stock after the case: 5 - 1 = 4.
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates the item, two parties and two bills; they stay (the item cannot be deleted: that is the case).
// QUESTION: the sheet marks the exact refusal text UNVERIFIED ("item is in use / has stock"; Jira quotes "item is used").
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';
import * as pur from '../../lib/purchaseSteps';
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

/** Sale bill line 1: `item` from 'Select Item', Qty `qty`, its own sale rate (Enter). */
async function saleLine(app: App, item: string, qty: number): Promise<void> {
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()=${xq(item)}]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,${xq(item)})]`, { note: `Line 1 is ${item}` });
  if (!(await app.page.locator('#txt-quantity-0:visible').count())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', note: 'Rate: the item\'s sale rate' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc 1 % empty' });
  await app.sleep(1.5);
}

test('Delete an item that has transactions', { tag: ['@TC_MSTR_016', '@p2', '@masters', '@item-master'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_016', createsData: true });
  const item = os.freshName('QA_Used_MSTR016');
  const supplier = os.freshName('QA_Supp_MSTR016');
  const party = os.freshName('QA_Party_MSTR016');
  const inv = os.freshName('QA16').replace('_', '-');
  let bill = '';
  let mark = 0;

  await test.step('Precondition: create QA-<ddmm>-Used, purchase 5 PCS (Purchase > Bill), sell 1 PCS (Sale > Bill)', async () => {
    await app.useCompany(os.COMPANY);
    await itemList(app);
    await createForm(app);
    await mandatory(app, item);
    await app.fill('#txtmrp', 100, { note: 'M.R.P 100' });
    await app.fill('#txtratea', 50, { note: 'Sale Rate 50' });
    await saveNoOpening(app);
    // purchase 5 PCS at 40
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, supplier);
    await pur.billHeader(app, inv);
    await pur.itemLine(app, 0, item, 5, 0, 40, 100);
    await pur.savePurchaseBill(app);
    await pur.leaveBill(app);
    // sell 1 PCS
    await os.newSaleBill(app);
    await os.createParty(app, party);
    await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
    await saleLine(app, item, 1);
    bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
    await os.saveBill(app);
    const stock = await td.itemStock(app, item);
    if (!app.failed) expect(stock, 'stock before the delete: 5 bought - 1 sold').toBe(4);
  });
  await test.step('1-2. Open Master > Inventory Master > Item; search QA-<ddmm>-Used and select its row', async () => {
    await itemList(app, item);
    await app.click(`xpath=${rowX(item)}//div[@col-id="Product"]`, { note: `Select ${item}` });
    await app.sleep(1);
  });
  await test.step('3. Click "Delete"', async () => {
    mark = await toastMark(app);
    await app.click(`xpath=${rowX(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: 'Delete' });
    await app.sleep(2);
  });
  await test.step('4. If the alert "Are you sure you want to delete the selected Record?" appears, click "Yes"', async () => {
    await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Are you sure you want to delete', note: 'Yes (when asked)' });
    await app.sleep(3);
  });
  await test.step('5. Read the toast / alert text', async () => {
    const said = `${await toastsSince(app, mark)} | ${await windowsText(app)}`;
    await app.note(`App answer to Delete: ${said}`);
    await app.screenshot('TC_MSTR_016');
    if (!app.failed) {
      expect(said, 'the item is NOT deleted').not.toMatch(/deleted successfully/i);
      // An error message says the item is in use / has stock (QUESTION at the top: exact text unverified)
      expect(said, 'an error message says the item is in use / has stock').toMatch(/in use|is used|used in|transaction|stock|Opening Available/i);
    }
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'Close the alert (when one is shown)' });
  });
  await test.step('6. Search the item again', async () => {
    await itemList(app, item);
    const stock = await listCells(app, item, '^Stock$');
    if (!app.failed) {
      // The item stays in the Item List with Stock 4
      expect(await rowCount(app, item), `${item} is still listed`).toBe(1);
      expect(stock.map(num), 'Stock of the item').toEqual([4]);
    }
  });
  await test.step('Expected: the bills that use the item are unchanged', async () => {
    await os.saleBillList(app);
    if (!app.failed) expect(await os.inList(app, bill), `sale bill ${bill} is still in the Sale > Bill list`).toBe(true);
    await pur.findBill(app, inv);   // asserts the purchase bill row is listed
    await os.home(app);
  });
});
