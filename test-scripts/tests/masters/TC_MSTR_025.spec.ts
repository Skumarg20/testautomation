// TC_MSTR_025: Settings change "Product Name Duplicate Allowed?" is tenant-wide   (P2; scenario IM-14e)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Two sessions: session 1 = this test's page; session 2 = a second tab of the same signed-in QA login with its own App
// (lib/userPowerSteps secondSession: "the same user in two tabs", which the sheet allows). Session 2 refreshes before
// it reads (the sheet: "refresh (or log in again)").
// QUESTION: MargBooks keeps one tab per login (app-tab-lock); secondSession notes it was never tried live. If the app
// refuses the second tab the case is blocked, not passed.
// Setting: read first and registered with app.ensureSetting(<label> = <its value>), so the fixture puts it back on a
// failure; the case changes it and sets it back on Create Item > Settings icon (app.formSetting).
// Test data the script makes itself: an existing item QA_Ten_MSTR025_<time> (no packing) and, from session 2, a
// second item of the same name with Packing 1X10.
// Company: QA GST Billing General (the sheet: "the same QA company").
// Destructive: creates two items (deleted at the end) and changes a company-wide setting (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';
import * as cr from '../../lib/controlRoom';
import * as ui from '../../lib/crUi';
import { secondSession, closeSession } from '../../lib/userPowerSteps';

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

/** A step of session 2 failed: raise it here (the fixture only raises the failures of session 1). */
function okB(b: App | null): void {
  if (b?.pendingFailure) throw b.pendingFailure;
}

test('Settings change "Product Name Duplicate Allowed?" is tenant-wide', { tag: ['@TC_MSTR_025', '@p2', '@masters', '@item-master', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_025', createsData: true });
  const item = os.freshName('QA_Ten_MSTR025');
  let orig = '';
  let b: App | null = null;

  /** Session `s`: Item > Create > Settings icon, read the option (the panel is closed again). */
  const readOption = async (s: App): Promise<string> => {
    await itemList(s);
    await createForm(s);
    const v = s.failed ? '' : await ui.readFormSetting(s.page, LABEL);
    await s.note(`${LABEL} read: ${v}`);
    await os.home(s);
    return v;
  };

  try {
  await test.step('Precondition: note the current value of "Product Name Duplicate Allowed?"; an existing item to copy the name of', async () => {
    await app.useCompany(os.COMPANY);
    if (!app.failed) orig = (await cr.readSetting(app.page, LABEL)).value;
    await app.note(`${LABEL} is ${orig} before the case`);
    await app.ensureSetting(`${LABEL} = ${orig}`);   // no change: only so the fixture knows what to put back
    await itemList(app);
    await createForm(app);
    await mandatory(app, item);
    await saveNoOpening(app);
    await os.home(app);
  });
  await test.step('1. Session 1: open Master > Inventory Master > Item > Create > Settings icon', async () => {
    await itemList(app);
    await createForm(app);
  });
  await test.step('2. Set "Product Name Duplicate Allowed?" = Yes and press Esc', async () => {
    await app.formSetting(`${LABEL} = Yes`);
    ui.changedInUi(app, LABEL, 'Yes');
    await os.home(app);
  });
  await test.step('3. Session 2: refresh (or log in again), open Item > Create > Settings icon and read the same option', async () => {
    if (app.failed) return;
    b = await secondSession(app, os.COMPANY);
    await b.reload();
    const v = await readOption(b);
    okB(b);
    // Session 2 shows Yes after step 3: the setting is company-wide, not per user
    expect(v, 'session 2 reads the option').toBe('Yes');
  });
  await test.step('4. Session 2: create an item with the name of an existing item and a different packing; save', async () => {
    if (!b) return;
    await itemList(b);
    await createForm(b);
    await mandatory(b, item);
    await b.fill('#txtPacking', '1X10');
    // The duplicate item saves in session 2
    await saveNoOpening(b);
    await itemList(b, item);
    okB(b);
    expect(await rowCount(b, item), `${item} rows after the save in session 2`).toBe(2);
    await os.home(b);
  });
  await test.step('5. Session 1: set the option back to its original value and press Esc', async () => {
    await app.page.bringToFront();
    await app.reload();
    await itemList(app);
    await createForm(app);
    await app.formSetting(`${LABEL} = ${orig}`);
    ui.changedInUi(app, LABEL, orig);
    await os.home(app);
  });
  await test.step('6. Session 2: refresh and read the option again', async () => {
    if (!b) return;
    await b.page.bringToFront();
    await b.reload();
    const v2 = await readOption(b);
    okB(b);
    // After restoring, both sessions show the original value
    expect(v2, 'session 2 after the restore').toBe(orig);
    await app.page.bringToFront();
    const v1 = await readOption(app);
    if (!app.failed) expect(v1, 'session 1 after the restore').toBe(orig);
  });

  } finally {
  await app.cleanup(async () => {
    if (b) await closeSession(b);
    await app.page.bringToFront().catch(() => undefined);
    await removeItem(app, item);
    await os.home(app);
  });
  }
});
