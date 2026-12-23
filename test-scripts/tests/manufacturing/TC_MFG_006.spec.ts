// TC_MFG_006: BOM Name of 3 characters, 4 characters, 50 characters, 51 characters; unicode and special characters   (P2)
// Source: test-cases/library/manufacturing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet: BOM is not tied to a trade, only the Control Room switch gates the menus).
// Setting: 'Bill Of Material(BOM)' (S.No 367, select#ddl4559, default No) = Yes with app.ensureSetting; the fixture puts the original value back, pass or fail.
// Test data: none is saved (the editor is closed with Esc). The items of the precondition are not needed: only the BOM Name
// box is typed into.
// Rules from the code (billofmaterialmaster.html:26): minlength=4, maxlength=50, required. "Marked too short" is read as the
// Angular state of the box (class ng-invalid) plus a validation message on screen.
// QUESTION: the message text at 3 characters was never seen live (sheet: UNVERIFIED); the regex takes min/minimum/at least/4.
// Step 5 types the 51 characters key by key (a real paste and typing both stop at maxlength; Playwright fill would not).
// Screens: never seen live with BOM on; selectors from ai-projects e2e/pages/manufacturing (bom_master.py, bom_grids.py, stock_vouchers.py) and the Angular source they cite.
// Not destructive (nothing saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Garment';
const MODAL = 'ngb-modal-window';
const SEARCH = 'input[placeholder="Search here.."]';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

/** Waits (at most `ms`) until the toasts read by `read` match `re`; returns every toast text seen. */
async function toastLike(app: App, read: () => Promise<string>, re: RegExp, ms = 15000): Promise<string> {
  for (let t = 0; t < ms && !app.pendingFailure; t += 250) {
    const s = await read();
    if (re.test(s)) return s;
    await app.page.waitForTimeout(250);
  }
  return read();
}

// Side menu (TC_INV_029 finds the group the same way). TODO live: the 'Bill of Materials' sub-group and its entries are
// found by their text / title (ai-projects e2e/pages/manufacturing/menu.py: Material Master, Material Issue, Material Received).
const STOCK_GROUP = 'xpath=(//a[contains(@class,"dropdown-toggle")][contains(normalize-space(.),"Stock Management") or contains(@title,"Stock Management")])[1]';
const STOCK_OPEN = 'xpath=(//a[@title="Stock Transfer" or normalize-space(.)="Stock Transfer" or @title="Physical Stock" or normalize-space(.)="Physical Stock"])[1]';
const BOM_GROUP = 'xpath=(//a[normalize-space(.)="Bill of Materials" or @title="Bill of Materials"])[1]';
const menuEntry = (entry: string) => `xpath=(//a[@title="${entry}" or normalize-space(.)="${entry}"])[1]`;
type BomScreen = 'Material Master' | 'Material Issue' | 'Material Received';

/** Side menu: Stock Management > Bill of Materials > `entry`. */
async function openBom(app: App, entry: BomScreen): Promise<void> {
  await os.home(app);
  if (!(await app.page.locator(STOCK_OPEN).isVisible().catch(() => false))) {
    await app.click(STOCK_GROUP, { note: 'Side menu: Stock Management' });
    await app.sleep(1.5);
  }
  if (!(await app.page.locator(menuEntry(entry)).isVisible().catch(() => false))) {
    await app.click(BOM_GROUP, { note: 'Stock Management > Bill of Materials' });
    await app.sleep(1.5);
  }
  await app.click(menuEntry(entry), { note: `Bill of Materials > ${entry}` });
  await app.sleep(3);
}

// BOM editor and list (ai-projects e2e/pages/manufacturing/bom_master.py, bom_grids.py; billofmaterialmaster.html:26-112):
// header #txtbomname / #txtitemname / #txtqty; grids #rmcproduct (raw), #byproduct, #additional with footers #<id>Foot;
// list /transaction/billofmaterial, columns bomName / product / quantity / byproductQuantity / billDate. Not seen live yet.
const RAW = '#rmcproduct';
const BYP = '#byproduct';
const ADD = '#additional';
const SAVED = /Record saved successfully\./i;
const gridCell = (grid: string, row: number, col: string) => `${grid} .ag-row[row-index="${row}"] [col-id="${col}"] >> nth=0`;
const BOM_ROW = (n: string) => `//div[@role="row"][.//div[@col-id="bomName"][normalize-space()="${n}"]]`;
const ROW_BTN = (n: string, what: 'Edit' | 'Delete') =>
  `xpath=${BOM_ROW(n)}//button[@title="${what}" or normalize-space()="${what}" or contains(@id,"${what.slice(1)}") or contains(@class,"${what.toLowerCase()}")]`;

/** Stock Management > Bill of Materials > Material Master: the list (heading "Material Master"), searched for `search`. */
async function bomList(app: App, search = ''): Promise<void> {
  await openBom(app, 'Material Master');
  await app.waitText('Material Master');
  await app.sleep(2);
  if (search) {
    await app.fill(SEARCH, search, { note: `Search ${search}` });
    await app.sleep(2.5);
  }
}

/** Rows of the list whose BOM Name is `name` (the list must be open). */
async function bomRows(app: App, name: string): Promise<number> {
  return app.page.locator(`xpath=${BOM_ROW(name)}`).count().catch(() => 0);
}

/** Material Master list > F2: the BOM editor opens with the cursor in BOM Name. */
async function bomNew(app: App): Promise<void> {
  await bomList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.assertVisible('#txtbomname', { note: 'the BOM editor is open' });
  await app.sleep(1.5);
}

/** In the open picker window `title`: search `text` and take its row. */
async function pickIn(app: App, title: string, text: string): Promise<void> {
  await app.waitText(title);
  await app.sleep(1);
  await app.fill(`xpath=(//${MODAL}//input[@id="SearchBox" or @id="searchItems" or @type="search" or contains(@placeholder,"Search")])[1]`, text, { insideModal: true, note: `Search ${text}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//${MODAL}//div[@role="gridcell"][normalize-space()="${text}"])[1]`, { insideModal: true, note: `Take ${text}` });
  await app.sleep(1);
  await app.press('Enter', { optional: true, ifText: title, note: `${title}: Enter (only when it is still open)` });
  await app.sleep(2);
}

/** BOM Name, Item to Produce (Select Item), Qty and Enter (the cursor goes to the Raw Materials Consumed grid). */
async function bomHeader(app: App, name: string, item: string, qty: number): Promise<void> {
  await app.fill('#txtbomname', name, { note: `BOM Name ${name}` });
  await app.click('#txtitemname', { note: 'Item to Produce' });
  await pickIn(app, 'Select Item', item);
  await app.assertValue('#txtitemname', item);
  await app.fill('#txtqty', qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txtqty' });
  await app.sleep(1.5);
}

/** Item cell of grid row `row`: Space opens the picker of that grid. */
async function openPicker(app: App, grid: string, row: number, title: string): Promise<void> {
  const ed = `${grid} #txt-itemLinkID-${row}`;
  if (!(await app.page.locator(ed).first().isVisible().catch(() => false))
      && !(await app.page.getByText(title).first().isVisible().catch(() => false))) {
    await app.click(gridCell(grid, row, 'itemLinkID'), { note: `Row ${row + 1}: Item cell` });
    await app.sleep(1);
  }
  await app.press('Space', { target: ed, optional: true, unlessText: title, note: `Space: ${title}` });
  await app.waitText(title);
}

/** Quantity cell of grid row `row`: type `qty`, Enter. */
async function gridQty(app: App, grid: string, row: number, qty: number): Promise<void> {
  const inp = `${grid} .ag-row[row-index="${row}"] [col-id="quantity"] input >> nth=0`;
  if (!(await app.page.locator(inp).isVisible().catch(() => false))) {
    await app.click(gridCell(grid, row, 'quantity'), { note: `Row ${row + 1}: Quantity cell` });
    await app.sleep(1);
  }
  await app.fill(inp, qty, { note: `Row ${row + 1}: Quantity ${qty}` });
  await app.press('Enter', { target: inp });
  await app.sleep(1.5);
}

/** Raw Materials Consumed row `row`: Space, 'Select Raw Materials Item' -> `item`; Quantity `qty`, Enter. */
async function rawRow(app: App, row: number, item: string, qty: number): Promise<void> {
  await openPicker(app, RAW, row, 'Select Raw Materials Item');
  await pickIn(app, 'Select Raw Materials Item', item);
  await gridQty(app, RAW, row, qty);
}

/** Clicks Save of the open BOM editor; returns the reader of the toasts shown from then on. */
async function bomSave(app: App): Promise<() => Promise<string>> {
  const toasts = os.watchToasts(app);
  await app.click('xpath=//button[normalize-space(.)="Save" or starts-with(normalize-space(.),"Save")] >> visible=true', { note: 'Save' });
  return toasts;
}

/** A whole BOM of this run (TC_MFG_002 flow): name, finished item, qty, raw rows; F10 + Enter skips By-Product; Save. */
async function makeBom(app: App, name: string, fg: string, qty: number, raws: [string, number][]): Promise<void> {
  await bomNew(app);
  await bomHeader(app, name, fg, qty);
  for (let i = 0; i < raws.length; i++) await rawRow(app, i, raws[i][0], raws[i][1]);
  await app.press('F10', { note: 'F10: By-Product Generated' });
  await app.press('Enter', { note: 'Enter: skip By-Product' });
  await app.sleep(1);
  const said = await toastLike(app, await bomSave(app), SAVED);
  halt(app);
  expect(said, `test data: BOM ${name} saved`).toMatch(SAVED);
  await app.sleep(2);
}

/** Clean-up: Material Master list > the BOM's Delete > Yes ("Record updated successfully.", ai-projects pack K3). */
async function deleteBom(app: App, name: string): Promise<void> {
  await bomList(app, name);
  if (!(await bomRows(app, name))) return;
  await app.click(ROW_BTN(name, 'Delete'), { optional: true, note: `Delete ${name}` });
  await app.sleep(1);
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Yes' });
  await app.sleep(3);
}

const NAME = '#txtbomname';
const SHORT_MSG = /(min(imum)?|at least)[^.]{0,30}4|4[^.]{0,20}char|too short/i;

test("BOM Name of 3 characters, 4 characters, 50 characters, 51 characters; unicode and special characters", { tag: ["@TC_MFG_006", "@p2", "@manufacturing", "@bom", "@boundary"] }, async ({ app }) => {
  app.meta({ id: 'TC_MFG_006', createsData: false });
  const invalid = async () => /\bng-invalid\b/.test((await app.page.locator(NAME).first().getAttribute('class')) || '');
  const retype = async (text: string) => {
    halt(app);
    const box = app.page.locator(NAME).first();
    await box.click();
    await box.press('Control+a');
    await box.press('Backspace');
    await box.pressSequentially(text, { delay: 20 });
  };

  try {
    await app.useCompany(CO);
    await app.ensureSetting('Bill Of Material(BOM) = Yes');

    await test.step("1. Open Stock Management > Bill of Materials > Material Master (list heading \"Material Master\")", async () => {
      await bomList(app);
    });

    await test.step("2. Press F2 (or click \"Create/F2\"); the BOM editor opens with the cursor in BOM Name", async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.assertVisible(NAME, { note: 'the BOM editor is open' });
      await app.sleep(1.5);
    });

    await test.step("3. In BOM Name type 3 characters \"ABC\" and press Tab; look under the field", async () => {
      await retype('ABC');
      await app.press('Tab', { target: NAME });
      await app.sleep(1.5);
      halt(app);
      expect(await invalid(), '3 characters: the field is marked invalid (minlength 4)').toBe(true);
      await expect(app.page.getByText(SHORT_MSG).first(), '3 characters: a too-short message under the field').toBeVisible({ timeout: 5000 });
    });

    await test.step("4. Change it to 4 characters \"ABCD\" and press Tab", async () => {
      await retype('ABCD');
      await app.press('Tab', { target: NAME });
      await app.sleep(1.5);
      halt(app);
      expect(await invalid(), '4 characters: the field is not marked').toBe(false);
      await expect(app.page.getByText(SHORT_MSG), '4 characters: no length message').toHaveCount(0);
    });

    await test.step("5. Paste a 51-character text (e.g. 51 x \"A\"); count the characters kept", async () => {
      await retype('A'.repeat(51));
      await app.sleep(1);
      halt(app);
      const kept = await app.page.locator(NAME).first().inputValue();
      await app.note(`characters kept: ${kept.length}`);
      expect(kept.length, 'only 50 characters stay in the field (maxlength 50)').toBe(50);
    });

    await test.step("6. Type a name with unicode and special characters, e.g. \"QA BOM é-&_/#\"", async () => {
      const text = 'QA BOM é-&_/#';
      await retype(text);
      await app.press('Tab', { target: NAME });
      await app.sleep(1);
      halt(app);
      expect(await app.page.locator(NAME).first().inputValue(), 'unicode / special characters stay exactly as typed').toBe(text);
    });

    await test.step("7. Close with Esc without saving", async () => {
      await app.press('Escape', { note: 'Esc' });
      await os.home(app);   // answers "close?" with Yes: nothing is saved
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
