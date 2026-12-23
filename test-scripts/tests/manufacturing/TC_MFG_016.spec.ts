// TC_MFG_016: Material Issue party picker   (P2)
// Source: test-cases/library/manufacturing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet: BOM is not tied to a trade, only the Control Room switch gates the menus).
// Setting: 'Bill Of Material(BOM)' (S.No 367, select#ddl4559, default No) = Yes with app.ensureSetting; the fixture puts the original value back, pass or fail.
// Test data: none (the window is closed with Esc). Ledgers Production Department (predefined, Sundry Creditor (Manufacturer))
// and Cash are only looked at, never changed. The window filters on group id 42 (billofmaterialissue.factory.ts:29).
// "Not offered" for Cash: no row of the window reads Cash (or Cash Account, MargBooks' cash ledger name).
// UNVERIFIED (sheet): what happens when another ledger name is typed into the party field.
// Screens: never seen live with BOM on; selectors from ai-projects e2e/pages/manufacturing (bom_master.py, bom_grids.py, stock_vouchers.py) and the Angular source they cite.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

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

// Material Issue (sale-type, /sale/matissue) and Material Received (purchase-type, /purchase/matrecieve): the common
// transaction screen (ai-projects stock_vouchers.py). F2 opens the party window; item grid as lib/purchaseSteps
// (#txt-itemLinkID-N, 'Select Item', #txt-quantity-N). Not seen live yet: the save is clicked until the app answers.
const PARTY = 'Production Department';
const ISSUE_SAVED = /Bill of Material saved successfully!/i;

/** Stock Management > Bill of Materials > `entry`, Create/F2: the party window opens. */
async function voucherNew(app: App, entry: BomScreen): Promise<void> {
  await openBom(app, entry);
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(3);
  await app.assertVisible(`${MODAL} input#SearchBox`, { note: 'the party window is open' });
}

/** Line `row`: Product `item` from 'Select Item', Quantity `qty`, Enter; the rate and discount cells are passed with Enter. */
async function voucherLine(app: App, row: number, item: string, qty: number): Promise<void> {
  if (row > 0 && !(await app.page.locator(`#txt-itemLinkID-${row}`).first().isVisible().catch(() => false))) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { optional: true, note: `Line ${row + 1}: Product cell` });
    await app.sleep(1);
  }
  await pur.pickItemAt(app, row, item);
  await pur.cellAt(app, row, 'quantity', qty);
}

/** Leaves the rate (and discount) cell of line `row` with Enter, so the next line is ready. */
async function passRate(app: App, row: number): Promise<void> {
  await app.press('Enter', { target: `#txt-salePurchaseRate-${row}`, optional: true, note: 'Rate: Enter' });
  await app.sleep(1);
  await app.press('Enter', { target: `#txt-discount1-${row}`, optional: true, note: 'Disc: Enter' });
  await app.sleep(1);
}

/** Clicks Save until the app answers with a toast (at most 3 clicks: F10 first walks the footer boxes). */
async function voucherSave(app: App, toasts: () => Promise<string>): Promise<string> {
  for (let i = 0; i < 3 && !app.pendingFailure; i++) {
    if (await toasts()) break;
    await app.click('xpath=//button[contains(normalize-space(.),"Save")] >> visible=true', { note: `Save (click ${i + 1})` });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true, note: 'Mode Of Payment: SAVE (only when shown)' });
    await toastLike(app, toasts, /\S/, 5000);
  }
  return toasts();
}

/** Clean-up: the voucher list of `entry` > row `no` > Delete > Yes (lib/purchaseSteps.deleteListRow, every step optional). */
async function deleteVoucher(app: App, entry: BomScreen, no: string): Promise<void> {
  if (!no) return;
  await openBom(app, entry);
  await app.sleep(2);
  await pur.deleteListRow(app, no);
}

const BOX = `${MODAL} input#SearchBox`;
const cells = (app: App) => app.page.locator(`xpath=//${MODAL}//div[@role="gridcell"]`);

test("Material Issue party picker", { tag: ["@TC_MFG_016", "@p2", "@manufacturing", "@bom", "@party"] }, async ({ app }) => {
  app.meta({ id: 'TC_MFG_016', createsData: false });

  try {
    await app.useCompany(CO);
    await app.ensureSetting('Bill Of Material(BOM) = Yes');

    await test.step("1. Open Stock Management > Bill of Materials > Material Issue", async () => {
      await openBom(app, 'Material Issue');
    });

    await test.step("2. Press F2; the party window opens", async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.sleep(3);
      await app.assertVisible(BOX, { note: 'the party window is open' });
    });

    await test.step("3. In the search box type Production; look at the list", async () => {
      await app.fill(BOX, 'Production', { insideModal: true, note: 'Search Production' });
      await app.sleep(2.5);
      halt(app);
      await expect(cells(app).filter({ hasText: /^\s*Production Department\s*$/i }).first(), '"Production Department" is offered').toBeVisible({ timeout: 15000 });
    });

    await test.step("4. Clear the search and type Cash; look at the list", async () => {
      await app.fill(BOX, '', { insideModal: true, note: 'Clear the search' });
      await app.sleep(1);
      await app.fill(BOX, 'Cash', { insideModal: true, note: 'Search Cash' });
      await app.sleep(3);
      halt(app);
      await expect(cells(app).filter({ hasText: /^\s*Cash( Account)?\s*$/i }), '"Cash" is not offered (only Sundry Creditor (Manufacturer) ledgers)').toHaveCount(0);
    });

    await test.step("5. Press Esc and close without saving", async () => {
      await app.press('Escape', { note: 'Esc' });
      await os.home(app);   // "close?" -> Yes: nothing saved
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
