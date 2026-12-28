// TC_MCAU_044: Item with Auto numbering: serials are generated from the structure   (P2)
// Source: reviewer sheet D:\Merged_Test_Cases.xlsx (S.No 42, Priyanka). Remark: "When user select 'Auto' in group while
// creating item then need to create structure as well". careportal:307993 ('Auto' generates device serial numbers
// according to the structure); shared-child-components.md section 3 (duplicate check skipped when
// SerialNumberStructureLinkid != 0).
// Rewritten 25-Dec-2026 for app 4.3.617.b: the Serial No. Wise group form no longer has Manual / Auto Numbering, Pattern
// Start From or the structure (only an 'Is Sequential' box). As the reviewer says, Numbering, Start Auto No. and the
// structure are set on the ITEM: Create Item > Groups = a Serial No Wise group > Numbering Auto (#txtauto) > 'Start Auto
// No.' (#txtautoNumbering, the sheet's Pattern Start From 1) > Structure Name 'Configure' (#txtConfig) opens 'Serial Wise
// Structure' (Structure Name #structureName, row 1 Year width 2, the fixed AutoNum part with its width box #width,
// F10 Save) - seen live 25-Dec-2026 (probe): a Purchase of Qty 3 then filled 26000000001 / 26000000002 / 26000000003 by
// itself and the reopened bill showed the same three.
// Test data the script makes itself: the Serial No Wise group QA_AutoSerial (for the sheet's 'AutoSerial'; created once
// when missing by lib serialSteps.ensureGroup, kept), a NEW item QA_AutoPhone_044_<time> (for 'Auto Serial Phone') with
// a NEW structure S044_<5 digits> (the item form's structure box keeps 10 characters) of Year (2) + Auto_Num (9);
// supplier QA_Supplier_Reg is created when missing. The purchase bill and the item are deleted at the end (a structure
// has no delete screen; it stays, unused).
// Settings: Parameters wise Inventory = Yes is only READ (never changed).
// Data notes: company QA Mobile Trade (the sheet's repeat in QA Computer Hardware is the same script with COMPANY changed).
// QUESTION: the 2-digit year of the example (26...) is taken as the calendar year of today (the financial year 2026-27
// gives the same 26 now).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as ss from '../../lib/serialSteps';

const COMPANY = 'QA Mobile Trade';
const GROUP = 'QA_AutoSerial';
const SUPPLIER = 'QA_Supplier_Reg';
const SAVED = /(saved|updated)\s*success|success(fully)?\s*(saved|updated)/i;
const STRUCT = 'xpath=(//ngb-modal-window[contains(.,"Serial Wise Structure")])[last()]';
const SERIAL_HEAD = /SERIAL/i;

/** Wait until `ok()` is true (every 250 ms, at most `ms`). */
async function until(app: App, ok: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (app.failed) return false;
    if (await ok()) return true;
    await app.page.waitForTimeout(250);
  }
  return ok();
}

/** Text of the open windows ('' when none). */
async function windows(app: App): Promise<string> {
  return (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ');
}

/** Toasts seen since `watch` was armed plus the text of the open windows: what the app said. */
async function said(app: App, watch: () => Promise<string>): Promise<string> {
  return `${await watch()} | ${await windows(app)}`.replace(/\s+/g, ' ').trim();
}

/** Item List (Alt+I) -> Create (F2): the 'Create Item' window. */
async function createItemWindow(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: "'+' (Create Item)" });
  await app.waitText('Create Item');
  await app.sleep(3);
}

/** Create Item: Item Name, Unit PCS, the first HSN, a tax category, Company Others (live 25-Dec-2026: the Product box keeps
 *  the focus until it is filled; then Unit typed + Enter, HSN / Tax Category Space + Enter, Company via 'Select Agency'). */
async function itemBasics(app: App, name: string): Promise<void> {
  const box = app.page.locator('#txtItemCode');
  if (!app.failed && (await box.isVisible().catch(() => false)) && !(await box.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: `Item Code ${name.slice(0, 20)}` });
  }
  await app.fill('#txtProduct', name, { note: `Item Name ${name}` });
  await app.click('#unit', { note: 'Unit' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
}

/** Rows of the open 'Serial Wise Structure' grid (row order): Component (a select's chosen text) and Width. */
async function structRows(app: App): Promise<{ component: string; width: string }[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((x) => (x as HTMLElement).getClientRects().length
      && /Serial Wise Structure/.test((x as HTMLElement).innerText || '')).pop();
    if (!m) return [];
    const val = (c: Element | null): string => {
      if (!c) return '';
      const sel = c.querySelector('select') as HTMLSelectElement | null;
      if (sel) return (sel.selectedOptions[0]?.text || '').trim();
      const inp = c.querySelector('input') as HTMLInputElement | null;
      return (inp ? inp.value : (c as HTMLElement).innerText || '').trim();
    };
    const rows = new Map<number, { component: string; width: string }>();
    m.querySelectorAll('[role="row"][row-index]').forEach((r) => {
      const k = Number(r.getAttribute('row-index'));
      const was = rows.get(k) || { component: '', width: '' };
      rows.set(k, { component: was.component || val(r.querySelector('[col-id="component"]')), width: was.width || val(r.querySelector('[col-id="width"]')) });
    });
    return [...rows.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]).filter((r) => r.component || r.width);
  }).catch(() => []);
}

/** The 'Total Width' text of the structure popup. */
async function totalWidth(app: App): Promise<string> {
  return ((await app.page.locator(`${STRUCT}//label[contains(normalize-space(.),"Total Width")]`).first().innerText({ timeout: 3000 }).catch(() => '')) || '').trim();
}

/** Click Save (F10) on Create Item: 'Do you want to add item Opening...' is the saved sign; No. Returns what the app said. */
async function saveItem(app: App): Promise<string> {
  const watch = os.watchToasts(app);
  await app.press('F10', { note: 'Save (F10)' });
  await until(app, async () => /add item Opening/i.test(await windows(app)) || SAVED.test(await watch()), 15000);
  const out = await said(app, watch);
  await app.note(`the app said: ${out}`);
  await app.click('#btnNo', { optional: true, insideModal: true, ifText: 'add item Opening', note: 'No opening stock now' });
  await app.sleep(3);
  return out;
}

/** Clean-up: delete item `item` from the Item List (every step tolerant). */
async function dropItem(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."] >> visible=true', item, { optional: true, note: `Search ${item}` });
  await app.sleep(3);
  const row = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
  await app.click(row, { optional: true, note: `Row ${item}` });
  await app.click(`${row}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Delete' });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, delete' });
  await app.sleep(2);
  await os.home(app);
}

/** A short Invoice No. no other run uses (the box keeps 16 characters). */
const invNo = (prefix: string) => os.freshName(prefix).replace(/_/g, '').slice(0, 16);

/** col-id of the column whose heading matches `re` in the last open window ('' when none). */
async function colOf(app: App, re: RegExp): Promise<string> {
  if (app.failed) return '';
  return app.page.evaluate(([src, fl]) => {
    const r = new RegExp(src, fl);
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length);
    const m = ms[ms.length - 1];
    if (!m) return '';
    const h = ([...m.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[]).find((x) => r.test((x.innerText || '').replace(/\s+/g, ' ').trim()));
    return h ? h.getAttribute('col-id') || '' : '';
  }, [re.source, re.flags] as const).catch(() => '');
}

/** Distinct filled grid rows of the last open window (rows with a S.No.). */
async function windowRows(app: App): Promise<number> {
  if (app.failed) return 0;
  return app.page.evaluate(() => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length);
    const m = ms[ms.length - 1];
    if (!m) return 0;
    // every grid part (the S.No. column may sit in the pinned-left part), filled rows counted once by row-index
    return new Set([...m.querySelectorAll('[role="row"][row-index]')]
      .filter((r) => ((r.querySelector('[col-id="rowno"]') as HTMLElement | null)?.innerText || '').trim())
      .map((r) => r.getAttribute('row-index'))).size;
  }).catch(() => 0);
}

/** Text of cell `col` of row `row` in the last open window. */
async function cellText(app: App, row: number, col: string): Promise<string> {
  if (app.failed || !col) return '';
  return (await app.page.locator(`xpath=((//ngb-modal-window)[last()]//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`)
    .innerText({ timeout: 5000 }).catch(() => '')).replace(/\s+/g, ' ').trim();
}

/** The serials of the open purchase serial window (the SERIAL NUMBER column). */
async function serials(app: App, n: number): Promise<string[]> {
  const col = await colOf(app, SERIAL_HEAD);
  if (!app.failed) expect(col, 'the serial window has a SERIAL NUMBER column').toMatch(/\S/);
  const out: string[] = [];
  for (let r = 0; r < n; r++) out.push(await cellText(app, r, col));
  await app.note(`serials in the window (column ${col}): ${JSON.stringify(out)}`);
  return out;
}

/** MRP, P.Rate and Sale Rate of row 1 of the open serial window: the focus is in MRP; each value typed + Enter moves on. */
async function fillRates(app: App, r = { mrp: 15999, prate: 12000, sale: 14999 }): Promise<void> {
  if (!app.failed && !(await app.page.locator('#txt-mrp-0:focus').count())) {
    await app.click('xpath=((//ngb-modal-window)[last()]//div[@row-index="0"]//div[@col-id="mrp"])[1]', { insideModal: true, note: 'Row 1 MRP' });
    await app.sleep(0.8);
  }
  for (const [box, v, what] of [['#txt-mrp-0', r.mrp, 'MRP'], ['#txt-purchaseRate-0', r.prate, 'P.Rate'], ['#txt-saleRate-0', r.sale, 'Sale Rate']] as const) {
    await app.press('Control+a', { target: box });
    for (const ch of String(v)) await app.press(ch, { target: box, note: `Row 1 ${what} ${v}` });
    await app.press('Enter', { target: box });
    await app.sleep(0.8);
  }
}

/** After the serial window: Disc Enter, then F10 / End Save (lib savePurchaseBill). */
async function saveBill(app: App, row = 0): Promise<string> {
  const watch = os.watchToasts(app);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: `#txt-discount1-${row}`, optional: true, note: 'Disc: Enter' });
  await app.sleep(1.5);
  await pur.savePurchaseBill(app);
  const out = await watch();
  await app.note(`the app said: ${out}`);
  await pur.leaveBill(app);
  return out;
}

test('Item With Auto Numbering Gets Serials From Its Structure → QA Mobile Trade → Create Item In Serial No Wise Group QA_AutoSerial → Numbering Auto, Start Auto No. 1 → Configure Structure Year (2) + AutoNum (9) → Save → Purchase Qty 3 → 3 Serials YY000000001.. Filled Without Typing, Consecutive, No Duplicate Alert → Save → Reopen Same 3',
  { tag: ['@TC_MCAU_044', '@p2', '@masters', '@multigroup'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_044', createsData: true });
  const item = os.freshName('QA_AutoPhone_044');
  const structure = `S044_${String(Date.now()).slice(-5)}`;
  const inv = invNo('M044');
  const yy = String(new Date().getFullYear()).slice(2);
  let first: string[] = [];
  let itemSaved = false;
  let billSaved = false;
  try {
    await test.step(`Preconditions: Parameters wise Inventory = Yes; a Serial No Wise group for 'AutoSerial' (here ${GROUP}); supplier ${SUPPLIER}`, async () => {
      await app.useCompany(COMPANY);
      await app.assertSetting('Parameters wise Inventory = Yes');
      await ss.ensureGroup(app, GROUP, [], 12);
    });

    await test.step(`1. Open Master > Inventory Master > Item, press +, Item Name 'Auto Serial Phone' (here ${item}); fill Unit / HSN / Company`, async () => {
      await createItemWindow(app);
      await itemBasics(app, item);
    });

    await test.step(`2. In Groups press Spacebar, select 'AutoSerial' (here ${GROUP}), Enter`, async () => {
      await ss.pickItemGroup(app, GROUP);
      await app.assertValue('#Groupname', GROUP);
    });

    await test.step('3. Set Numbering = Auto (the structure is made here: Start Auto No. 1, structure Year (2) + Auto_Num (9)) and click Save (F10)', async () => {
      await app.assertVisible('#txtauto', { note: "the item form shows Numbering 'Manual' / 'Auto' for the Serial No Wise group" });
      await app.click('#txtauto', { note: 'Numbering: Auto' });
      await app.sleep(1.5);
      if (!app.failed) expect(await app.page.locator('#txtauto').isChecked(), 'Numbering Auto is chosen').toBe(true);
      // Pattern Start From 1 = the item's 'Start Auto No.'
      await app.assertVisible('#txtautoNumbering', { note: "Auto shows 'Start Auto No.'" });
      await app.click('#txtautoNumbering');
      await app.press('Control+a', { target: '#txtautoNumbering' });
      await app.press('1', { target: '#txtautoNumbering', note: 'Start Auto No. 1' });
      await app.assertValue('#txtautoNumbering', '1');
      // Structure: Configure -> 'Serial Wise Structure'
      await app.click('#txtConfig', { note: "Structure Name: 'Configure'" });
      await app.waitText('Serial Wise Structure');
      await app.sleep(1.5);
      await app.fill('#structureName', structure, { insideModal: true, note: `Structure Name ${structure}` });
      const rows = await structRows(app);
      await app.note(`structure rows: ${JSON.stringify(rows)}`);
      if (!app.failed) expect(rows[0], 'structure row 1: Year, width 2').toEqual({ component: 'Year', width: '2' });
      await app.press('Control+a', { target: `${STRUCT}//input[@id="width"]` });
      await app.press('9', { target: `${STRUCT}//input[@id="width"]`, note: 'AutoNum width 9' });
      await app.press('Tab', { target: `${STRUCT}//input[@id="width"]` });
      await app.sleep(1);
      await app.assertValue(`${STRUCT}//input[@id="width"]`, '9', { note: 'AutoNum width 9' });
      await app.note(`structure popup: ${await totalWidth(app)}`);
      await app.screenshot('TC_MCAU_044_structure');
      await app.click(`${STRUCT}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'F10 Save the structure' });
      await until(app, async () => !/Serial Wise Structure/.test(await windows(app)), 8000);
      await app.sleep(1);
      if (!app.failed) expect(await windows(app), 'the structure popup closed (saved)').not.toMatch(/Serial Wise Structure/);
      await app.assertValue('#sname', structure, { note: `Structure Name ${structure} on the item` });
      const out = await saveItem(app);
      if (!app.failed) expect(/add item Opening/i.test(out) || SAVED.test(out), 'item is saved').toBe(true);
      itemSaved = !app.failed;
    });

    await test.step(`4-5. Open Purchase > Bill and press + (Create) to start a new purchase bill; In Party select ${SUPPLIER}; keep today's Date; type a new Invoice No (here ${inv})`, async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party is ${SUPPLIER}` });
      await pur.billHeader(app, inv);
    });

    await test.step(`6-7. Go to the Product column and press Enter; in the 'Select Item' window pick 'Auto Serial Phone' (here ${item}) and press Enter; Type Qty 3 and press Enter: the serial (parameter) window opens`, async () => {
      const watch = os.watchToasts(app);
      await pur.pickItemAt(app, 0, item);
      await pur.cellAt(app, 0, 'quantity', 3);
      await until(app, async () => SERIAL_HEAD.test(await windows(app)), 10000);
      // the heading is 'Item Serial Number' for a group without IMEI fields (run 1, fail_step_153), 'SERIAL NUMBER' in Mobile Setup
      await app.assertVisible(`xpath=(//ngb-modal-window)[last()][contains(.,"${item}")]//div[contains(@class,"ag-header-cell")][contains(translate(normalize-space(.),"serial","SERIAL"),"SERIAL")]`, { note: 'the serial window of the item opened after Qty' });
      await app.sleep(1.5);
      if (!app.failed) {
        expect(await windowRows(app), '3 serial rows').toBe(3);
        expect(await said(app, watch), "no 'Duplicate Serial' alert").not.toMatch(/Duplicate Serial/i);
      }
    });

    await test.step('8. Read the Serial Number cells of the 3 rows (do not type in them)', async () => {
      first = await serials(app, 3);
      await app.screenshot('TC_MCAU_044_serials');
      if (app.failed) return;
      // 3 serial numbers filled without typing: 2-digit year + 9-digit running number from Start Auto No. 1
      for (const s of first) expect(s, `serial ${s}: 2-digit year ${yy} + 9-digit running number`).toMatch(new RegExp(`^${yy}\\d{9}$`));
      expect(first[0], `the first serial starts the running number at 1 (${yy}000000001)`).toBe(`${yy}000000001`);
      const nums = first.map((s) => Number(s.slice(2)));
      // consecutive and unique
      expect(new Set(first).size, 'serials are unique').toBe(3);
      expect([nums[1] - nums[0], nums[2] - nums[1]], 'serials are consecutive').toEqual([1, 1]);
    });

    await test.step('9. Fill P.Rate / Sale Rate, click Save in the window, then Save the bill (F10)', async () => {
      const watch = os.watchToasts(app);
      await fillRates(app);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnSave"]', { insideModal: true, note: 'F10 Save in the window' });
      await until(app, async () => !SERIAL_HEAD.test(await windows(app)), 8000);
      await app.sleep(1);
      // no 'Duplicate Serial' alert (the duplicate check is skipped for structure-linked items)
      if (!app.failed) expect(await said(app, watch), "no 'Duplicate Serial' alert").not.toMatch(/Duplicate Serial/i);
      const out = await saveBill(app);
      if (!app.failed) expect(out, 'the purchase bill is saved').toMatch(/Purchase Bill Saved Successfully/i);
      await pur.findBill(app, inv);
      billSaved = !app.failed;
    });

    await test.step("10. Reopen the bill (Edit) and open the item's serial window again", async () => {
      await pur.openBill(app, inv);
      await app.dblclick('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Line 1 Qty' });
      await app.sleep(1);
      await app.press('Enter', { note: 'Enter: the serial window opens again' });
      await until(app, async () => SERIAL_HEAD.test(await windows(app)), 10000);
      await app.sleep(1.5);
      const again = await serials(app, 3);
      await app.screenshot('TC_MCAU_044_reopened');
      // after save the same 3 serials are shown
      if (!app.failed) expect(again, 'after save the same 3 serials are shown').toEqual(first);
      await app.press('Escape', { note: 'Close the serial window' });
      await app.sleep(1.5);
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (billSaved) await pur.deleteBill(app, inv);
      if (itemSaved) await dropItem(app, item);
    });
  }
});
