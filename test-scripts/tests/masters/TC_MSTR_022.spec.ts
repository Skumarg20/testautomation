// TC_MSTR_022: Set "Product Name Duplicate Allowed?" = Yes (Create Item > Settings icon, ESC to save) then create a second item with same name   (P2; scenario IM-14b)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run).
// Setting: read first (lib/controlRoom readSetting) and registered with app.ensureSetting(<label> = <its value>), so the
// fixture puts it back after the test even when it fails half way; the case itself changes it on Create Item > Settings
// icon (app.formSetting, the screen's own settings panel) and restores it the same way at the end (step 15).
// Test data the script makes itself: the precondition item QA_Dup_MSTR022_<time> (no packing) and the second item of
// the same name with Packing 1X10.
// QUESTION: expected line 3 ("With Item Code enabled ... all three equal is refused") needs Item Code on, which the
// sheet steps do not set; it is checked by TC_MSTR_024's setup, not here.
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates two items (deleted at the end) and changes a company-wide setting (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';
import * as cr from '../../lib/controlRoom';
import * as ui from '../../lib/crUi';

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

const LABEL = 'Product Name Duplicate Allowed?';

/** books1 runs 24/25-Dec-2026: the 'Item Setting' panel stayed open over Create Item after app.formSetting (value
 *  already right: closed at once) and after ui.readFormSetting, because their close looks for the panel's close button
 *  while it is still sliding in (off screen); Alt+H could then not leave the screen. If that button is (or comes) into
 *  view within 5 s it is clicked; when the panel is already closed nothing happens. */
async function closeItemSetting(app: App): Promise<void> {
  const btn = app.page.locator('button.itemcontrolClose').filter({ visible: true }).first();
  const width = app.page.viewportSize()?.width ?? 1920;
  for (let t = 0; t < 10; t++) {
    const box = await btn.boundingBox({ timeout: 1000 }).catch(() => null);
    if (box && box.x >= 0 && box.x + box.width <= width) {
      await btn.click({ timeout: 5000 }).catch(() => undefined);
      await app.note('Item Setting panel was still open: closed with its close button');
      await app.sleep(1.5);
      return;
    }
    await app.page.waitForTimeout(500);
  }
}

test('Duplicate Product Name Allowed → QA GST Billing General → Save QA_Dup_MSTR022 → Create Item Settings: Duplicate Allowed Yes → Same Name, Packing 1X10 → Save → Two Rows In Item List', { tag: ['@TC_MSTR_022', '@p2', '@masters', '@item-master', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_022', createsData: true });
  const dup = os.freshName('QA_Dup_MSTR022');
  let orig = '';

  try {
  await test.step('Precondition: note the current value of "Product Name Duplicate Allowed?"; an item QA-<ddmm>-Dup exists', async () => {
    await app.useCompany(os.COMPANY);
    if (!app.failed) orig = (await cr.readSetting(app.page, LABEL)).value;
    await app.note(`${LABEL} is ${orig} before the case`);
    await app.ensureSetting(`${LABEL} = ${orig}`);   // no change: only so the fixture knows what to put back
    await itemList(app);
    await createForm(app);
    await mandatory(app, dup);
    await saveNoOpening(app);
    await os.home(app);
  });
  await test.step('1. Open Master > Inventory Master > Item (the "Item List" window opens)', async () => {
    await itemList(app);
  });
  await test.step('2. Press F2 or click "Create" (the "Create Item" window opens with Product empty)', async () => {
    await createForm(app);
    await app.assertValue('#txtProduct', '');
  });
  await test.step('3-5. Click the "Settings" (gear) icon on Create Item; set "Product Name Duplicate Allowed?" = Yes; press Esc to save the settings and return to Create Item', async () => {
    await app.formSetting(`${LABEL} = Yes`);
    await closeItemSetting(app);
    ui.changedInUi(app, LABEL, 'Yes');
    await app.assertText('Create Item');
  });
  await test.step('6-10. In Product type QA-<ddmm>-Dup; Unit PCS, HSN/SAC 12345678, Tax Category GST Sale - 12%, Company Others', async () => {
    await mandatory(app, dup);
  });
  await test.step('11. In Packing type 1X10', async () => {
    await app.fill('#txtPacking', '1X10');
  });
  await test.step('12-13. Press F10 (or click "Save"); when the alert "Do you want to add item Opening" appears, click "No"', async () => {
    // The second item saves with "Record saved successfully"
    await saveNoOpening(app);
  });
  await test.step('14. Search QA-<ddmm>-Dup in the Item List', async () => {
    await itemList(app, dup);
    const packing = await listCells(app, dup, '^Packing$');
    if (!app.failed) {
      // Item List shows two QA-<ddmm>-Dup rows with different Packing
      expect(await rowCount(app, dup), `${dup} rows`).toBe(2);
      expect([...packing].sort(), 'Packing of the two rows').toEqual(['', '1X10']);
    }
    await app.screenshot('TC_MSTR_022');
  });

  } finally {
  await app.cleanup(async () => {
    // 15. Restore: Create > Settings icon > Product Name Duplicate Allowed? = original value > Esc
    await test.step('15. Restore: Create > Settings icon > Product Name Duplicate Allowed? = original value > Esc', async () => {
      if (!orig) return;
      await itemList(app);
      await createForm(app);
      await app.formSetting(`${LABEL} = ${orig}`);
      await closeItemSetting(app);
      ui.changedInUi(app, LABEL, orig);
      // The setting is back to its original value at the end
      if (!app.failed) {
        const back = await ui.readFormSetting(app.page, LABEL);
        await closeItemSetting(app);
        expect(back, `${LABEL} back to ${orig}`).toBe(orig);
      }
      await os.home(app);
    });
    await removeItem(app, dup);
    await os.home(app);
  });
  }
});
