// TC_MSTR_023: Duplicates allowed: same Product Name, one with packing and one with blank packing   (P2; scenario IM-14c)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run).
// Setting (precondition): "Product Name Duplicate Allowed?" = Yes through app.ensureSetting; step 12 sets it back to the
// value read first, and the fixture puts it back too when the test fails half way.
// Expected (the sheet records "which happens", and gives the rule from the code): with Item Code OFF and Packing on, a
// blank packing runs the product-name-only check -> (b) refused with "Packing Is Required For Duplicate Product Names";
// with Item Code ON the check is skipped -> (a) saved, two rows. The spec reads whether Create Item shows the Item Code
// box and asserts the outcome the sheet gives for that state. Always: never two rows with the same name and packing.
// QUESTION: the sheet marks this UNVERIFIED (Jira lists it only as a case to test; checkDuplicate read only in part).
// Test data the script makes itself: QA_Dup2_MSTR023_<time> saved with Packing 1X10 (the precondition item).
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates one or two items (deleted at the end) and changes a company-wide setting (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';
import * as cr from '../../lib/controlRoom';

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

const LABEL = 'Product Name Duplicate Allowed?';

test('Duplicates allowed: same Product Name, one with packing and one with blank packing', { tag: ['@TC_MSTR_023', '@p2', '@masters', '@item-master', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_023', createsData: true });
  const dup = os.freshName('QA_Dup2_MSTR023');
  let orig = '';
  let itemCodeOn = false;
  let mark = 0;

  try {
  await test.step('Precondition: "Product Name Duplicate Allowed?" = Yes; item QA-<ddmm>-Dup2 saved with Packing 1X10', async () => {
    await app.useCompany(os.COMPANY);
    if (!app.failed) orig = (await cr.readSetting(app.page, LABEL)).value;
    await app.note(`${LABEL} is ${orig} before the case`);
    await app.ensureSetting(`${LABEL} = Yes`);
    await itemList(app);
    await createForm(app);
    await mandatory(app, dup);
    await app.fill('#txtPacking', '1X10');
    await saveNoOpening(app);
    await os.home(app);
  });
  await test.step('1. Open Master > Inventory Master > Item (the "Item List" window opens)', async () => {
    await itemList(app);
  });
  await test.step('2. Press F2 or click "Create" (the "Create Item" window opens with Product empty)', async () => {
    await createForm(app);
    await app.assertValue('#txtProduct', '');
    itemCodeOn = await app.page.locator('#txtItemCode').first().isVisible().catch(() => false);
    await app.note(`Item Code box on Create Item: ${itemCodeOn ? 'shown (Item Code on)' : 'not shown (Item Code off)'}`);
  });
  await test.step('3-7. In Product type QA-<ddmm>-Dup2; Unit PCS, HSN/SAC 12345678, Tax Category GST Sale - 12%, Company Others', async () => {
    await mandatory(app, dup);
  });
  await test.step('8. Leave Packing blank', async () => {
    await app.assertValue('#txtPacking', '');
  });
  await test.step('9. Press F10 (or click "Save")', async () => {
    mark = await toastMark(app);
    await app.press('F10', { note: 'F10 Save, blank packing' });
    await app.sleep(4);
  });
  await test.step('10. Read the toast', async () => {
    const said = await toastsSince(app, mark);
    await app.note(`Toasts after F10: ${said || '(none)'}`);
    await app.screenshot('TC_MSTR_023');
    if (itemCodeOn) {
      // (a) saved: the check is skipped with Item Code on
      await app.waitText('Do you want to add item Opening');
      await app.assertText('Record saved successfully');
      await app.click('#btnNo', { insideModal: true, note: 'Opening: No' });
    } else {
      // (b) refused with "Packing Is Required For Duplicate Product Names"
      await app.waitText('Packing Is Required For Duplicate Product Names');
      await app.assertNoText('Do you want to add item Opening');
    }
    await os.home(app);
  });
  await test.step('11. Search QA-<ddmm>-Dup2 in the Item List and count rows', async () => {
    await itemList(app, dup);
    const packing = await listCells(app, dup, '^Packing$');
    if (!app.failed) {
      expect(await rowCount(app, dup), `${dup} rows (${itemCodeOn ? '(a) two rows' : '(b) one row'})`).toBe(itemCodeOn ? 2 : 1);
      // Never two rows with identical name and packing
      expect(new Set(packing).size, `Packing of the ${dup} rows: ${JSON.stringify(packing)}`).toBe(packing.length);
    }
  });

  } finally {
  await app.cleanup(async () => {
    await test.step('12. Restore the duplicate setting', async () => {
      if (orig) await app.setSetting(`${LABEL} = ${orig}`);
    });
    await removeItem(app, dup);
    await os.home(app);
  });
  }
});
