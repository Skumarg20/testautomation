// TC_GRBI_112: Scanning the same weighing barcode item twice merges quantity into the existing row   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; the old AI script (never run) used a barcode 000001 and a separator '@'
// that no QA company had.
// Test data the script makes itself: a NEW single-unit item per run (QA_Item_GRBI_112_<time>, PCS, conversion 1, Unit in
// Decimal = Y, Sale Rate 250) with a NEW 6-digit barcode (5 + clock digits) instead of the sheet's 000001.
// Settings: Barcode Required = Master wise, Weighing Scale Required = Yes and Item merge in sale (Yes, then No) through
// the library (put back by the fixture); Weighing Scale Configuration Separator '@' typed and put back by this spec.
// Data notes: company QA Billing General (the sheet: 'QA Grocery or QA Billing General'); party Cash Account; no bill
// is saved.
// Expected (sheet): Merge = Yes: one row, Qty 0.500, Amount 125.00 (0.5 x 250); Merge = No: two rows, Qty 0.200 (Amount
// 50.00) and Qty 0.300 (Amount 75.00).
// Destructive: creates one item; changes settings only in the QA company and puts them back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as crUi from '../../lib/crUi';

// ------------------------------------------------------------------ local steps of this spec (no lib file is changed)
// Proven live: the barcode cell of the sale grid (tmp_barcode / #txt-tmp_barcode-<row>, 'Barcode Not Available',
// 'Total : 0 Product') in QA Billing General (TC_GRBI_129, passed 20-Nov-2026); the grid columns quantity /
// DisplayAmount, DisplayAmount = qty x rate before tax (TC_COTH_186: 3 x 47 = 141.00 on a 5% item); Create Item as
// lib/testData.ensureItem (TC_CMAS_063, passed 15-Dec-2026); os.home / os.pickParty (FE_OS_*).
const COMPANY = 'QA Billing General';
const LAST = 'xpath=(//ngb-modal-window)[last()]';
// TODO live: control names from the code (createForm 'Barcode', 'Decimal', 'DefaultSaleQuantity'; backend/knowledge/inventory.yaml)
const BARCODE_BOX = '#txtBarcode';
const DECIMAL_BOX = 'xpath=(//select[@formcontrolname="Decimal" or @id="deciaml"])[1]';
const SALE_QTY_BOX = 'xpath=(//input[@formcontrolname="DefaultSaleQuantity" or @id="txtDefaultSaleQuantity"])[1]';

/** `prefix` + the clock's last digits, `len` characters: a barcode no earlier run used. */
function freshBarcode(prefix: string, len: number): string {
  return (prefix + String(Date.now()).slice(-(len - prefix.length))).slice(0, len);
}

interface ItemSpec { name: string; barcode: string; decimal: 'Yes' | 'No'; rate: number; saleQty?: number; category?: string; agency?: string }

/** Master > Item > Create (Alt+I, F2): Unit PCS, Unit in Decimal, the first HSN and tax category, Company (agency),
 *  Category, Barcode, M.R.P = Sale Rate = rate, Default Sale Qty; saved without opening stock. */
async function createItem(app: App, it: ItemSpec): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', it.name.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', it.name, { note: `Product ${it.name}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.select(DECIMAL_BOX, it.decimal, { note: `Unit in Decimal = ${it.decimal}` });
  await app.assertValue(DECIMAL_BOX, it.decimal);
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category (the asserted Amount is before tax)' });
  await app.sleep(1.5);
  const agency = it.agency ?? 'Others';
  await app.click('#txtcompName', { note: 'Company (agency)' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', agency, { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${agency}"]`, { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', agency);
  if (it.category) {
    // TODO live: the Category lookup of Create Item (autocompletecategory, id 'category'): typed name + Enter
    await app.click('#category', { note: 'Category' });
    await app.fill('#category', it.category, { note: `Category ${it.category}` });
    await app.sleep(2);
    await app.press('Enter', { target: '#category' });
    await app.sleep(1.5);
    await app.assertValue('#category', it.category);
  }
  await app.click(BARCODE_BOX, { note: 'Barcode (shown with Barcode Required = Master wise)' });
  await app.press('Control+a', { target: BARCODE_BOX });
  await app.fill(BARCODE_BOX, it.barcode, { note: `Barcode ${it.barcode}` });
  await app.assertValue(BARCODE_BOX, it.barcode);
  await app.fill('#txtmrp', it.rate, { optional: true, note: `M.R.P ${it.rate} (a sale rate above M.R.P is refused)` });
  await app.fill('#txtratea', it.rate, { note: `Sale Rate ${it.rate}` });
  if (it.saleQty !== undefined) {
    await app.press('Control+a', { target: SALE_QTY_BOX });
    await app.fill(SALE_QTY_BOX, it.saleQty, { note: `Default Sale Qty ${it.saleQty}` });
  }
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Sale > Bill > Alt+N; the party stays Cash Account (picked when the bill asks for a party). */
async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill: new bill (Alt+N)' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  if (!app.failed && (await app.page.locator('ngb-modal-window:visible', { hasText: 'Select Party' }).count())) {
    await os.pickParty(app, 'Cash Account');
  }
}

/** Type `code` in the Barcode cell of grid row `row` (0 = first) and press Enter, as a scanner does. */
async function scan(app: App, row: number, code: string): Promise<void> {
  const box = `#txt-tmp_barcode-${row}`;
  await app.click(`xpath=//div[@row-index="${row}"]//div[@col-id="tmp_barcode"]`, { note: `Barcode cell of row ${row + 1}` });
  await app.sleep(1.5);
  for (const ch of code) await app.press(ch, { target: box });
  await app.assertValue(box, code);
  await app.press('Enter', { target: box, note: `Scan ${code}` });
  await app.sleep(2.5);
}

/** Text of a cell of the sale grid ('' when the test already failed or the cell is not there). */
async function cell(app: App, row: number, col: string): Promise<string> {
  if (app.failed) return '';
  return (await app.page.locator(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`).innerText({ timeout: 5000 }).catch(() => '')).trim();
}

/** 'Total : N Product' of the open bill (-1 when not shown). */
async function products(app: App): Promise<number> {
  const t = await app.page.locator('body').innerText().catch(() => '');
  const m = /Total\s*:\s*(\d+)\s*Product/i.exec(t);
  return m ? Number(m[1]) : -1;
}

/** Text of the open windows (alerts), '' when none. */
async function windows(app: App): Promise<string> {
  return (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ');
}
// ------------------------------------------------------------------ Weighing Scale Configuration (Control Room)
// Control Room screen as lib/crUi (live 14-Dec-2026). 'Don't Save' carries id btnYes too: it is clicked by its text.
// TODO live: the window 'Weighing Scale Configuration' was never opened by a test; its boxes are found by the form
// control names of ReadPortSetting.ts (separator, barcodewidth, valuewithseparator, dividebarcodequnatity) or by the
// labels the sheet uses.
type CfgKey = 'separator' | 'barcodewidth' | 'valuewithseparator' | 'dividebarcodequnatity';
const CFG_LABEL: Record<CfgKey, string> = {
  separator: 'Separator', barcodewidth: 'Barcode width', valuewithseparator: 'Value with separator', dividebarcodequnatity: 'Divide barcode quantity',
};
const cfgBox = (k: CfgKey) => `xpath=(//ngb-modal-window//*[@formcontrolname="${k}"] | //ngb-modal-window//*[normalize-space(text())="${CFG_LABEL[k]}"]/following::*[self::input or self::select][1])[1]`;
const WEIGH_CONFIGURE = `xpath=(//div[contains(@class,'row')][./div[normalize-space()='Weighing Scale Required']]//button[normalize-space()='Configure'])[1]`;

/** Control Room > search 'Weighing' > Configure on 'Weighing Scale Required': the configuration window is open. */
async function openWeighingConfig(app: App): Promise<void> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'Weighing').catch((e) => app.note(`Control Room search box: ${String(e).slice(0, 120)}`));
  await app.click(WEIGH_CONFIGURE, { note: "Configure on the 'Weighing Scale Required' row" });
  await app.waitText('Weighing Scale Configuration');
  await app.sleep(1.5);
}

async function readCfg(app: App, k: CfgKey): Promise<string> {
  if (app.failed) return '';
  return String(await app.page.locator(cfgBox(k)).evaluate((e) => (e.tagName === 'SELECT'
    ? ((e as HTMLSelectElement).selectedOptions[0]?.text ?? '') : (e as HTMLInputElement).value), undefined, { timeout: 8000 }).catch(() => '')).trim();
}

async function setCfg(app: App, k: CfgKey, v: string): Promise<void> {
  const isSelect = (await app.page.locator(cfgBox(k)).evaluate((e) => e.tagName === 'SELECT', undefined, { timeout: 8000 }).catch(() => false));
  if (isSelect) {
    await app.select(cfgBox(k), v, { note: `${CFG_LABEL[k]}: ${v || '(blank)'}` });
  } else {
    await app.press('Control+a', { target: cfgBox(k) });
    await app.fill(cfgBox(k), v, { note: `${CFG_LABEL[k]}: ${v || '(clear)'}` });
  }
  await app.assertValue(cfgBox(k), v);
}

/** Save in the configuration window, then leave the Control Room without saving anything else. */
async function saveCfgAndClose(app: App): Promise<void> {
  await app.click(`${LAST}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Save (Weighing Scale Configuration)' });
  await app.sleep(2);
  await app.click(crUi.OK_BTN, { optional: true, insideModal: true, note: 'OK, if asked' });
  await app.press('Escape', { optional: true, note: 'Close the window / the Control Room' });
  await app.sleep(1.5);
  await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Control Room: Don't Save (nothing else changed)" });
  await app.sleep(1.5);
  await os.home(app);
}

/** Weighing Scale Configuration values: set (and saved) as `want`; returns what they were, for the put back. */
async function weighingConfig(app: App, want: Partial<Record<CfgKey, string>>): Promise<Partial<Record<CfgKey, string>>> {
  await openWeighingConfig(app);
  const was: Partial<Record<CfgKey, string>> = {};
  for (const k of Object.keys(want) as CfgKey[]) was[k] = await readCfg(app, k);
  await app.note(`Weighing Scale Configuration before the test: ${JSON.stringify(was)}`);
  for (const k of Object.keys(want) as CfgKey[]) await setCfg(app, k, want[k] ?? '');
  await saveCfgAndClose(app);
  return was;
}

/** Put the configuration values back (clean-up). */
async function putBackWeighing(app: App, was: Partial<Record<CfgKey, string>>): Promise<void> {
  if (!Object.keys(was).length) return;
  await openWeighingConfig(app);
  for (const k of Object.keys(was) as CfgKey[]) await setCfg(app, k, was[k] ?? '');
  await saveCfgAndClose(app);
}

test('Scanning the same weighing barcode item twice merges quantity into the existing row',
  { tag: ['@TC_GRBI_112', '@p2', '@sales', '@weighing'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_112', createsData: true });
  const item = os.freshName('QA_Item_GRBI_112');
  const bc = freshBarcode('5', 6);
  const RATE = 250;
  let cfgWas: Partial<Record<CfgKey, string>> = {};
  try {
    await test.step("Preconditions: company, Weighing Scale Required = Yes with Separator '@', single-unit item with the barcode, rate 250, Unit in Decimal = Y", async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Barcode Required = Master wise', { note: 'the sale bill shows a Barcode column' });
      await app.setSetting('Weighing Scale Required = Yes');
      cfgWas = await weighingConfig(app, { separator: '@' });
      await createItem(app, { name: item, barcode: bc, decimal: 'Yes', rate: RATE });
    });

    await test.step("1. Open Dashboard > Settings icon > Control Room > Configure, search 'Item merge in sale', set Yes, Save", async () => {
      await app.setSetting('Item merge in sale = Yes');
    });

    await test.step('2-3. Open Sale > Bill and click Create (new sale bill); In Party select Cash (or any debtor) and press Enter until the cursor is in the item / barcode cell', async () => {
      await newBill(app);
    });

    await test.step(`4. Scan 000001@0.2 and press Enter (here ${bc}@0.2)`, async () => {
      await scan(app, 0, `${bc}@0.2`);
    });

    await test.step(`5. Scan 000001@0.3 and press Enter (here ${bc}@0.3)`, async () => {
      await scan(app, 1, `${bc}@0.3`);
    });

    await test.step('6. Count the item rows and read Qty and Amount', async () => {
      if (app.failed) return;
      await app.screenshot('TC_GRBI_112_merge');
      expect(await products(app), 'Merge = Yes: one row for the item').toBe(1);
      expect(await cell(app, 0, 'itemLinkID'), 'the row is the scanned item').toContain(item);
      expect(os.num(await cell(app, 0, 'quantity')), 'Merge = Yes: Qty 0.500').toBe(0.5);
      expect(os.num(await cell(app, 0, 'DisplayAmount')), `Merge = Yes: Amount 0.5 x ${RATE} = 125.00`).toBe(0.5 * RATE);
    });

    await test.step('7. Press Esc and discard the bill', async () => {
      await os.home(app);
    });

    await test.step('8. In Dashboard > Settings icon > Control Room > Configure set Item merge in sale = No, Save', async () => {
      await app.setSetting('Item merge in sale = No');
    });

    await test.step('9. Open a new Sale > Bill and repeat the two scans', async () => {
      await newBill(app);
      await scan(app, 0, `${bc}@0.2`);
      await scan(app, 1, `${bc}@0.3`);
    });

    await test.step('10. Count the rows again and discard the bill', async () => {
      if (!app.failed) {
        await app.screenshot('TC_GRBI_112_nomerge');
        expect(await products(app), 'Merge = No: two rows').toBe(2);
        expect(await cell(app, 0, 'itemLinkID'), 'row 1 is the scanned item').toContain(item);
        expect(await cell(app, 1, 'itemLinkID'), 'row 2 is the scanned item').toContain(item);
        expect(os.num(await cell(app, 0, 'quantity')), 'Merge = No: row 1 Qty 0.200').toBe(0.2);
        expect(os.num(await cell(app, 0, 'DisplayAmount')), `row 1 Amount 0.2 x ${RATE} = 50.00`).toBe(0.2 * RATE);
        expect(os.num(await cell(app, 1, 'quantity')), 'Merge = No: row 2 Qty 0.300').toBe(0.3);
        expect(os.num(await cell(app, 1, 'DisplayAmount')), `row 2 Amount 0.3 x ${RATE} = 75.00`).toBe(0.3 * RATE);
      }
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await putBackWeighing(app, cfgWas);
    });
  }
});
