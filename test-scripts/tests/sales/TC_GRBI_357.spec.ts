// TC_GRBI_357: Happy-hour scheme applies only inside its time window   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: item QA_Milk_GRBI_357_<time> (sheet: Amul Taaza 500ml, rate 27.00, company
// QA_Agency, no opening stock) and the scheme QA_Sch_GRBI_357_<time> (sheet: 'Morning Milk 5%': Item - Free/Discount,
// Item, Basis >= 1, (Same) Discount % 5, today).
// Party: a NEW debtor QA_Party_GRBI_357_<time>, created in Select Party (Create/F2, lib/outstandingSteps.createParty) - the
// sheet's QA_Party_Debtor is a shared party; the party plays no part in the scheme.
// Settings: Sales Promotions = Yes and Free Quantity Required in Sale = Yes (put back by the fixture).
// QUESTION: the sheet's window is 07:00-10:00 and its bills are made 'between 07:00 and 10:00' and 'after 10:00'; a script
// cannot choose the time it runs, so the window is set around the run time (from 60 min before to 60 min after now) for
// the inside bill, then moved to end 30 min before now (Action > Edit) for the 'after the window' bill. The rule tested
// is the same. The edge at exactly 10:00 and which time counts (opening or saving the bill) cannot be checked here.
// QUESTION: the sheet expects the scheme NOT LISTED after its time, but a scheme that does not apply (other item) is
// listed without its green tick (TC_SALE_096, passed): the spec asserts the sheet ('not listed').
// Data notes: 2 x 27.00 = 54.00; inside the window 54.00 - 5% = 51.30. The run must not be within 2 h after midnight or
// 1 h before it (the window would cross midnight): the test then fails at step 1 with that reason.
// TODO live: the From / To Time editors of the applicability row; the scheme row's edit button.
// Destructive: creates an item, a party, a scheme and one sale bill in QA Grocery; the bill and the scheme are deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ------------------------------------------------------------------ local steps of the scheme specs (no lib file is changed)
// Proven live (passed specs) and used here:
//  - Master > Sales Promotions through the side-menu search 'Sales Prom' (masters/TC_GRBI_295, passed 19-Nov-2026).
//  - Create Scheme: #txtSchemeName, #ddlSchemeType, #ddlSelectionCriteria, applicability row #txt-fromdate-0 /
//    #txt-todate-0 / Enter Enter (times) / #drp-days-0, 'Go to Grid' -> 'Scheme Item-Wise' -> row check box -> Ok, slab
//    row #drp-basis-0 / #txt-fromquantity-0 / #txt-toquantity-0 / #drp-unit-0 / #drp-offertype-0 / #txt-freequantity-0,
//    F10 -> 'Scheme Management' row 'Active'; the row's del button -> 'Are you sure you want to delete the selected
//    Record?' -> Yes (sales/TC_SALE_039, passed 19-Nov-2026).
//  - Sale bill 'Load Scheme' -> 'Applicable Scheme' window: an applicable scheme carries the green Apply tick
//    span#GridApplybtn*, a scheme that does not apply is listed WITHOUT it (TC_SALE_039, TC_SALE_096 passed).
//  - Sale grid columns free / discount1 / DisplayAmount / salePurchaseRate; Item List (Alt+I) filter input.searchFilter
//    and the stock column col-id 'Opening' (TC_SALE_039); Invoice Value in div.bill-value-text (TC_SALE_096).
//  - QA Grocery sale bill: Alt+N opens it on Cash Account; a new item stops on the M.R.P cell #txt-batchLinkID-<row>,
//    then Unit-1 qty #txt-unitToEnteredValue-<row> (Unit-2: #txt-unitFromEnteredValue-<row>) (TC_SALE_314, TC_GRBI_045).
//  - Create Item #txtProduct / #unit / #secUnit / #txtunitConversion / #hsn / #taxxCategory / #txtcompName (Select
//    Agency: QA_Agency in QA Grocery) / #txtmrp / #txtratea, opening question -> No (TC_SALE_314, TC_CMAS_063).
//  - QA Grocery: 'Stock Negative allowed' = Yes as found (sales/TC_GRBI_048), so a new item without opening stock can be
//    billed; the stock checks below compare with the stock the script read before.
// TODO live: every locator marked "TODO live" was taken from the code / design docs, not from the screen.
const MODAL = 'ngb-modal-window';
const ROWCELL = (r: number, col: string) => `xpath=(//div[@row-index="${r}"][not(ancestor::ngb-modal-window)]//div[@col-id="${col}"])[1]`;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** The checks of a step read the page: they must not run on a screen the test never reached. */
function guard(app: App): void {
  if (app.failed) throw new Error('An earlier step failed (see the step log): the checks after it are not run');
}

async function vis(app: App, sel: string): Promise<boolean> {
  const l = app.page.locator(sel);
  const n = Math.min(await l.count().catch(() => 0), 4);
  for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) return true;
  return false;
}

/** Text of the open windows, last first. */
async function windowsText(app: App): Promise<string> {
  const ms = app.page.locator(`${MODAL}:visible`);
  const n = await ms.count().catch(() => 0);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push((await ms.nth(i).innerText().catch(() => '')) || '');
  return out.join('\n');
}

/** No real WhatsApp / SMS / e-mail may leave a test (a saved bill can send one to the party): such calls are refused
 *  while the test runs. Returns the function that removes the block (the page is shared with the next test). */
const MESSAGE_URL = /whatsapp|send-?sms|\/sms\b|sendmail|send-?email|mail\/send/i;
async function blockMessages(app: App): Promise<() => Promise<void>> {
  const handler = async (route: Route) => {
    if (route.request().method() === 'GET') return route.fallback();
    console.log(`  [blocked] ${route.request().method()} ${route.request().url()} (no real WhatsApp / SMS / e-mail from tests)`);
    return route.abort();
  };
  const match = (u: URL) => MESSAGE_URL.test(u.href);
  await app.page.route(match, handler);
  return () => app.page.unroute(match, handler).catch(() => undefined);
}

/** Control Room settings of the scheme cases (put back by the fixture at the end). */
async function schemeSettings(app: App, extra: string[] = []): Promise<void> {
  await app.setSetting('Sales Promotions = Yes');                // Master > Sales Promotions + Load Scheme
  await app.setSetting('Free Quantity Required in Sale = Yes');  // Free column of the sale grid
  for (const s of extra) await app.setSetting(s);
}

// ---------------------------------------------------------------- items

interface ItemSpec { name: string; rate: number; agency: string; tax?: RegExp; unit2?: [string, number]; category?: 1 | 2 }

/** Tax categories: 0% (Exempt / Nil / Tax Free / 0%) and GST 5%. */
const TAX0 = /exempt|nil|tax\s*free|(^|[^\d.])0(\.0+)?\s*%/i;
const TAX5 = /(^|[^\d.])5(\.0+)?\s*%/;
interface MadeItem { name: string; rate: number; tax: string; taxPct: number; category: string }

/** '% in a tax category name' -> number ('GST Sale - 5%' -> 5; Exempt / Nil -> 0; -1 when not read). */
function pctOf(tax: string): number {
  const m = /(\d+(?:\.\d+)?)\s*%/.exec(tax);
  if (m) return parseFloat(m[1]);
  return /exempt|nil|free/i.test(tax) ? 0 : -1;
}

/**
 * Master > Item (Alt+I) > Create (F2): a NEW item, Unit PCS (+ Unit-2 and conversion), the first HSN, a tax category
 * (the first one matching `tax`, else the first), Company = `agency`, M.R.P = Sale Rate = `rate`, no opening stock.
 */
async function createItem(app: App, it: ItemSpec): Promise<MadeItem> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', it.name.slice(-20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', it.name, { note: `Product ${it.name}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  if (it.unit2) {
    // Unit-2 and its conversion (1 Unit-2 = n PCS), as purchase/TC_CPUR_050 and sales/TC_SALE_314
    await app.click('#secUnit', { note: 'Unit-2' });
    await app.fill('#secUnit', it.unit2[0], { note: `Unit-2 ${it.unit2[0]}` });
    await app.press('Enter');
    await app.click('#txtunitConversion', { note: 'Conversion' });
    await app.press('Control+a');
    await app.fill('#txtunitConversion', it.unit2[1], { note: `1 ${it.unit2[0]} = ${it.unit2[1]} PCS` });
    await app.assertValue('#txtunitConversion', String(it.unit2[1]));
  }
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.click('#taxxCategory', { note: 'Tax Category' });
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  if (it.tax && !app.failed) {
    // TODO live: the tax category list is a window with grid cells (typing the name key by key picked another one, TC_CMAS_063)
    const src = it.tax.source;
    const pick = await app.page.evaluate((s) => {
      const re = new RegExp(s, 'i');
      return [...document.querySelectorAll('ngb-modal-window [role=gridcell]')].map((c) => ((c as HTMLElement).innerText || '').trim()).find((t) => re.test(t)) || '';
    }, src).catch(() => '');
    if (pick) await app.click(`xpath=(//ngb-modal-window//div[@role="gridcell"][normalize-space()="${pick}"])[1]`, { insideModal: true, note: `Tax category ${pick}` });
    else await app.note(`No tax category matching /${src}/ in the list`);
  }
  await app.press('Enter', { note: 'Take the tax category' });
  await app.sleep(1.5);
  const tax = await app.readValue('#taxxCategory', 'taxCategory', { note: 'Tax category chosen' });
  if (it.tax && !app.failed) expect(tax, `the item's tax category matches ${it.tax}`).toMatch(it.tax);
  await app.click('#txtcompName', { note: 'Company (item company)' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', it.agency, { insideModal: true, optional: true, note: `Search ${it.agency}` });
  await app.sleep(2);
  await app.click(`xpath=(//ngb-modal-window//*[(self::div and @role="gridcell") or (self::span and contains(@class,"ag-group-value"))][normalize-space()="${it.agency}"])[1]`, { insideModal: true, note: `Company ${it.agency}` });
  await app.sleep(1);
  await app.press('Enter', { optional: true, ifText: 'Select Agency', note: 'Take the company' });
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', it.agency);
  let category = '';
  if (it.category) {
    // TODO live: the Category lookup of Create Item (control 'category'): Space opens the list, Enter takes the row
    await app.click('#category', { note: 'Category' });
    await app.press('Space', { note: 'Category list' });
    await app.sleep(2);
    if (it.category === 2) await app.press('ArrowDown', { note: 'Second category' });
    await app.press('Enter', { note: `Take category ${it.category}` });
    await app.sleep(1.5);
    category = await app.readValue('#category', 'category', { note: 'Category chosen' });
    if (!app.failed) expect(category, 'the item got a category').not.toBe('');
  }
  await app.fill('#txtmrp', it.rate, { note: `M.R.P ${it.rate} (a sale rate above M.R.P is refused)` });
  await app.fill('#txtratea', it.rate, { note: `Sale Rate ${it.rate}` });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
  return { name: it.name, rate: it.rate, tax, taxPct: pctOf(tax), category };
}

/** Stock of `item` in the Item List (Alt+I, filter, column 'Opening' = the current stock, as TC_SALE_039). */
async function stockOf(app: App, item: string): Promise<number> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('xpath=//input[contains(@class,"searchFilter")]', item, { note: `Filter ${item}` });
  await app.sleep(2.5);
  const v = await app.readValue(`xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="${item}"]]//div[@col-id="Opening"]`, 'stock', { note: `${item}: Stock column` });
  await os.home(app);
  return os.num(v);
}

// ---------------------------------------------------------------- schemes (Master > Sales Promotions)

async function openSchemes(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true, note: 'Menu search: Sales Prom' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true, note: 'Master > Sales Promotions' });
  await app.waitText('Scheme Management');
  await app.sleep(2);
}

const LIST_ROW = (name: string) => `xpath=//div[@role="row"][.//div[@col-id][normalize-space()="${name}"]]`;

/** col-id of the visible grid column whose header matches `re`, else `fallback` (TODO live for the not-proven columns). */
async function colOf(app: App, re: RegExp, fallback: string): Promise<string> {
  const heads = await app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell[col-id]')]
    .filter((h) => (h as HTMLElement).getClientRects().length)
    .map((h) => [h.getAttribute('col-id') || '', ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()])).catch(() => [] as string[][]);
  const hit = (heads as string[][]).find((h) => re.test(h[1]));
  return hit ? hit[0] : fallback;
}

/** Slab cell `col` of row `r` of the scheme grid: select / type `value`, Enter. */
async function slabSet(app: App, r: number, col: string, value: string | number, kind: 'select' | 'text'): Promise<void> {
  const box = kind === 'select' ? `#drp-${col}-${r}` : `#txt-${col}-${r}`;
  if (!(await vis(app, box))) {
    const cell = `xpath=(//div[@row-index="${r}"]//div[@col-id="${col}"])[last()]`;
    await app.click(cell, { note: `Cell ${col} of row ${r + 1}` });
    await app.sleep(1);
    if (!(await vis(app, box))) { await app.dblclick(cell, { note: `Edit ${col} of row ${r + 1}` }); await app.sleep(1); }
  }
  if (kind === 'select') await app.select(box, value, { note: `${col} = ${value}` });
  else {
    await app.press('Control+a', { target: box });
    await app.fill(box, value, { insideModal: true, note: `${col} = ${value}` });
  }
  await app.press('Enter', { target: box });
  await app.sleep(1);
}

/** In the top window: search `name` (when the window has a search box), click its row, Enter. */
async function pickInWindow(app: App, name: string): Promise<void> {
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="searchItems" or @id="SearchBox" or contains(@placeholder,"Search")]', name, { insideModal: true, optional: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Row ${name}` });
  await app.press('Enter', { note: `Take ${name}` });
  await app.sleep(2);
}

/** In the 'Go to Grid' list: tick the row of `name` (searched first when the list has a search box). */
async function tickInGrid(app: App, name: string): Promise<void> {
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="searchItems" or @id="SearchBox" or contains(@placeholder,"Search")]', name, { insideModal: true, optional: true, note: `Search ${name}` });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="${name}"]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]`, { insideModal: true, note: `Tick ${name}` });
  await app.sleep(1);
}

interface Slab {
  basis?: '>=' | '<>' | '=';
  from?: number; to?: number; unit?: string;
  /** Offer Type as the list shows it, e.g. 'Free Same Item', '(Same) Discount %', 'Discount %', 'Discounted Amount' */
  offer?: string; value?: number;
  /** (Diff) offers / Free Diff Item / Free Item: the other item */
  other?: string;
  /** Buy X Get Y Free: No of Item, Free, Offer Type (Chepest / Costly) */
  noOfItem?: number; free?: number; offerType?: string;
  /** Rate Wise: Offer Price */
  offerPrice?: number;
}
interface SchemeSpec {
  name: string; type: string; criteria?: string;
  /** names ticked in 'Go to Grid' (items, item companies or categories) */
  pick?: string[];
  /** Company criteria: Include > Items ticked with only these items (TODO live) */
  includeItems?: string[];
  slabs: Slab[];
  /** applicability: To Date as a {today+N} offset, times 'hh:mm', days ['Sun', ...] = Days Selected */
  toDays?: number; fromTime?: string; toTime?: string; days?: string[];
  multiGroup?: string;
}

/** The applicability row (From/To Date, From/To Time, Days) of the open Create / Modify Scheme window. */
async function applicability(app: App, s: SchemeSpec): Promise<void> {
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Applicability: From Date' });
  await app.sleep(1);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Second click starts editing' });
  await app.assertVisible('#txt-fromdate-0');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-fromdate-0' });
  await app.fill('#txt-fromdate-0', '{today}', { insideModal: true, note: 'From Date today' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-todate-0' });
  await app.fill('#txt-todate-0', s.toDays ? `{today+${s.toDays}}` : '{today}', { insideModal: true, note: s.toDays ? `To Date today + ${s.toDays}` : 'To Date today' });
  await app.press('Enter');
  await app.sleep(1);
  if (s.fromTime) {
    // TODO live: time editors of the applicability row (fromtime / totime, SchemeApplicability)
    await app.press('Control+a', { target: '#txt-fromtime-0' });
    await app.fill('#txt-fromtime-0', s.fromTime, { insideModal: true, note: `From Time ${s.fromTime}` });
  }
  await app.press('Enter', { note: s.fromTime ? `From Time ${s.fromTime}` : 'From Time 12:00 am' });
  await app.sleep(1);
  if (s.toTime) {
    await app.press('Control+a', { target: '#txt-totime-0' });
    await app.fill('#txt-totime-0', s.toTime, { insideModal: true, note: `To Time ${s.toTime}` });
  }
  await app.press('Enter', { note: s.toTime ? `To Time ${s.toTime}` : 'To Time 11:59 pm' });
  await app.sleep(1);
  if (s.days && s.days.length) {
    // TODO live: Days 'Selected' opens the day choice (DayTimeComponent): tick the days, Ok
    await app.select('#drp-days-0', 'Selected', { note: 'Days: Selected' });
    await app.sleep(1.5);
    for (const d of s.days) {
      await app.click(`xpath=(//ngb-modal-window)[last()]//label[normalize-space()="${d}"]`, { insideModal: true, note: `Day ${d}` });
    }
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Ok" or normalize-space()="OK"]', { insideModal: true, optional: true, note: 'Days: Ok' });
  } else {
    await app.select('#drp-days-0', 'All', { note: 'Days: All' });
  }
  await app.press('Enter');
  await app.sleep(1);
}

/** The slab rows of the open scheme window. Proven column ids first; the others are found by their header. */
async function slabs(app: App, list: Slab[]): Promise<void> {
  for (let r = 0; r < list.length; r++) {
    const s = list[r];
    if (s.basis) await slabSet(app, r, await colOf(app, /^Basis/i, 'basis'), s.basis, 'select');
    if (s.from !== undefined) await slabSet(app, r, await colOf(app, /^From\s*(Qty|Quantity|Amount|Value|Amt)/i, 'fromquantity'), s.from, 'text');
    if (s.to !== undefined) await slabSet(app, r, await colOf(app, /^To\s*(Qty|Quantity|Amount|Value|Amt)/i, 'toquantity'), s.to, 'text');
    if (s.unit) await slabSet(app, r, await colOf(app, /^Unit/i, 'unit'), s.unit, 'select');
    if (s.noOfItem !== undefined) await slabSet(app, r, await colOf(app, /No\.?\s*of\s*Item/i, 'noofitem'), s.noOfItem, 'text');  // TODO live
    if (s.offer) await slabSet(app, r, await colOf(app, /^Offer\s*Type/i, 'offertype'), s.offer, 'select');
    if (s.other) {
      // TODO live: the other item of a (Diff) / Free Item offer: its window opens after the Offer Type, else Space on its cell
      if (!/Select Item|Total no of items/i.test(await windowsText(app))) {
        const c = await colOf(app, /(diff|other|free)\s*item|item\s*name/i, 'freeitem');
        await app.click(`xpath=(//div[@row-index="${r}"]//div[@col-id="${c}"])[last()]`, { note: `Other item cell of row ${r + 1}` });
        await app.press('Space', { note: 'Open the item list' });
        await app.sleep(2);
      }
      await pickInWindow(app, s.other);
    }
    if (s.value !== undefined) await slabSet(app, r, await colOf(app, /^(Value|Offer\s*Value|Free\s*Qty|Discount|Amount)$/i, 'freequantity'), s.value, 'text');
    if (s.free !== undefined) await slabSet(app, r, await colOf(app, /^Free(\s*Qty)?$/i, 'freequantity'), s.free, 'text');
    if (s.offerType) await slabSet(app, r, await colOf(app, /^Offer\s*Type/i, 'offertype'), s.offerType, 'select');   // TODO live (BXGY)
    if (s.offerPrice !== undefined) await slabSet(app, r, await colOf(app, /Offer\s*Price/i, 'offerprice'), s.offerPrice, 'text');  // TODO live
    // the item window that opens for the next line (TC_SALE_039): close it, never the scheme window itself
    await app.click('xpath=//ngb-modal-window[contains(.,"Scheme Item-Wise") or contains(.,"Total no of items")]//button[normalize-space()="Close" or normalize-space()="Esc Close"]', { optional: true, insideModal: true, note: 'Close the item window of the next line' });
    await app.sleep(1);
  }
}

/** Master > Sales Promotions > F2: the scheme `s`, saved (F10) and listed Active. */
async function createScheme(app: App, s: SchemeSpec): Promise<void> {
  await openSchemes(app);
  await app.press('F2', { note: 'Create/F2: new scheme' });
  await app.waitText('Create Scheme');
  await app.sleep(2);
  await app.fill('#txtSchemeName', s.name, { note: `Scheme Name ${s.name}` });
  await app.select('#ddlSchemeType', s.type, { note: `Scheme Type ${s.type}` });
  await app.sleep(1);
  if (s.multiGroup) await app.select('#ddlmultiGroup', s.multiGroup, { note: `Multi Group ${s.multiGroup}` });
  if (s.criteria) await app.select('#ddlSelectionCriteria', s.criteria, { note: `Criteria ${s.criteria}` });
  if (s.includeItems) {
    // TODO live: Include > Items check box of the Create Scheme window (careportal:309430#9)
    await app.click('xpath=//*[contains(normalize-space(),"Include")]/following::label[normalize-space()="Items"][1]', { note: 'Include > Items ticked' });
  }
  await applicability(app, s);
  if (s.pick && s.pick.length) {
    await app.click('xpath=//button[normalize-space()="Go to Grid"]', { note: 'Go to Grid' });
    // Item criteria: 'Scheme Item-Wise' (TC_SALE_039); the company / category list is the window with an Ok button (TODO live)
    await app.assertVisible('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Ok"]', { note: 'The Go to Grid list is open' });
    await app.sleep(1.5);
    for (const n of s.pick) await tickInGrid(app, n);
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Ok"]', { insideModal: true, note: 'Ok' });
    await app.sleep(2);
    if (s.includeItems) {
      // TODO live: with Include > Items ticked the items of the chosen company are offered next
      for (const n of s.includeItems) await tickInGrid(app, n);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Ok"]', { insideModal: true, note: 'Ok (items)' });
      await app.sleep(2);
    }
  }
  await slabs(app, s.slabs);
  await app.screenshot(`${s.name}_form`);
  await app.press('F10', { note: 'F10: save the scheme' });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  await app.assertVisible(`${LIST_ROW(s.name)}[contains(.,"Active")]`, { note: `${s.name} is listed Active` });
  await os.home(app);
}

/** Scheme Management -> the scheme's Action > Edit (TODO live: the row's edit button): the scheme is open for change. */
async function editScheme(app: App, name: string): Promise<void> {
  await openSchemes(app);
  await app.click(`${LIST_ROW(name)}//button[contains(@class,"edit") or starts-with(@id,"Grideditbtn")]`, { note: `Action > Edit ${name}` });
  await app.sleep(3);
  await app.assertValue('#txtSchemeName', name, { note: `The scheme ${name} is open` });
}

/** F10 on the open (modified) scheme: back on the list, still Active. */
async function saveScheme(app: App, name: string): Promise<void> {
  await app.press('F10', { note: 'F10: save the scheme' });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  await app.assertVisible(`${LIST_ROW(name)}[contains(.,"Active")]`, { note: `${name} is listed Active` });
  await os.home(app);
}

/** Clean-up: delete the scheme of this run (nothing when it was never saved). */
async function deleteScheme(app: App, name: string): Promise<void> {
  await openSchemes(app);
  if (!(await app.page.locator(LIST_ROW(name)).count().catch(() => 0))) {
    await app.note(`Scheme ${name} is not in the list: nothing to delete`);
    await os.home(app);
    return;
  }
  await app.click(`${LIST_ROW(name)}//button[contains(@class,"del")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await app.assertNotVisible(LIST_ROW(name), { note: `${name} removed` });
  await os.home(app);
}

// ---------------------------------------------------------------- sale bill

/** Sale > Bill > Create (Alt+N) for `party` (Cash Account by default; `create`: a NEW debtor made in Select Party). */
async function newBill(app: App, party = 'Cash Account', create = false): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: 'Transaction Preferences', note: 'Close Set Transaction Preferences (when shown)' });
  const asked = !app.failed && (await app.page.locator(`${MODAL}:visible`, { hasText: 'Select Party' }).count().catch(() => 0)) > 0;
  if (!asked && party !== 'Cash Account') {
    await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
    await app.press('Enter', { target: '[formcontrolname="ledgerName"]', note: 'Enter opens Select Party' });
    await app.waitText('Select Party');
    await app.sleep(1.5);
  }
  if (asked || party !== 'Cash Account') {
    if (create) await os.createParty(app, party); else await os.pickParty(app, party);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.sleep(1);
}

/** Type `v` in the grid editor `col` of row `r` and Enter. */
async function typeCell(app: App, r: number, col: string, v: number): Promise<void> {
  const box = `#txt-${col}-${r}`;
  if (!(await vis(app, box))) {
    await app.click(ROWCELL(r, col), { note: `${col} cell of line ${r + 1}` });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: box });
  await app.fill(box, v, { note: `${col} ${v}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.5);
}

/** Quantity of line `r`: 'single' = the item's only unit, 'BOX' = Unit-2 (Unit-1 0), 'PCS' = Unit-1 of a two-unit item (Unit-2 0).
 *  The cells after it (Free, Rate, Disc) keep what the app filled (Enter). */
async function setQty(app: App, r: number, qty: number, unit: 'single' | 'BOX' | 'PCS' = 'single'): Promise<void> {
  if (unit === 'BOX') {
    await typeCell(app, r, 'unitFromEnteredValue', qty);
    await typeCell(app, r, 'unitToEnteredValue', 0);
  } else if (unit === 'PCS') {
    await typeCell(app, r, 'unitFromEnteredValue', 0);
    await typeCell(app, r, 'unitToEnteredValue', qty);
  } else {
    // QA Grocery (Multi Unit Required In Sale = Yes) shows the Unit-1 box; other companies the Qty box
    const u1 = (await app.page.locator('.ag-header-cell[col-id="unitToEnteredValue"]').count().catch(() => 0)) > 0;
    await typeCell(app, r, u1 ? 'unitToEnteredValue' : 'quantity', qty);
  }
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'tock', note: 'Stock alert (when shown): Yes' });
  for (const [col, what] of [['free', 'Free: as the app filled it'], ['salePurchaseRate', 'Rate as offered'], ['discount1', 'Disc 1 % as filled']]) {
    if (await vis(app, `#txt-${col}-${r}:focus`)) {
      await app.press('Enter', { target: `#txt-${col}-${r}`, note: what });
      await app.sleep(1.5);
      await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true, ifText: 'Change Rate', note: "Update Change Rate: Don't Store (when asked)" });
    }
  }
}

/** Line `r`: Space on Product -> Select Item -> `item` -> M.R.P as the item has it -> quantity. */
async function itemLine(app: App, r: number, item: string, qty: number, mrp: number, unit: 'single' | 'BOX' | 'PCS' = 'single'): Promise<void> {
  if (!(await vis(app, `#txt-itemLinkID-${r}`))) {
    await app.click(ROWCELL(r, 'itemLinkID'), { optional: true, unlessText: 'Select Item', note: `Product cell of line ${r + 1}` });
    await app.sleep(1);
  }
  await app.press('Space', { target: `#txt-itemLinkID-${r}`, optional: true, unlessText: 'Select Item', note: `Space: Select Item on line ${r + 1}` });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  if (await os.seen(app, 'Closing Qty.')) {
    await app.press('Enter', { note: 'M.R.P lot window: take the offered lot' });
    await app.sleep(2);
  }
  if (await vis(app, `#txt-batchLinkID-${r}:focus`)) {
    await app.press('Control+a', { target: `#txt-batchLinkID-${r}` });
    await app.fill(`#txt-batchLinkID-${r}`, mrp, { note: `M.R.P ${mrp}` });
    await app.press('Enter', { target: `#txt-batchLinkID-${r}` });
    await app.sleep(1.5);
  }
  await app.assertVisible(`xpath=//div[@row-index="${r}"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line ${r + 1} is ${item}` });
  await setQty(app, r, qty, unit);
}

/** Leave the lines (empty next line, item list closed) so the totals are worked out. */
async function settleLines(app: App): Promise<void> {
  await app.sleep(1.5);
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list of the empty line' });
  await app.sleep(1);
}

interface LineVals { row: number; qty: number; unit1: number; unit2: number; free: number; rate: number; disc: number; amount: number; raw: Record<string, string> }

/** The bill line of `item` (by its Product cell), read cell by cell; throws when the bill has no such line. */
async function lineOf(app: App, item: string): Promise<LineVals> {
  const got = await app.page.evaluate((name) => {
    const rows = [...document.querySelectorAll('[role=row][row-index]')].filter((r) => !r.closest('ngb-modal-window'));
    const text = (c: Element) => {
      const inp = c.querySelector('input') as HTMLInputElement | null;
      return ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
    };
    const hit = rows.find((r) => [...r.querySelectorAll('[col-id="itemLinkID"]')].some((c) => text(c).includes(name)));
    if (!hit) return null;
    const idx = hit.getAttribute('row-index');
    const out: Record<string, string> = {};
    rows.filter((r) => r.getAttribute('row-index') === idx && !r.closest('.ag-floating-bottom')).forEach((r) => r.querySelectorAll('[col-id]').forEach((c) => {
      const id = c.getAttribute('col-id') || '';
      const v = text(c);
      if (v || !(id in out)) out[id] = v;
    }));
    return { idx: Number(idx), out };
  }, item).catch(() => null);
  if (!got) throw new Error(`The bill has no line with ${item}`);
  const o = got.out;
  const n = (k: string) => os.num(o[k]);
  const v: LineVals = {
    row: got.idx, qty: n('quantity') || n('unitToEnteredValue'), unit1: n('unitToEnteredValue'), unit2: n('unitFromEnteredValue'),
    free: n('free'), rate: n('salePurchaseRate'), disc: n('discount1'), amount: n('DisplayAmount'), raw: o,
  };
  await app.note(`Line ${item}: qty ${v.qty} (Unit-2 ${v.unit2}, Unit-1 ${v.unit1}) free ${v.free} rate ${v.rate} disc1 ${v.disc} amount ${v.amount}`);
  return v;
}

/** Product names of every line of the bill (free item lines included). */
async function lineItems(app: App): Promise<string[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('[role=row][row-index] [col-id="itemLinkID"]')]
    .filter((c) => !c.closest('ngb-modal-window'))
    .map((c) => (((c.querySelector('input') as HTMLInputElement | null)?.value) || (c as HTMLElement).innerText || '').trim())
    .filter((t) => t)).catch(() => [] as string[]);
}

/** Invoice Value of the open bill (footer 'Invoice Value : 1,120.00'). */
async function invoiceValue(app: App): Promise<number> {
  const t = await app.page.locator('xpath=(//div[contains(@class,"bill-value-text")])[1]').innerText().catch(() => '');
  const v = os.num(t.replace(/^[^:]*:/, ''));
  await app.note(`Invoice Value ${v}`);
  return v;
}

/** A figure of the footer panels: the div after the div whose text is `label` (as gst/TC_GST_026); null when not shown. */
async function infoValue(app: App, label: string): Promise<number | null> {
  const loc = app.page.locator(`xpath=(//div[normalize-space()="${label}"]/following-sibling::div[1])[1]`);
  if (!(await loc.count().catch(() => 0))) return null;
  return os.num(await loc.innerText().catch(() => ''));
}

/** GST of the open bill: CGST + SGST (+ IGST) of the Tax Info panel; null when none of them is shown. */
async function gstOfBill(app: App): Promise<number | null> {
  const parts = [await infoValue(app, 'CGST'), await infoValue(app, 'SGST'), await infoValue(app, 'IGST')];
  if (parts.every((p) => p === null)) return null;
  const g = round2(parts.reduce<number>((s, p) => s + (p ?? 0), 0));
  await app.note(`GST of the bill ${g} (CGST/SGST/IGST ${parts.join('/')})`);
  return g;
}

// ---------------------------------------------------------------- Load Scheme

const SCH_ROW = (name: string) => `xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="${name}"]]`;
const TICK = (name: string) => `${SCH_ROW(name)}//span[starts-with(@id,"GridApplybtn")]`;

async function loadScheme(app: App): Promise<void> {
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list of the empty line' });
  await app.click('xpath=//button[contains(normalize-space(),"Load Scheme")]', { note: 'Load Scheme' });
  await app.waitText('Applicable Scheme');
  await app.sleep(2);
}

/** In the open Applicable Scheme window: is `name` listed, and does it carry the green tick? */
async function schemeState(app: App, name: string): Promise<{ listed: boolean; tick: boolean }> {
  const listed = (await app.page.locator(SCH_ROW(name)).count().catch(() => 0)) > 0;
  const tick = (await app.page.locator(TICK(name)).count().catch(() => 0)) > 0;
  await app.note(`Applicable Scheme: ${name} listed ${listed}, green tick ${tick}`);
  return { listed, tick };
}

/** Click the green Action (check) button of `name`; the window is closed after it. */
async function applyScheme(app: App, name: string): Promise<void> {
  await app.click(TICK(name), { insideModal: true, note: `Green Action button of ${name}` });
  await app.sleep(3);
  await closeSchemeWindow(app);
}

async function closeSchemeWindow(app: App): Promise<void> {
  if (/Applicable Scheme/.test(await windowsText(app))) {
    await app.press('Escape', { note: 'Close the Applicable Scheme window' });
    await app.sleep(1.5);
  }
}

/** F10 the open bill (Mode Of Payment: SAVE with what it shows); returns the Bill No. and the toasts. Ends on the dashboard. */
async function saveBill(app: App): Promise<{ no: string; said: string }> {
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list of the empty line' });
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  const toasts = os.watchToasts(app);
  const done = async () => /Saved Successfully|Updated Successfully/i.test(await toasts());
  for (let i = 0; i < 3 && !app.failed; i++) {
    if ((await done()) || (await app.page.locator(`${MODAL}:visible`).count().catch(() => 0))) break;
    await app.press('F10', { note: 'F10 / End: save' });
    await app.sleep(3);
  }
  if (/Mode Of Payment/i.test(await windowsText(app))) {
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE' });
  }
  for (let t = 0; t < 20 && !app.failed && !(await done()); t++) await app.page.waitForTimeout(500);
  const said = await toasts();
  await app.note(`Save of bill ${no}: ${said || '(no toast read)'}`);
  await os.home(app);   // closes the print window ('Select Format') and the next empty bill
  return { no, said };
}
// ---------------------------------------------------------------- end of the local steps
const COMPANY = 'QA Grocery';
const AGENCY = 'QA_Agency';

const pad2 = (n: number) => String(n).padStart(2, '0');
/** 'hh:mm am' of now + `min` minutes (the applicability row's time format as the sheet writes it; TODO live). */
function clock(min: number): string {
  const d = new Date(Date.now() + min * 60000);
  const h = d.getHours();
  return `${pad2(h % 12 === 0 ? 12 : h % 12)}:${pad2(d.getMinutes())} ${h < 12 ? 'am' : 'pm'}`;
}

test('Happy-hour scheme applies only inside its time window',
  { tag: ['@TC_GRBI_357', '@p2', '@sales', '@schemes', '@boundary'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_357', createsData: true });
  const unblock = await blockMessages(app);   // no real WhatsApp / SMS / e-mail from this test
  const party = os.freshName('QA_Party_GRBI_357');
  const milk = os.freshName('QA_Milk_GRBI_357');
  const RATE = 27, QTY = 2, PCT = 5;
  const spec: SchemeSpec = { name: os.freshName('QA_Sch_GRBI_357'), type: 'Item - Free/Discount', criteria: 'Item',
    fromTime: clock(-60), toTime: clock(60), slabs: [{ basis: '>=', from: 1, offer: '(Same) Discount %', value: PCT }] };
  let bill = '';
  try {
    await test.step('1. Log in and open the company QA Grocery', async () => {
      const h = new Date().getHours();
      if (h < 2 || h >= 23) throw new Error('TC_GRBI_357 needs a run between 02:00 and 23:00: the time window must not cross midnight');
      await app.useCompany(COMPANY);
      await schemeSettings(app);
      await createItem(app, { name: milk, rate: RATE, agency: AGENCY });
    });

    await test.step('2. Open Master > Sales Promotions (the \'Scheme Management\' list opens)', async () => {
      await openSchemes(app);
    });

    await test.step("3. Press F2 (Create): the 'Create Scheme' window opens", async () => {
      await app.press('F2', { note: 'Create/F2: new scheme' });
      await app.waitText('Create Scheme');
      await app.sleep(2);
    });

    await test.step("4. Scheme Name: type 'Morning Milk 5%'", async () => {
      await app.fill('#txtSchemeName', spec.name, { note: `Scheme Name ${spec.name}` });
    });

    await test.step("5. Scheme Type: select 'Item - Free/Discount'", async () => {
      await app.select('#ddlSchemeType', spec.type);
      await app.sleep(1);
    });

    await test.step("6. Criteria: select 'Item'", async () => {
      await app.select('#ddlSelectionCriteria', 'Item');
    });

    await test.step('7. Applicability row: From Date = today, To Date = today, From Time 07:00 am, To Time 10:00 am, Days: All (Enter after each cell)', async () => {
      await applicability(app, spec);
    });

    await test.step("8. Click Go to Grid: the 'Scheme Item-Wise' list opens", async () => {
      await app.click('xpath=//button[normalize-space()="Go to Grid"]', { note: 'Go to Grid' });
      await app.waitText('Scheme Item-Wise');
      await app.sleep(1.5);
    });

    await test.step("9. Tick 'Amul Taaza 500ml'", async () => {
      await tickInGrid(app, milk);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Ok"]', { insideModal: true, note: 'Ok' });
      await app.sleep(2);
    });

    await test.step('10. Basis: >=; From Qty: 1', async () => {
      await slabSet(app, 0, await colOf(app, /^Basis/i, 'basis'), '>=', 'select');
      await slabSet(app, 0, await colOf(app, /^From\s*(Qty|Quantity)/i, 'fromquantity'), 1, 'text');
    });

    await test.step('11. Offer: (Same) Discount %; value 5', async () => {
      await slabSet(app, 0, await colOf(app, /^Offer\s*Type/i, 'offertype'), '(Same) Discount %', 'select');
      await slabSet(app, 0, await colOf(app, /^(Value|Offer\s*Value|Free\s*Qty|Discount|Amount)$/i, 'freequantity'), PCT, 'text');
      await app.click('xpath=//ngb-modal-window[contains(.,"Scheme Item-Wise") or contains(.,"Total no of items")]//button[normalize-space()="Close" or normalize-space()="Esc Close"]', { optional: true, insideModal: true, note: 'Close the item window of the next line' });
    });

    await test.step('12. Press F10 to save the scheme; it is listed as Active in Scheme Management', async () => {
      await app.screenshot(`${spec.name}_form`);
      await saveScheme(app, spec.name);
    });

    await test.step('13. Between 07:00 and 10:00:', async () => {
      await app.note(`Inside the window: the scheme runs ${spec.fromTime} - ${spec.toTime} (around now)`);
    });

    await test.step('14-15. Press Alt+N (or Sale > Bill > Create) to open a new Sale Bill; close the Set Transaction Preferences popup if shown; Party: select QA_Party_Debtor and press Enter (cursor moves to the first Product cell)', async () => {
      await newBill(app, party, true);
    });

    await test.step("16. Product: press Space, pick 'Amul Taaza 500ml', Enter; Qty: type 2, Enter (move through Free / Rate to the next line)", async () => {
      await itemLine(app, 0, milk, QTY, RATE);
      await settleLines(app);
    });

    await test.step("17. Click Load Scheme: the 'Applicable Scheme' window lists the scheme; the green tick shows the applied scheme; click Apply / close", async () => {
      await loadScheme(app);
      guard(app);
      const st = await schemeState(app, spec.name);
      expect(st.listed && st.tick, 'Inside the window: Load Scheme lists the scheme with the green tick').toBe(true);
      await applyScheme(app, spec.name);
    });

    await test.step('18. Read Disc %; F10 save; Esc', async () => {
      guard(app);
      const l = await lineOf(app, milk);
      expect.soft(l.disc, 'Inside the window: Disc % = 5').toBe(PCT);
      expect.soft(l.amount, 'Inside the window: amount = 54.00 - 5% = 51.30').toBe(round2(QTY * RATE * (1 - PCT / 100)));
      const r = await saveBill(app);
      bill = r.no;
      guard(app);
      expect(r.said, 'the bill is saved').toMatch(/Sale Bill Saved Successfully/i);
    });

    await test.step('19. After 10:00 (e.g. 10:05) create another bill with the same item, click Load Scheme and read Disc %', async () => {
      // the window is moved to end before now (see the QUESTION at the top)
      await editScheme(app, spec.name);
      await applicability(app, { ...spec, fromTime: clock(-120), toTime: clock(-30) });
      await saveScheme(app, spec.name);
      await newBill(app, party);
      await itemLine(app, 0, milk, QTY, RATE);
      await settleLines(app);
      await loadScheme(app);
      guard(app);
      const st = await schemeState(app, spec.name);
      expect.soft(st.listed, 'After the window: the scheme is not listed').toBe(false);
      expect.soft(st.tick, 'After the window: no green tick').toBe(false);
      await closeSchemeWindow(app);
      const l = await lineOf(app, milk);
      expect.soft(l.disc, 'After the window: Disc % = 0').toBe(0);
      expect(l.amount, 'After the window: amount 54.00').toBe(QTY * RATE);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (bill) await os.deleteBill(app, bill);
      await deleteScheme(app, spec.name);
    });
    await unblock();
  }
});
