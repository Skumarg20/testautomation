// TC_MCAU_044: Item with Auto numbering: serials are generated from the group structure   (P2)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft, no robot steps) + backend/config/case_details.json
// (the sheet steps below, word for word). careportal:307993 ('Auto' generates device serial numbers according to the
// structure); shared-child-components.md section 3 (duplicate check skipped when SerialNumberStructureLinkid != 0).
// Test data the script makes itself: a NEW Serial No Wise group per run (QA_AutoSerial_044_<time>, for 'AutoSerial')
// with Auto Numbering, Pattern Start From 1 and a structure QA_S044_<time> of Year (2) + Auto_Num (9); a NEW item
// (QA_AutoPhone_044_<time>, for 'Auto Serial Phone'); supplier QA_Supplier_Reg is created when missing. The purchase
// bill, the item and the group are deleted at the end.
// Settings: Parameters wise Inventory = Yes is only READ (never changed).
// Data notes: company QA Mobile Trade (the sheet's repeat in QA Computer Hardware is the same script with COMPANY
// changed). Structure popup selectors: see the TODO above openStructure; the item's Numbering Auto as in the select
// after the 'Numbering' label.
// QUESTION: the 2-digit year of the example (26...) is taken as the calendar year of today; it may be the financial
// year. The 9-digit running number is asserted consecutive, not its start (the KB has no generated example).
// Destructive: creates a group, an item and a purchase bill (all deleted in the clean-up), only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

// ------------------------------------------------------------------ local steps of this spec (no lib file is changed)
// Proven code used: os.home / freshName / watchToasts / newSaleBill / pickParty / createParty (FE_OS_*), purchaseSteps
// newPurchaseBill / billHeader / pickItemAt / cellAt / savePurchaseBill / leaveBill / findBill / openBill / deleteBill,
// testData.pickOrCreateSupplier; the opening-stock serial window (#qty, #startAutoNo, #save, col paramPredefineConfig1)
// and the purchase serial window ('Generate Auto Item(s) Serial Numbers', #paramPredefineConfigLinkid1text-<row>, its
// last Save) as verified live 19/20-Nov-2026 (sales/TC_MCAU_047, TC_MCAU_070, TC_MCAU_077).
// TODO live (never run): the Multi Group screen. Its ids come from the app source (backend/locators/metadata.json,
// parameterinventoryconfig.html): #txtGroupname, #txtisParameter (Parameter Wise), #txtserialwise (Serial No Wise),
// #txtparamname, select[formcontrolname=parammethod] (Manual / Predefine / Unique value), #txtParamValue (Predefined
// Value), input[formcontrolname=BarcodeLinked], #txtManual / #txtauto (Manual / Auto Numbering), #txtPatterenStartFrom
// (Pattern Start From), #txtDefaultPatteren (structure), warranty boxes IsSalewarRequired / Warranty,
// IsPurchasewarRequired / PurWarranty, IsInstallwarRequired / InstWarranty, IsAmcwarRequired / Amc; the value popup
// (createparameter.html #inpparametername, F10 Save) and the 'Serial Wise Structure' popup (SerialwiseConfig: input
// #structureName, input#width). The 'Save Parameter' button text and the list's Grideditbtn / Griddeletetbtn as in the
// other Multi Group specs (TC_MCAU_016 / TC_GARM_016, not run either).
const PARAM_NAME = '#txtparamname';
const METHOD = 'select[formcontrolname="parammethod"] >> visible=true';
const PARAM_VALUE = '#txtParamValue';
const LIST_SEARCH = 'input[placeholder="Search here.."] >> visible=true';
const SERIAL = 'paramPredefineConfigLinkid1text';
const GENERATE = /Generate Auto Items? Serial Numbers/i;
const SUPPLIER = 'QA_Supplier_Reg';
const PARTY = 'QA_Party_Debtor';
const SAVED = /(saved|updated)\s*success|success(fully)?\s*(saved|updated)/i;
const grp = (name: string) => `//div[@role="row"][.//div[normalize-space()="${name}"]]`;
const ctl = (name: string) => `input[formcontrolname="${name}"] >> visible=true`;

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

/** Side-menu search (TC_MCAU_016 / TC_MCAU_048): hover the menu, type, click the full menu path. */
async function menu(app: App, search: string, path: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(1.5);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true, note: path });
  await app.sleep(3);
}

/** Master > Inventory Master > Multi Group (list). */
async function multiGroupList(app: App): Promise<void> {
  await menu(app, 'Multi Group', 'Master / Inventory Master / Multi Group');
  await app.waitText('Group Master', { note: "Multi Group list (screen 'Group Master', live 23-Dec-2026)" });
  await app.sleep(1.5);
}

/** In the Multi Group list: '+' (Create, F2); the 'Multi Group' (Group Master) window opens. */
async function createGroupWindow(app: App): Promise<void> {
  await app.press('F2', { note: "'+' (Create)" });
  await app.sleep(2);
  await app.assertVisible('#txtGroupname', { note: 'The Multi Group (Group Master) window is open: Group Name box' });
}

/** Search `name` in the Multi Group list. */
async function searchGroup(app: App, name: string): Promise<void> {
  await app.fill(LIST_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
}

/** Is group `name` a row of the Multi Group list (after searching it)? */
async function groupListed(app: App, name: string): Promise<boolean> {
  if (app.failed) return false;
  await searchGroup(app, name);
  return (await app.page.locator(`xpath=${grp(name)}`).count()) > 0;
}

/** Multi Group list -> Edit (pencil) of group `name`: its form opens with the saved values. */
async function editGroup(app: App, name: string): Promise<void> {
  await multiGroupList(app);
  await searchGroup(app, name);
  await app.click(`xpath=${grp(name)}`, { note: `Row ${name}` });
  await app.click(`xpath=${grp(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.sleep(3);
  await app.assertValue('#txtGroupname', name, { note: `Group ${name} is open` });
}

/** One parameter row: name, Input Method, optional predefined values / barcode link, then 'Save Parameter'. */
async function addParam(app: App, name: string, method: 'Manual' | 'Predefine' | 'Unique value',
  opts: { values?: string[]; barcode?: 'Yes' | 'No' } = {}): Promise<void> {
  await app.fill(PARAM_NAME, name, { note: `Parameter Name ${name}` });
  await app.select(METHOD, method, { note: `Input Method ${method}` });
  await app.sleep(0.8);
  if (opts.values) await predefinedValues(app, opts.values);
  if (opts.barcode) await linkBarcode(app, opts.barcode);
  await app.clickText('Save Parameter');
  await app.click('#btnOk', { optional: true, insideModal: true, note: 'OK (when a message is shown)' });
  await app.sleep(1.5);
}

/** 'Link barcode with this Parameter' = Yes / No (radio BarcodeLinked). TODO live: the radio's value attribute. */
async function linkBarcode(app: App, yes: 'Yes' | 'No'): Promise<void> {
  await app.click(`xpath=(//input[@formcontrolname="BarcodeLinked"][@value="${yes}"] | //input[@formcontrolname="BarcodeLinked"]/following-sibling::label[normalize-space()="${yes}"] | //label[normalize-space()="${yes}"][preceding-sibling::input[@formcontrolname="BarcodeLinked"] or following-sibling::input[@formcontrolname="BarcodeLinked"]])[1]`,
    { note: `Link barcode with this Parameter = ${yes}` });
  await app.sleep(0.8);
}

/** Predefined Value: Spacebar opens 'Select Predefined Value'; each value is created there (F2, name, F10) when it is not
 *  listed, then ticked; Enter takes the ticked values. TODO live: tick / take keys of that window. */
async function predefinedValues(app: App, values: string[]): Promise<void> {
  await app.click(PARAM_VALUE, { note: 'Predefined Value' });
  await app.press('Space', { note: 'Spacebar opens the value window' });
  await app.waitText('Select Predefined Value');
  await app.sleep(1.5);
  for (const v of values) {
    const row = `xpath=(//ngb-modal-window//div[@role="row"][.//div[normalize-space()="${v}"]])[1]`;
    if (!app.failed && !(await app.page.locator(row).count())) {
      await addValue(app, v);
    }
    const box = `${row}//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))]`;
    const hasBox = !app.failed && (await app.page.locator(box).count()) > 0;
    await app.click(hasBox ? box : row, { insideModal: true, note: `Tick ${v}` });
    await app.sleep(0.5);
  }
  await app.press('Enter', { note: 'Take the ticked values' });
  await app.sleep(1.5);
  for (const v of values) {
    if (app.failed) break;
    expect(await app.page.locator(PARAM_VALUE).inputValue(), `Predefined Value holds ${v}`).toContain(v);
  }
}

/** In the open value window: Create (F2), value name `v`, F10 Save (createparameter.html AddParameter). */
async function addValue(app: App, v: string): Promise<void> {
  await app.press('F2', { note: 'Create (+) a value' });
  await app.sleep(1.5);
  await app.fill('#inpparametername', v, { insideModal: true, note: `Value ${v}` });
  await app.press('F10', { target: '#inpparametername', note: 'Save the value' });
  await app.sleep(2);
}

/** Rows (texts) of the grid that shows `anchor` (the parameter grid of the group form): [] when no grid shows it. */
async function gridRows(app: App, anchor: string): Promise<string[]> {
  if (app.failed) return [];
  return app.page.evaluate((a) => {
    const roots = ([...document.querySelectorAll('.ag-root')] as HTMLElement[]).filter((r) => r.getClientRects().length);
    for (const root of roots) {
      const rows = new Map<string, string>();
      root.querySelectorAll('[role="row"][row-index]').forEach((r) => {
        const k = r.getAttribute('row-index') || '';
        rows.set(k, `${rows.get(k) || ''} ${(r as HTMLElement).innerText || ''}`.replace(/\s+/g, ' ').trim());
      });
      const list = [...rows.values()].filter((t) => t);
      if (list.some((t) => t.split(' ').includes(a) || t.includes(a))) return list;
    }
    return [];
  }, anchor).catch(() => []);
}

/** Text of the cell under heading `head` in the row of `rowText`, in the grid that shows `rowText`. */
async function cellUnder(app: App, rowText: string, head: RegExp): Promise<string> {
  if (app.failed) return '';
  return app.page.evaluate(([t, src, fl]) => {
    const re = new RegExp(src, fl);
    const roots = ([...document.querySelectorAll('.ag-root')] as HTMLElement[]).filter((r) => r.getClientRects().length);
    for (const root of roots) {
      const h = ([...root.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[]).find((x) => re.test((x.innerText || '').trim()));
      if (!h) continue;
      const col = h.getAttribute('col-id');
      const row = ([...root.querySelectorAll('[role="row"][row-index]')] as HTMLElement[])
        .find((r) => [...r.querySelectorAll('[col-id]')].some((c) => ((c as HTMLElement).innerText || '').trim() === t));
      if (!row) continue;
      const idx = row.getAttribute('row-index');
      const cell = root.querySelector(`[role="row"][row-index="${idx}"] [col-id="${col}"]`) as HTMLElement | null;
      return cell ? (cell.innerText || '').trim() : '';
    }
    return '';
  }, [rowText, head.source, head.flags] as const).catch(() => '');
}

/** Headings of the grid that shows `anchor` (or of the page's first visible grid when anchor is ''). */
async function gridHeads(app: App, inModal = false): Promise<string[]> {
  if (app.failed) return [];
  return app.page.evaluate((m) => {
    let scope: ParentNode = document;
    if (m) {
      const ms = [...document.querySelectorAll('ngb-modal-window')].filter((x) => (x as HTMLElement).getClientRects().length);
      if (!ms.length) return [];
      scope = ms[ms.length - 1];
    }
    return ([...scope.querySelectorAll('.ag-header-cell')] as HTMLElement[]).filter((h) => h.getClientRects().length)
      .map((h) => (h.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  }, inModal).catch(() => []);
}

/** Is element `sel` disabled (disabled / readonly attribute or a disabled fieldset)? */
async function isDisabled(app: App, sel: string): Promise<boolean> {
  if (app.failed) return false;
  const loc = app.page.locator(sel).first();
  await loc.waitFor({ state: 'attached', timeout: 10000 });
  return loc.evaluate((e) => {
    const x = e as HTMLInputElement;
    return x.disabled || x.readOnly || !!e.closest('fieldset[disabled]') || x.getAttribute('aria-disabled') === 'true';
  });
}

/** Is element `sel` the focused element? */
async function focused(app: App, sel: string): Promise<boolean> {
  if (app.failed) return false;
  return app.page.locator(sel).first().evaluate((e) => e === document.activeElement).catch(() => false);
}

/** Type `text` key by key into `sel` (keyup handlers run, as when a user types). */
async function typeKeys(app: App, sel: string, text: string): Promise<void> {
  await app.click(sel);
  await app.press('Control+a', { target: sel });
  await app.press('Backspace', { target: sel });
  for (const ch of text) await app.press(ch === ' ' ? 'Space' : ch, { target: sel, note: `type ${text}` });
  await app.sleep(1);
}

/** Close the open form without saving: Esc, answer Yes to 'close?' (Esc Close button as the fallback). */
async function closeNoSave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc: close without saving' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, close without saving (when asked)' });
  await app.sleep(1.5);
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, note: 'Esc Close (when still open)' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
}

/** F10 Save / Update of the open group form; returns what the app said. */
async function saveGroup(app: App): Promise<string> {
  const watch = os.watchToasts(app);
  await app.press('F10', { note: "'Save' / 'Update' (F10)" });
  const shown = async () => ((await os.seen(app, 'Record Saved Successfully')) ? 'Record Saved Successfully' : '')
    || ((await os.seen(app, 'Updated Successfully')) ? 'Updated Successfully' : '');
  let seenText = '';
  await until(app, async () => SAVED.test(await watch()) || !!(seenText = await shown()) || !!(await windows(app)), 8000);
  await app.sleep(1.5);
  const out = `${await said(app, watch)} | ${seenText || (await shown())}`;
  await app.note(`the app said: ${out}`);
  return out;
}

/** A Serial No Wise group `name` (extra titles, optional Sale Warranty Period), saved; returns what the app said. */
async function makeSerialGroup(app: App, name: string, titles: string[] = [], warranty?: number): Promise<string> {
  await multiGroupList(app);
  await createGroupWindow(app);
  await app.fill('#txtGroupname', name, { note: `Group Name ${name}` });
  await app.click('#txtserialwise', { note: 'Serial No Wise' });
  await app.sleep(1.5);
  for (const t of titles) await addParam(app, t, 'Manual');
  if (warranty !== undefined) await saleWarranty(app, warranty);
  return saveGroup(app);
}

/** A Parameter Wise group `name` with `params` [name, method, values?], saved; returns what the app said. */
async function makeParamGroup(app: App, name: string, params: [string, 'Manual' | 'Predefine' | 'Unique value', string[]?][]): Promise<string> {
  await multiGroupList(app);
  await createGroupWindow(app);
  await app.fill('#txtGroupname', name, { note: `Group Name ${name}` });
  await app.click('#txtisParameter', { note: 'Parameter Wise' });
  await app.sleep(1.5);
  for (const [p, m, v] of params) await addParam(app, p, m, v ? { values: v } : {});
  return saveGroup(app);
}

/** Group `name` is in this company (Serial No Wise with `titles`, or Parameter Wise with `params`): created when missing. */
async function ensureGroup(app: App, name: string, kind: { titles?: string[]; warranty?: number; params?: [string, 'Manual' | 'Predefine' | 'Unique value', string[]?][] }): Promise<void> {
  await multiGroupList(app);
  if (await groupListed(app, name)) {
    await app.note(`TEST DATA: group ${name} is there`);
    await os.home(app);
    return;
  }
  await app.note(`TEST DATA: group ${name} is missing in this company: creating it`);
  const out = kind.params ? await makeParamGroup(app, name, kind.params) : await makeSerialGroup(app, name, kind.titles ?? [], kind.warranty);
  expect(out, `test data: group ${name} is saved`).toMatch(SAVED);
  await os.home(app);
}

/** Sale Warranty Period (Month): tick its box when it is not ticked (the value box is disabled until then), then type `months`. */
async function saleWarranty(app: App, months: number | string): Promise<void> {
  await tickBox(app, 'IsSalewarRequired', 'Sale Warranty Period (Month)');
  await app.press('Control+a', { target: ctl('Warranty') });
  await app.fill(ctl('Warranty'), String(months), { note: `Sale Warranty Period (Month) ${months}` });
  await app.sleep(0.5);
}

/** Tick checkbox `name` (formcontrolname) when it is not ticked. */
async function tickBox(app: App, name: string, label: string): Promise<void> {
  if (app.failed) return;
  const box = app.page.locator(`input[formcontrolname="${name}"]`).first();
  if (!(await box.isChecked().catch(() => false))) await app.click(`input[formcontrolname="${name}"]`, { note: `Tick ${label}` });
  await app.sleep(0.5);
}

/** Delete group `name` from the Multi Group list (clean-up: every step tolerant). */
async function dropGroup(app: App, name: string): Promise<void> {
  await os.home(app);
  await multiGroupList(app);
  await app.fill(LIST_SEARCH, name, { optional: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=${grp(name)}`, { optional: true });
  await app.click(`xpath=${grp(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Delete ${name}` });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, delete' });
  await app.sleep(2);
  await os.home(app);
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

/** Create Item: Item Code (when the box is shown; `code` or the name), Item Name, Unit PCS, the first HSN, a tax
 *  category, Company Others (the field order of testData.ensureItem, passed 15-Dec-2026). */
async function itemBasics(app: App, name: string, code?: string): Promise<void> {
  const box = app.page.locator('#txtItemCode');
  if (!app.failed && (code || ((await box.isVisible().catch(() => false)) && !(await box.inputValue().catch(() => ''))))) {
    await app.fill('#txtItemCode', code ?? name.slice(0, 20), { note: `Item Code ${code ?? name.slice(0, 20)}` });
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

/** Groups box: Spacebar opens the 'Groups' window; pick `group` (Enter). */
async function pickGroup(app: App, group: string): Promise<void> {
  await app.click('#Groupname', { note: "Cursor in 'Groups'" });
  await app.press('Space', { note: "Spacebar: the 'Groups' window opens" });
  await app.waitText('Groups');
  await app.sleep(1.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${group}"]`, { insideModal: true, note: `Select ${group}` });
  await app.press('Enter', { optional: true, note: 'Enter' });
  await app.sleep(1.5);
  await app.assertValue('#Groupname', group);
}

const NUMBERING = 'xpath=//label[contains(normalize-space(.),"Numbering")]/following::select[1]';

/** Click Save (F10 / End) on Create Item: 'Do you want to add item Opening...' is the saved sign; No. Returns what the app said. */
async function saveItem(app: App): Promise<string> {
  const watch = os.watchToasts(app);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save (F10 / End)' });
  await until(app, async () => /add item Opening/i.test(await windows(app)) || SAVED.test(await watch()), 15000);
  const out = await said(app, watch);
  await app.note(`the app said: ${out}`);
  await app.click('#btnNo', { optional: true, insideModal: true, ifText: 'add item Opening', note: 'No opening stock now' });
  await app.sleep(3);
  return out;
}

/** Item List: search `item`; true when its row is listed. */
async function itemListed(app: App, item: string): Promise<boolean> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."] >> visible=true', item, { note: `Search ${item}` });
  await app.sleep(3);
  if (app.failed) return false;
  return (await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`).count()) > 0;
}

/** Item List: search `item` and open it (F3): 'Modify Item'. */
async function openItem(app: App, item: string): Promise<void> {
  expect(await itemListed(app, item), `${item} is listed in Master > Inventory Master > Item`).toBe(true);
  await app.click(`xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`, { note: `Row ${item}` });
  await app.press('F3', { note: 'Open the item (F3)' });
  await app.waitText('Modify Item');
  await app.sleep(2);
}

/** Selected text of a <select>. */
async function selectedText(app: App, sel: string): Promise<string> {
  if (app.failed) return '';
  return app.page.locator(sel).first().evaluate((e) => {
    const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim();
  });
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

/** Purchase > Bill > Create, party `supplier` (created when missing), today's date, Invoice No. `inv`. */
async function openPurchase(app: App, inv: string, supplier = SUPPLIER): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await app.assertValue('[formcontrolname="ledgerName"]', supplier, { note: `Party is ${supplier}` });
  await pur.billHeader(app, inv);
}

/** Line `row`: Product = `item` (Enter), Qty `qty` + Enter: the item's serial / parameter window opens. */
async function itemWindow(app: App, row: number, item: string, qty: number): Promise<void> {
  await pur.pickItemAt(app, row, item);
  await pur.cellAt(app, row, 'quantity', qty);
  await until(app, async () => (await app.page.locator('ngb-modal-window:visible .ag-header-cell').count()) > 0, 10000);
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//div[contains(@class,"ag-header-cell")]', { note: 'A window with a grid opened after Qty' });
  await app.sleep(1.5);
}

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

/** Distinct grid rows of the last open window. */
async function windowRows(app: App): Promise<number> {
  if (app.failed) return 0;
  return app.page.evaluate(() => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length);
    const m = ms[ms.length - 1];
    if (!m) return 0;
    return new Set([...m.querySelectorAll('.ag-center-cols-container [role="row"][row-index]')].map((r) => r.getAttribute('row-index'))).size;
  }).catch(() => 0);
}

/** Text of cell `col` of row `row` in the last open window. */
async function cellText(app: App, row: number, col: string): Promise<string> {
  if (app.failed || !col) return '';
  return (await app.page.locator(`xpath=((//ngb-modal-window)[last()]//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`)
    .innerText({ timeout: 5000 }).catch(() => '')).replace(/\s+/g, ' ').trim();
}

/** Double-click cell `col` of row `row` in the open window, type `value`, Enter. */
async function setCell(app: App, row: number, col: string, value: string | number, what: string): Promise<void> {
  expect(app.failed || !!col, `the window has a '${what}' column`).toBe(true);
  await app.dblclick(`xpath=((//ngb-modal-window)[last()]//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { insideModal: true, note: `Row ${row + 1}: ${what}` });
  await app.sleep(0.8);
  const ed = `#${col}-${row}`;
  if (!app.failed && (await app.page.locator(`${ed}:visible`).count())) {
    await app.press('Control+a', { target: ed });
    await app.fill(ed, value, { insideModal: true, note: `Row ${row + 1}: ${what} = ${value}` });
  } else {
    await app.press('Control+a');
    for (const ch of String(value)) await app.press(ch, { note: `Row ${row + 1}: ${what} = ${value}` });
  }
  await app.press('Enter');
  await app.sleep(0.8);
}

/** MRP, P.Rate and Sale Rate of row `row` of the open serial / parameter window. */
async function fillRates(app: App, row: number, r = { mrp: 15999, prate: 12000, sale: 14999 }): Promise<void> {
  await setCell(app, row, await colOf(app, /^M\.?\s?R\.?\s?P/i), r.mrp, 'MRP');
  await setCell(app, row, await colOf(app, /^(P\.?\s?Rate|Pur(chase)?\.?\s?Rate)/i), r.prate, 'P.Rate');
  await setCell(app, row, await colOf(app, /^S(ale)?\.?\s?Rate/i), r.sale, 'Sale Rate');
}

/** Click the last 'Save' of the open serial window (verified). */
async function saveSerialWindow(app: App): Promise<void> {
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: 'Save in the window' });
  await app.sleep(2);
}

/** After the serial window: keep the line's rate and discount, then F10 / End Save (lib savePurchaseBill). */
async function saveBill(app: App, row = 0): Promise<string> {
  const watch = os.watchToasts(app);
  await app.press('Enter', { target: `#txt-salePurchaseRate-${row}`, optional: true, note: 'P.Rate: keep' });
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: `#txt-discount1-${row}`, optional: true, note: 'Disc: Enter' });
  await app.sleep(1.5);
  await pur.savePurchaseBill(app);
  const out = await watch();
  await app.note(`the app said: ${out}`);
  await pur.leaveBill(app);
  return out;
}

/** Leave the open bill without saving and check Invoice No. `inv` is not in the Purchase Bill List. */
async function leaveUnsaved(app: App, inv: string): Promise<void> {
  await pur.leaveBill(app);
  await pur.purchaseBillList(app);
  await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { note: `Search ${inv}` });
  await app.sleep(2.5);
  await app.assertNotVisible(pur.billRow(inv), { note: 'Nothing is saved: the invoice is not in the Purchase Bill List' });
  await os.home(app);
}

// ---- 'Serial Wise Structure' popup (SerialwiseConfig.component; title 'Serial Wise Structure', Structure Name
// #structureName, grid S.NO / Component / Width / PadChar / Alignment / Action, the fixed Auto_Num part with its own
// width box (form control autoNumWidth), 'Total Width'). TODO live: how it opens from the group's Auto Numbering
// (the sheet: 'Open the structure configuration'; the structure box #txtDefaultPatteren + Spacebar is tried, as the
// other pickers of this screen open) and how a component is put in a row (double-click the Component cell, type, Enter).
const STRUCT = 'xpath=(//ngb-modal-window[contains(.,"Serial Wise Structure")])[last()]';
const AUTO_WIDTH = 'xpath=(//ngb-modal-window[contains(.,"Serial Wise Structure")])[last()]//input[@formcontrolname="autoNumWidth" or @id="width"]';

/** Auto Numbering selected: open the structure configuration; the 'Serial Wise Structure' popup opens. */
async function openStructure(app: App): Promise<void> {
  await app.click('#txtDefaultPatteren', { note: 'The structure box of Auto Numbering' });
  await app.press('Space', { note: 'Open the structure configuration' });
  await app.sleep(2);
  await app.press('F2', { optional: true, unlessText: 'Serial Wise Structure', note: 'Create (+) a structure (when a structure list opened first)' });
  await app.waitText('Serial Wise Structure', { note: "The 'Serial Wise Structure' popup opens" });
  await app.sleep(1.5);
}

/** Rows of the structure grid: [{row, component, width}]. */
async function structRows(app: App): Promise<{ row: string; component: string; width: string; text: string }[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((x) => (x as HTMLElement).getClientRects().length
      && /Serial Wise Structure/.test((x as HTMLElement).innerText || '')).pop();
    if (!m) return [];
    const heads = ([...m.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[]);
    const colOf = (re: RegExp) => heads.find((h) => re.test((h.innerText || '').trim()))?.getAttribute('col-id') || '';
    const cc = colOf(/^Component$/i);
    const wc = colOf(/^Width$/i);
    const rows = new Map<string, { row: string; component: string; width: string; text: string }>();
    m.querySelectorAll('[role="row"][row-index]').forEach((r) => {
      const k = r.getAttribute('row-index') || '';
      const get = (c: string) => c ? (((r.querySelector(`[col-id="${c}"]`) as HTMLElement | null)?.innerText) || '').trim() : '';
      const was = rows.get(k) || { row: k, component: '', width: '', text: '' };
      rows.set(k, { row: k, component: was.component || get(cc), width: was.width || get(wc),
        text: `${was.text} ${(r as HTMLElement).innerText || ''}`.replace(/\s+/g, ' ').trim() });
    });
    return [...rows.values()];
  }).catch(() => []);
}

/** Put component `name` in the first empty row of the structure grid (double-click its Component cell, type, Enter). */
async function addComponent(app: App, name: string): Promise<void> {
  if (app.failed) return;
  const rows = await structRows(app);
  if (/^auto_?num$/i.test(name) && rows.some((r) => /auto_?num/i.test(r.component || r.text))) {
    await app.note('Auto_Num is already a row of the structure (the fixed part): nothing to add');
    return;
  }
  const empty = rows.find((r) => !r.component);
  const row = empty ? empty.row : String(rows.length);
  await app.dblclick(`${STRUCT}//div[@row-index="${row}"]//div[@col-id][count(preceding-sibling::div[@col-id])=1]`, { insideModal: true, note: `Row ${+row + 1}: Component cell` });
  await app.sleep(0.8);
  for (const ch of name) await app.press(ch, { note: `Component ${name}` });
  await app.sleep(1);
  await app.press('Enter', { note: `Component ${name}` });
  await app.sleep(1.5);
}

/** Width of component `name`: Auto_Num in its own width box, others in the grid's Width cell. Returns the width read back. */
async function setWidth(app: App, name: string, w: number): Promise<string> {
  if (app.failed) return '';
  if (/^auto_?num$/i.test(name)) {
    await app.press('Control+a', { target: AUTO_WIDTH });
    await app.fill(AUTO_WIDTH, String(w), { insideModal: true, note: `Auto_Num width ${w}` });
    await app.press('Tab', { target: AUTO_WIDTH });
    await app.sleep(1);
    return app.page.locator(AUTO_WIDTH).first().inputValue().catch(() => '');
  }
  const r = (await structRows(app)).find((x) => x.component === name);
  expect(r, `${name} is a row of the structure`).toBeTruthy();
  await app.dblclick(`${STRUCT}//div[@row-index="${r!.row}"]//div[@col-id][count(preceding-sibling::div[@col-id])=2]`, { insideModal: true, note: `${name}: Width cell` });
  await app.sleep(0.8);
  await app.press('Control+a');
  for (const ch of String(w)) await app.press(ch, { note: `${name} width ${w}` });
  await app.press('Enter');
  await app.sleep(1);
  return ((await structRows(app)).find((x) => x.component === name)?.width) || '';
}

/** The 'Total Width' shown in the structure popup (number; NaN when not read). */
async function totalWidth(app: App): Promise<number> {
  if (app.failed) return NaN;
  const t = await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((x) => (x as HTMLElement).getClientRects().length
      && /Serial Wise Structure/.test((x as HTMLElement).innerText || '')).pop();
    if (!m) return '';
    const lab = ([...m.querySelectorAll('*')] as HTMLElement[]).find((e) => e.children.length === 0 && /Total Width/i.test(e.innerText || ''));
    if (!lab) return '';
    const box = lab.parentElement?.querySelector('input') as HTMLInputElement | null;
    return box ? box.value : (lab.parentElement?.innerText || '');
  }).catch(() => '');
  const n = String(t).replace(/Total Width/i, '').match(/\d+(\.\d+)?/);
  return n ? parseFloat(n[0]) : NaN;
}

/** Close the structure popup with its x (no save). */
async function closeStructure(app: App): Promise<void> {
  await app.click(`${STRUCT}//button[contains(@class,"close") or normalize-space()="×"]`, { optional: true, insideModal: true, note: 'Close the popup (x)' });
  await app.sleep(1);
  await app.press('Escape', { optional: true, ifText: 'Serial Wise Structure', note: 'Esc (when still open)' });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, close (when asked)' });
  await app.sleep(1);
}

/** Multi Group (+) -> Group Name, Serial No Wise, Auto Numbering. */
async function autoGroupForm(app: App, group: string): Promise<void> {
  await app.fill('#txtGroupname', group, { note: `Group Name ${group}` });
  await app.click('#txtserialwise', { note: 'Serial No Wise' });
  await app.sleep(1.5);
  await app.click('#txtauto', { note: 'Auto Numbering' });
  await app.sleep(1);
}

const COMPANY = 'QA Mobile Trade';

/** The serials of the open purchase serial window (column of the first serial title). */
async function serials(app: App, n: number): Promise<string[]> {
  const out: string[] = [];
  for (let r = 0; r < n; r++) out.push(await cellText(app, r, SERIAL));
  await app.note(`serials in the window: ${JSON.stringify(out)}`);
  return out;
}

test('Item With Auto Numbering Gets Serials From Group Structure → QA Mobile Trade → Group QA_AutoSerial_044 Year + Auto_Num → Item Numbering Auto → Purchase Qty 3 → 3 Consecutive Serials → Save → Reopen Same',
  { tag: ['@TC_MCAU_044', '@p2', '@masters', '@multigroup'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_044', createsData: true });
  const group = os.freshName('QA_AutoSerial_044');
  const structure = os.freshName('QA_S044');
  const item = os.freshName('QA_AutoPhone_044');
  const inv = invNo('M044');
  const yy = String(new Date().getFullYear()).slice(2);
  let first: string[] = [];
  let saved = false;
  try {
    await test.step("Preconditions: Parameters wise Inventory = Yes; group 'AutoSerial' with Auto Numbering, Pattern Start From 1, structure Year (2) + Auto_Num (9)", async () => {
      await app.useCompany(COMPANY);
      await app.assertSetting('Parameters wise Inventory = Yes');
      await multiGroupList(app);
      await createGroupWindow(app);
      await autoGroupForm(app, group);
      await typeKeys(app, '#txtPatterenStartFrom', '1');
      await openStructure(app);
      await app.fill('#structureName', structure, { insideModal: true, note: `Structure Name ${structure}` });
      await addComponent(app, 'Year');
      await addComponent(app, 'Auto_Num');
      await setWidth(app, 'Auto_Num', 9);
      if (!app.failed) expect(await totalWidth(app), 'structure Year (2) + Auto_Num (9)').toBe(11);
      await app.click(`${STRUCT}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Save the structure' });
      await app.sleep(2);
      const out = await saveGroup(app);
      if (!app.failed) expect(out, `test data: group ${group} is saved`).toMatch(SAVED);
      await os.home(app);
    });

    await test.step(`1. Open Master > Inventory Master > Item, press +, Item Name 'Auto Serial Phone' (here ${item}); fill Unit / HSN / Company`, async () => {
      await createItemWindow(app);
      await itemBasics(app, item);
    });

    await test.step(`2. In Groups press Spacebar, select 'AutoSerial' (here ${group}), Enter`, async () => {
      await pickGroup(app, group);
    });

    await test.step('3. Set Numbering = Auto and click Save (F10)', async () => {
      await app.select(NUMBERING, 'Auto', { note: 'Numbering Auto' });
      const out = await saveItem(app);
      if (!app.failed) expect(/add item Opening/i.test(out) || SAVED.test(out), 'item is saved').toBe(true);
    });

    await test.step('4-5. Open Purchase > Bill and press + (Create) to start a new purchase bill; In Party select QA_Supplier_Reg; keep today\'s Date; type a new Invoice No (e.g. MCAU-<case id>)', async () => {
      await openPurchase(app, inv);
    });

    await test.step(`6-7. Go to the Product column and press Enter; in the 'Select Item' window pick 'Auto Serial Phone' (here ${item}) and press Enter; Type Qty 3 and press Enter: the serial (parameter) window opens`, async () => {
      const watch = os.watchToasts(app);
      await itemWindow(app, 0, item, 3);
      if (!app.failed) {
        expect(await windowRows(app), '3 serial rows').toBe(3);
        expect(await said(app, watch), "no 'Duplicate Serial' alert").not.toMatch(/Duplicate Serial/i);
      }
    });

    await test.step('8. Read the Serial Number cells of the 3 rows (do not type in them)', async () => {
      first = await serials(app, 3);
      await app.screenshot('TC_MCAU_044_serials');
      if (app.failed) return;
      for (const s of first) expect(s, `serial ${s}: 2-digit year ${yy} + 9-digit running number, filled without typing`).toMatch(new RegExp(`^${yy}\\d{9}$`));
      const nums = first.map((s) => Number(s.slice(2)));
      expect(new Set(first).size, 'serials are unique').toBe(3);
      expect([nums[1] - nums[0], nums[2] - nums[1]], 'serials are consecutive').toEqual([1, 1]);
    });

    await test.step('9. Fill P.Rate / Sale Rate, click Save in the window, then Save the bill (F10)', async () => {
      const watch = os.watchToasts(app);
      await fillRates(app, 0);
      await saveSerialWindow(app);
      if (!app.failed) expect(await said(app, watch), "no 'Duplicate Serial' alert").not.toMatch(/Duplicate Serial/i);
      await saveBill(app);
      await pur.findBill(app, inv);
      saved = !app.failed;
    });

    await test.step("10. Reopen the bill (Edit) and open the item's serial window again", async () => {
      await pur.openBill(app, inv);
      await app.dblclick('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Line 1 Qty' });
      await app.press('Enter', { note: 'Enter: the serial window opens again' });
      await until(app, async () => GENERATE.test(await windows(app)), 10000);
      const again = await serials(app, 3);
      await app.screenshot('TC_MCAU_044_reopened');
      if (!app.failed) expect(again, 'after save the same 3 serials are shown').toEqual(first);
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, inv);
      await dropItem(app, item);
      await dropGroup(app, group);
    });
  }
});
