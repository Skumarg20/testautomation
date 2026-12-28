// TC_MCAU_043: Create a spare-part item with a Parameter Wise group (Automobile)   (P2)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml + backend/config/case_details.json (the sheet steps below, word
// for word). careportal:307767 (parameter-wise inventory for trades not built in, e.g. Automobiles).
// Rewritten 16-Dec-2026: the old AI script (never run) never opened the purchase parameter window.
// Test data the script makes itself: the Parameter Wise group 'Spares' (Part No Manual, Vehicle Model Predefine with
// Swift, City) when the company has none; a NEW item per run (QA_BrakePad_043_<time>) instead of 'Brake Pad';
// supplier QA_Supplier_Reg is created when missing. The item is deleted at the end; the purchase is never saved.
// Settings: Parameters wise Inventory = Yes is only READ (never changed).
// Data notes: company QA GST Automobile (the YAML's use_company; the sheet says QA Automobile). QUESTION: which of
// the two Automobile QA companies is meant. QUESTION: if 'Spares' already exists with other parameters / values, the
// column and value checks follow the sheet (Part No, Vehicle Model with Swift, City) and may fail on that data.
// Destructive: creates an item (deleted in the clean-up) and maybe the group, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as ss from '../../lib/serialSteps';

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

/** Predefined Value: Spacebar opens 'Select Predefined Value'. Live 24-Dec-2026 (TC_MCAU_043 fail_step_44 screenshot) and
 *  code-kb (parameterinventvaluelist.components.ts Add / close): the window has its own 'Predefined Value' box with
 *  'F2 Add' (puts the typed value in the window's grid) and 'F10 Save' (gives the parameter EVERY value of the grid);
 *  there is no create window and nothing to tick. Each value not yet in the grid is typed and added, then Save. */
async function predefinedValues(app: App, values: string[]): Promise<void> {
  await app.click(PARAM_VALUE, { note: 'Predefined Value' });
  await app.press('Space', { note: 'Spacebar opens the value window' });
  await app.waitText('Select Predefined Value');
  await app.sleep(1.5);
  for (const v of values) {
    const row = `${VALUE_WIN}//div[@role="row"][.//div[normalize-space()="${v}"]]`;
    if (!app.failed && !(await app.page.locator(row).count())) {
      await addValue(app, v);
    }
    if (!app.failed) expect(await app.page.locator(row).count(), `value ${v} is in the window's grid`).toBeGreaterThan(0);
  }
  await app.click(`${VALUE_WIN}//button[contains(normalize-space(.),"Save")]`, { insideModal: true, note: 'F10 Save: the values go to the parameter' });
  await app.sleep(1.5);
  for (const v of values) {
    if (app.failed) break;
    expect(await app.page.locator(PARAM_VALUE).inputValue(), `Predefined Value holds ${v}`).toContain(v);
  }
}

const VALUE_WIN = 'xpath=(//ngb-modal-window)[last()]';

/** In the open 'Select Predefined Value' window: type `v` in its 'Predefined Value' box (form control 'values') and
 *  click 'F2 Add': the value is added to the window's grid. */
async function addValue(app: App, v: string): Promise<void> {
  await app.fill(`${VALUE_WIN}//input[@formcontrolname="values" or @id="values"]`, v, { insideModal: true, note: `Predefined Value ${v}` });
  await app.click(`${VALUE_WIN}//button[contains(normalize-space(.),"Add")]`, { insideModal: true, note: `F2 Add ${v}` });
  await app.sleep(1.5);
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
  if (!app.failed && !(await watch()).trim() && !(seenText || (await shown())) && !(await windows(app))
    && (await app.page.locator('#txtGroupname:visible').count())) {
    // live 25-Dec-2026 (TC_MCAU_043 rerun 2, step 55): F10 on the new Parameter Wise form gave no answer at all (no toast,
    // no window, the form still open) - the focus was left on the parameter part; the form's own 'F10 Save' button is
    // clicked then
    await app.click('button:has-text("F10"):has-text("Save") >> visible=true', { note: "the form's 'F10 Save' button (F10 gave no answer)" });
    await until(app, async () => SAVED.test(await watch()) || !!(seenText = await shown()) || !!(await windows(app)), 8000);
    await app.sleep(1.5);
  }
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
  if (!kind.params) {
    // live 24-Dec-2026 (TC_MCAU_042 fail_step_29): a Serial No Wise group keeps its titles in the NO / Title grid, not in
    // the Parameter Name form (#txtparamname is Parameter Wise only); lib serialSteps.ensureGroup adds them there (Numbering
    // Manual, Sale Warranty Period), saves, reads the saved group back and asserts every title and the warranty
    await ss.ensureGroup(app, name, kind.titles ?? [], kind.warranty ?? 12);
    return;
  }
  const out = await makeParamGroup(app, name, kind.params);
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

/** Groups box: Spacebar opens the groups list; pick `group`. Live 24-Dec-2026 (TC_MCAU_041 fail_step_57): Spacebar opens
 *  a drop-down under Groups (Mobile Setup / F2 - Create New), not a window with a grid - lib serialSteps.pickItemGroup
 *  handles both and asserts Groups = `group`. */
async function pickGroup(app: App, group: string): Promise<void> {
  await ss.pickItemGroup(app, group);
  await app.assertValue('#Groupname', group);
}

const NUMBERING = 'xpath=//label[contains(normalize-space(.),"Numbering")]/following::select[1]';

type Radio = { text: string; checked: boolean; x: number; y: number };
/** The item form's Numbering choices. Live 25-Dec-2026 (TC_MCAU_041 rerun fail_step_60 screenshot): 'Manual' / 'Auto'
 *  RADIOS on the 'Numbering' row (not a select): the visible radios on the label's line, right of it, each with its text. */
async function numberingRadios(app: App): Promise<Radio[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
    const lab = ([...document.querySelectorAll('label, span, div, td')] as HTMLElement[])
      .find((e) => vis(e) && (e.innerText || '').trim() === 'Numbering');
    if (!lab) return [];
    const lr = lab.getBoundingClientRect();
    const cy = lr.y + lr.height / 2;
    const textOf = (r: HTMLInputElement): string => {
      // live 25-Dec-2026 (rerun 2: both radios read 'Manual Auto'): one label wraps BOTH radios, so the radio's own text
      // (label[for], the text right after it) comes first and the wrapping label last
      const c = [r.id ? document.querySelector(`label[for="${r.id}"]`)?.textContent : '', r.nextSibling?.textContent,
        r.nextElementSibling?.tagName === 'INPUT' ? '' : r.nextElementSibling?.textContent, r.closest('label')?.textContent];
      return (c.map((t) => (t || '').replace(/\s+/g, ' ').trim()).find((t) => t) || '');
    };
    return ([...document.querySelectorAll('input[type="radio"]')] as HTMLInputElement[]).filter(vis).map((r) => {
      const b = r.getBoundingClientRect();
      return { text: textOf(r), checked: r.checked, x: b.x + b.width / 2, y: b.y + b.height / 2 };
    }).filter((r) => Math.abs(r.y - cy) < 25 && r.x > lr.x);
  }).catch(() => [] as Radio[]);
}

/** The checked Numbering choice ('Manual' / 'Auto'; '' when none). */
async function numberingNow(app: App): Promise<string> {
  return (await numberingRadios(app)).find((r) => r.checked)?.text ?? '';
}

/** Numbering = `want`: click its radio; then it must be the checked one. */
async function setNumbering(app: App, want: 'Manual' | 'Auto'): Promise<void> {
  const radios = await numberingRadios(app);
  await app.note(`Numbering radios: ${JSON.stringify(radios.map((r) => `${r.text}${r.checked ? ' (checked)' : ''}`))}`);
  const r = radios.find((x) => x.text === want);
  if (!app.failed) expect(r, `the Numbering choice '${want}' is on the item form`).toBeTruthy();
  if (r && !r.checked) await app.page.mouse.click(r.x, r.y);
  await app.sleep(1);
  if (!app.failed) expect(await numberingNow(app), `Numbering ${want}`).toBe(want);
}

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
  // live 25-Dec-2026 (rerun 2, fail_step_181 screenshot): for a Parameter Wise item the parameter window (Part No /
  // Vehicle Model / Qty / Free / P.Rate / MRP / Sale Rate ...) opens right after the item is picked, before the line's Qty
  // cell; then the Qty is typed in that window's Qty column (row 1) instead of the bill line
  await until(app, async () => (await app.page.locator('ngb-modal-window:visible .ag-header-cell').count()) > 0, 3000);
  if (!app.failed && (await app.page.locator('ngb-modal-window:visible .ag-header-cell').count()) > 0) {
    await app.note('the item window opened right after picking the item: Qty goes in the window');
    const q = await colOf(app, /^(Qty|Quantity)$/i);
    if (q) await setCell(app, 0, q, qty, 'Qty');
  } else {
    await pur.cellAt(app, row, 'quantity', qty);
  }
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

const COMPANY = 'QA GST Automobile';
const GROUP = 'Spares';
const MODELS = ['Swift', 'City'];

test('Create Spare-Part Item In Parameter Wise Group → QA GST Automobile → Create QA_BrakePad_043 → Groups Spares → Save → Purchase Qty 1 → Part No Free Text, Vehicle Model Offers Only Swift, City',
  { tag: ['@TC_MCAU_043', '@p2', '@masters', '@multigroup'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_043', createsData: true });
  const item = os.freshName('QA_BrakePad_043');
  const inv = invNo('M043');
  try {
    await test.step("Preconditions: QA Automobile, Parameters wise Inventory = Yes, group 'Spares' (Part No Manual, Vehicle Model Predefine Swift, City)", async () => {
      await app.useCompany(COMPANY);
      await app.assertSetting('Parameters wise Inventory = Yes');
      await ensureGroup(app, GROUP, { params: [['Part No', 'Manual'], ['Vehicle Model', 'Predefine', MODELS]] });
    });

    await test.step('1. Open Master > Inventory Master > Item and press +', async () => {
      await createItemWindow(app);
    });

    await test.step(`2. In Item Name type 'Brake Pad' (here ${item}); fill Unit, HSN and Company`, async () => {
      await itemBasics(app, item);
    });

    await test.step("3-4. Put the cursor in 'Groups' and press Spacebar; In the 'Groups' window select 'Spares' and press Enter", async () => {
      await pickGroup(app, GROUP);
    });

    await test.step('5. Click Save (F10 / End)', async () => {
      const out = await saveItem(app);
      if (app.failed) return;
      expect(/add item Opening/i.test(out) || SAVED.test(out), 'item saves').toBe(true);
      await openItem(app, item);
      await app.assertValue('#Groupname', GROUP, { note: 'reopens with Groups = Spares' });
      await closeNoSave(app);
    });

    await test.step(`6. Open Purchase > Bill (+), Party QA_Supplier_Reg, Product Enter -> 'Brake Pad' (here ${item}), Qty 1, Enter`, async () => {
      await openPurchase(app, inv);
      await itemWindow(app, 0, item, 1);
    });

    await test.step('7. Read the columns of the parameter window, then press Esc and leave the bill unsaved', async () => {
      await app.screenshot('TC_MCAU_043');
      if (!app.failed) {
        const heads = (await gridHeads(app, true)).join(' | ');
        await app.note(`parameter window headings: ${heads}`);
        for (const [re, what] of [[/Part No/i, 'Part No'], [/Vehicle Model/i, 'Vehicle Model'], [/\bQty|Quantity/i, 'Qty'], [/Free/i, 'Free'],
          [/P(ur)?\.?\s?Rate/i, 'P.Rate'], [/M\.?\s?R\.?\s?P/i, 'MRP'], [/Sale Rate|S\.?\s?Rate/i, 'Sale Rate']] as [RegExp, string][]) {
          expect(heads, `column ${what}`).toMatch(re);
        }
        // Part No is free text
        const pn = await colOf(app, /Part No/i);
        await setCell(app, 0, pn, 'QA-PN-043', 'Part No');
        expect(await cellText(app, 0, pn), 'Part No takes free text').toBe('QA-PN-043');
        // Vehicle Model offers only the predefined values
        const vm = await colOf(app, /Vehicle Model/i);
        await app.dblclick(`xpath=((//ngb-modal-window)[last()]//div[@row-index="0"]//div[@col-id="${vm}"])[1]`, { insideModal: true, note: 'Vehicle Model cell' });
        await app.press('Space', { note: 'Spacebar: the value list' });
        await app.sleep(2);
        // live 25-Dec-2026 (round 3): the values are the options of the Vehicle Model cell's own editor (a select /
        // datalist inside the cell, editparameterinventory.template.ts) - reading the window's grid rows gave the whole
        // line ('QA-PN-043 Swift City 1.00 0.00') and the Total row; the rows are read only when the cell has no options
        const vmCell = `((//ngb-modal-window)[last()]//div[@row-index="0"]//div[@col-id="${vm}"])[1]`;
        const opts = app.failed ? [] : await app.page.evaluate((x) => {
          const cell = document.evaluate(x, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as HTMLElement | null;
          if (!cell) return [] as string[];
          const os = [...cell.querySelectorAll('option')] as HTMLOptionElement[];
          cell.querySelectorAll('input[list]').forEach((i) => {
            const d = document.getElementById(i.getAttribute('list') || '');
            if (d) os.push(...([...d.querySelectorAll('option')] as HTMLOptionElement[]));
          });
          return os.map((o) => (o.textContent || o.value || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
        }, vmCell).catch(() => [] as string[]);
        const offered = opts.length ? opts
          : (await app.page.locator('xpath=(//ngb-modal-window)[last()]//div[@role="row"][@row-index]').allInnerTexts().catch(() => []))
            .map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
        await app.note(`Vehicle Model offers: ${JSON.stringify(offered)}`);
        for (const m of MODELS) expect(offered.some((t) => t.includes(m)), `Vehicle Model offers ${m}`).toBe(true);
        expect(offered.filter((t) => !MODELS.some((m) => t.includes(m))), 'Vehicle Model offers only the predefined values').toEqual([]);
        await app.press('Escape', { note: 'Close the value list' });
        await app.sleep(1);
      }
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      await leaveUnsaved(app, inv);
    });
  } finally {
    await app.cleanup(async () => {
      await closeNoSave(app);
      await pur.leaveBill(app);
      await dropItem(app, item);
    });
  }
});
