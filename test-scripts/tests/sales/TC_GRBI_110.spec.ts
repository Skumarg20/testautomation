// TC_GRBI_110: Weighing barcode with separator but nothing after it falls back to default quantity   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; the old AI script (never run) used a barcode 000001 and a separator '@'
// that no QA company had, and did not set Default Qty.
// Test data the script makes itself: a NEW item per run (QA_Item_GRBI_110_<time>, PCS, Sale Rate 40, no item / category /
// agency default qty) with a NEW 6-digit barcode (6 + clock digits) instead of the sheet's 000001.
// Settings: Barcode Required = Master wise and Weighing Scale Required = Yes (put back by the fixture); Weighing Scale
// Configuration Separator '@', POS? > Configure > Default Qty = 1 and the Default Qty popup (Item, Category, Agency sale
// unticked) are typed and put back by this spec.
// Data notes: company QA Billing General (the sheet: 'QA Grocery or QA Billing General'); party Cash Account; the bill is
// never saved. The sheet's 'POS? = Yes' is NOT set: POS? is one-way and No in every QA company; only its Configure
// window is used for Default Qty (if the app allows Configure only with POS? = Yes, the step fails there).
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
// ------------------------------------------------------------------ Control Room > POS? > Configure > Default Qty (4097)
// POS? itself is never changed (it is one-way, and No in every QA company); only its Configure window is used.
// TODO live: the POS? Configuration window was never opened by a passed test; 'Default Qty' is a number box (the
// library's setSetting changes only drop-downs and tick boxes, so it is typed here and put back by this spec).
const POS_CONFIGURE = `xpath=(//div[contains(@class,'row')][./div[normalize-space()='POS?']]//button[normalize-space()='Configure'])[1]`;
const DEF_QTY_BOX = `xpath=(//ngb-modal-window//*[normalize-space(text())="Default Qty"]/following::input[1])[1]`;

/** Reads Control Room > POS? > Configure > Default Qty; when `want` is given and differs, types it and saves.
 *  Returns the value it had. Leaves the Control Room without saving anything else. */
async function posDefaultQty(app: App, want?: number): Promise<string> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'POS?').catch((e) => app.note(`Control Room search box: ${String(e).slice(0, 120)}`));
  await app.click(POS_CONFIGURE, { note: "Configure next to 'POS?' (POS? itself is not changed)" });
  await app.waitText('Pick item from barcode');
  await app.sleep(1.5);
  const was = app.failed ? '' : (await app.page.locator(DEF_QTY_BOX).inputValue({ timeout: 8000 }).catch(() => '')).trim();
  await app.note(`POS? > Default Qty is ${JSON.stringify(was)}`);
  if (want !== undefined && os.num(was) !== want) {
    await app.press('Control+a', { target: DEF_QTY_BOX });
    await app.fill(DEF_QTY_BOX, want, { note: `Default Qty = ${want}` });
    await app.assertValue(DEF_QTY_BOX, String(want));
    await app.click(`${LAST}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Save (POS? Configuration)' });
    await app.sleep(2);
    await app.click(crUi.OK_BTN, { optional: true, insideModal: true, note: 'OK, if asked' });
  }
  await app.press('Escape', { optional: true, note: 'Close the window / the Control Room' });
  await app.sleep(1.5);
  await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Control Room: Don't Save (POS? stays as it was)" });
  await app.sleep(1.5);
  await os.home(app);
  return was;
}
// ------------------------------------------------------------------ Control Room 'Default Qty' settings popup
// The sheet: Control Room > search 'Default Qty' > open its settings popup (Item / Category / Agency check boxes for
// sale and purchase, Default Qty box) - DefaultqtySalePurchaseComponent (defaultqtySalePurchase.component.ts:78-198).
// TODO live: where the popup opens (the case says UNVERIFIED) and its controls were never seen on the screen; the
// popup is opened from the row that shows 'Default Qty' (its Configure button or its settings icon) and the boxes are
// found by their caption in the window's 'Sale' part.
type Level = 'Item' | 'Category' | 'Agency';
interface DefQty { Item: boolean; Category: boolean; Agency: boolean; qty: string }
const DQ_ROW = `xpath=(//div[contains(@class,'row')][.//*[normalize-space(text())='Default Qty']]//*[self::button[normalize-space()='Configure'] or self::a or self::i or self::button][1])[1]`;
/** the Sale tick box of `level` (the first one with that caption: the Sale column comes before Purchase) */
const dqTick = (level: Level) => `xpath=((//ngb-modal-window)[last()]//*[normalize-space(text())="${level}"]/ancestor-or-self::*[.//input[@type="checkbox"]][1]//input[@type="checkbox"])[1]`;
const DQ_BOX = `xpath=((//ngb-modal-window)[last()]//*[normalize-space(text())="Default Qty"]/following::input[not(@type="checkbox")][1])[1]`;

async function openDefQty(app: App): Promise<void> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'Default Qty').catch((e) => app.note(`Control Room search box: ${String(e).slice(0, 120)}`));
  await app.click(DQ_ROW, { note: "Open the settings popup of 'Default Qty'" });
  await app.sleep(2);
  await app.assertVisible(dqTick('Item'), { note: 'Default Qty popup: Item / Category / Agency tick boxes' });
}

async function readDefQty(app: App): Promise<DefQty> {
  const ticked = async (l: Level) => (app.failed ? false : app.page.locator(dqTick(l)).isChecked({ timeout: 5000 }).catch(() => false));
  return {
    Item: await ticked('Item'), Category: await ticked('Category'), Agency: await ticked('Agency'),
    qty: app.failed ? '' : (await app.page.locator(DQ_BOX).inputValue({ timeout: 5000 }).catch(() => '')).trim(),
  };
}

/** Sets the popup to `change` (the rest stays), Save, leaves the Control Room without saving anything else.
 *  Returns what it was. */
async function defQty(app: App, change: Partial<DefQty>): Promise<DefQty> {
  await openDefQty(app);
  const was = await readDefQty(app);
  const want: DefQty = { ...was, ...change };
  await app.note(`Default Qty popup before the test: ${JSON.stringify(was)}`);
  for (const l of ['Item', 'Category', 'Agency'] as Level[]) {
    if ((await app.page.locator(dqTick(l)).isChecked({ timeout: 5000 }).catch(() => !want[l])) !== want[l]) {
      await app.click(dqTick(l), { insideModal: true, note: `${l} (sale): ${want[l] ? 'tick' : 'untick'}` });
      await app.sleep(0.5);
    }
  }
  await app.press('Control+a', { target: DQ_BOX });
  await app.fill(DQ_BOX, want.qty, { note: `Default Qty = ${want.qty}` });
  const now = await readDefQty(app);
  if (!app.failed) {
    expect(now, 'Default Qty popup shows what was set').toEqual(want);
  }
  await app.click(`${LAST}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Save (Default Qty popup)' });
  await app.sleep(2);
  await app.click(crUi.OK_BTN, { optional: true, insideModal: true, note: 'OK, if asked' });
  await app.press('Escape', { optional: true, note: 'Close the window / the Control Room' });
  await app.sleep(1.5);
  await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Control Room: Don't Save (nothing else changed)" });
  await app.sleep(1.5);
  await os.home(app);
  return was;
}

// ------------------------------------------------------------------ Category and Agency masters with a default sale qty
// backend/knowledge/inventory.yaml: Category /mstr/category (txtCategoryName, txtDefaultSaleQuantity, F2 / F10);
// Company (Agency) /agency-master/action/create (txtCName, 'More Option').
// TODO live: the agency's default sale qty box (assumed under 'More Option', same control name as Category's).
async function createCategory(app: App, name: string, saleQty: number): Promise<void> {
  await os.home(app);
  await app.goto('/mstr/category');
  await app.sleep(3);
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(2);
  await app.fill('#txtCategoryName', name, { note: `Category Name ${name}` });
  await app.press('Control+a', { target: '#txtDefaultSaleQuantity' });
  await app.fill('#txtDefaultSaleQuantity', saleQty, { note: `Default Sale Qty. ${saleQty}` });
  await app.press('F10', { note: 'Save (F10)' });
  await app.waitText('Successfully');
  await app.sleep(2);
  await os.home(app);
}

async function createAgency(app: App, name: string, saleQty: number): Promise<void> {
  await os.home(app);
  await app.goto('/agency-master/action/create');
  await app.waitText('Create Company');
  await app.sleep(2);
  await app.fill('#txtCName', name, { note: `Company name ${name}` });
  const qtyBox = 'xpath=(//input[@id="txtDefaultSaleQuantity" or @formcontrolname="DefaultSaleQuantity"])[1]';
  if (!app.failed && !(await app.page.locator(qtyBox).isVisible().catch(() => false))) {
    await app.click('#drpMoreOption', { note: 'More Option (shows the default quantities)' });
    await app.sleep(1.5);
  }
  await app.press('Control+a', { target: qtyBox });
  await app.fill(qtyBox, saleQty, { note: `Default Sale Qty ${saleQty}` });
  await app.press('F10', { note: 'Save (F10)' });
  await app.waitText('Successfully');
  await app.sleep(2);
  await os.home(app);
}

test('Weighing barcode with separator but nothing after it falls back to default quantity',
  { tag: ['@TC_GRBI_110', '@p2', '@sales', '@weighing'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_110', createsData: true });
  const item = os.freshName('QA_Item_GRBI_110');
  const bc = freshBarcode('6', 6);
  const scanned = `${bc}@`;
  let cfgWas: Partial<Record<CfgKey, string>> = {};
  let qtyWas = '';
  let popupWas: DefQty | null = null;
  try {
    await test.step('Preconditions: company, Weighing Scale Required = Yes with Separator @, Default Qty = 1, Item / Category / Agency (sale) unticked, item with the barcode', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Barcode Required = Master wise', { note: 'the sale bill shows a Barcode column' });
      await app.setSetting('Weighing Scale Required = Yes');
      cfgWas = await weighingConfig(app, { separator: '@' });
      qtyWas = await posDefaultQty(app, 1);
      popupWas = await defQty(app, { Item: false, Category: false, Agency: false });
      await createItem(app, { name: item, barcode: bc, decimal: 'Yes', rate: 40 });
    });

    await test.step('1. Open Sale > Bill and click Create (new sale bill)', async () => {
      await newBill(app);   // Create = Alt+N
    });

    await test.step('2. In Party select Cash (or any debtor) and press Enter until the cursor is in the item / barcode cell', async () => {
      // the bill opens on Cash Account (newBill picks it when the bill asks for a party)
      await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { optional: true, note: 'Party Cash Account' });
    });

    await test.step(`3. Scan or type 000001@ (barcode + separator, nothing after it) and press Enter (here ${scanned})`, async () => {
      await scan(app, 0, scanned);
    });

    await test.step('4. Look at the Qty cell of the new row', async () => {
      if (app.failed) return;
      await app.screenshot('TC_GRBI_110');
      expect(await windows(app), 'No barcode error / alert').not.toMatch(/Not Available|barcode/i);
      expect(await products(app), 'Item with barcode 000001 is added as a new row').toBe(1);
      expect(await cell(app, 0, 'itemLinkID'), 'the new row is the scanned item').toContain(item);
      const qtyText = await cell(app, 0, 'quantity');
      expect(qtyText, 'Qty is not blank').not.toBe('');
      expect(os.num(qtyText), 'Qty = 1 (Control Room Default Qty), not 0').toBe(1);
    });

    await test.step('5. Press Esc and discard the bill (do not save)', async () => {
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (popupWas) await defQty(app, popupWas);
      if (qtyWas !== '' && os.num(qtyWas) !== 1) await posDefaultQty(app, os.num(qtyWas));
      await putBackWeighing(app, cfgWas);
    });
  }
});
