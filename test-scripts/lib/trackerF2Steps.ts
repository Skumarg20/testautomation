/**
 * Steps of tracker fix agent F2 (30-Dec-2026): Priyanka Dixit's tracker cases TC_CHEM_134, TC_CHEM_136, TC_CHEM_137,
 * TC_CHEM_143, TC_CHEM_140, TC_MSTR_153 (SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team').
 *
 * Shared cause of the four 'item saved' failures of the baseline run (runs/base, 30-Dec-2026): the item form's F10 KEY,
 * pressed while the cursor is in the Salt box, opens the 'Select Salt' list instead of saving (screenshots
 * runs/base/anuj/TC_CHEM_134-1 .../fail_step_78, ajay/TC_CHEM_143-1 .../fail_step_87: the Select Salt window over the
 * form, nothing saved). In a chemist company the Salt box comes right after Company, so after the agency is taken the
 * cursor is in it even for an item without a salt (TC_CHEM_143). The form's own 'F10 Save' button saves (the passed
 * item creation of TC_MSTR_153 in QA GST Chemist clicks it), so the item is saved with that button.
 *
 * Item master keys of the specs (live in runs/base: Product, Unit 1st typed + Enter, HSN Space + Enter, Tax Category
 * Space + Enter, Company Space -> 'Select Agency' -> Enter) and helpers of agent M8 (lib/trackerM8Steps: toasts, item
 * list, removeItem, deleteSalt, leaveItemForm) are reused; that file is not changed here.
 */
import { expect } from '@playwright/test';
import type { App } from './app';
import * as os from './outstandingSteps';
import * as m8 from './trackerM8Steps';

export const M = 'ngb-modal-window';
const xq = m8.xq;
/** The item form's footer 'F10 Save' button (as the passed item creation of masters/TC_MSTR_153). */
const SAVE_BTN = 'xpath=//button[contains(normalize-space(.),"Save")][not(ancestor::ngb-modal-window)] >> visible=true >> nth=0';
const saltWindow = (app: App) => app.page.locator(M).filter({ visible: true }).filter({ hasText: 'Select Salt' });

/** ddHHmmss of now. */
export const stamp = m8.stamp;

/** HHmmss of now (short, for batch names: the purchase invoice is 'QA-DATA-' + batch, cut at 16 characters). */
export function hms(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

// ------------------------------------------------------------------------------------------------ salt master

/** Master > Inventory Master > Salt ('Salt List'), `search` typed in its box. */
export async function saltList(app: App, search = ''): Promise<void> {
  // already on the Salt List with no window or salt form open: stay (opening the screen takes 20-50 s on a slow day)
  const onList = await app.page.evaluate(() => {
    const vis = (e: Element | null) => !!e && !!(e as HTMLElement).offsetParent;
    if (document.querySelector('ngb-modal-window')) return false;
    if (vis(document.querySelector('#txtSaltName'))) return false;
    return [...document.querySelectorAll('h1,h2,h3,h4,h5,span,div.title,.page-title')].some((e) => vis(e) && (e as HTMLElement).innerText.trim() === 'Salt List');
  }).catch(() => false);
  if (!onList) {
    await os.home(app);
    await app.openScreen('salt');
    await app.waitText('Salt List');
    await app.sleep(2);
  }
  if (search) {
    await app.fill('#SearchBox', search, { note: `Search ${search}` });
    await app.sleep(3);
  }
}

export const saltRow = (name: string) => `xpath=//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id="name"][normalize-space()=${xq(name)}]]`;

/** Salt List -> Create/F2 -> Salt Name -> Save: 'Record Saved Successfully' and the salt listed. */
export async function createSalt(app: App, name: string): Promise<void> {
  await saltList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Salt');
  await app.sleep(2);
  await app.fill('#txtSaltName', name, { note: `Salt Name ${name}` });
  const mark = await m8.toastMark(app);
  await app.click('#btn-Save', { insideModal: true, note: 'F10 Save' });
  let said = '';
  for (let t = 0; t < 16 && !app.failed && !/saved successfully/i.test(said); t++) {
    await app.page.waitForTimeout(500);
    said = await m8.toastsSince(app, mark);
  }
  await app.note(`TEST DATA: salt ${name}: ${said || '(no message read)'}`);
  await app.click('#btn-Close', { optional: true, insideModal: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await saltList(app, name);
  const n = await app.page.locator(saltRow(name)).count().catch(() => 0);
  if (!app.failed) expect(n, `TEST DATA: salt ${name} is saved and listed`).toBe(1);
}

/** Salt List: the salt's Modify (pencil) -> 'Modify Salt'; More Info (#purpose) ticked when its boxes are hidden. */
export async function modifySalt(app: App, name: string): Promise<void> {
  await saltList(app, name);
  await app.click(saltRow(name), { note: `Select ${name}` });
  await app.click(`${saltRow(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Modify ${name}` });
  await app.waitText('Modify Salt');
  await app.sleep(2);
  await moreInfo(app);
}

/** Tick 'More Info' (#purpose) on the open salt form when it is not ticked (the drug flags and Maximum Rate are under it). */
export async function moreInfo(app: App): Promise<void> {
  const box = app.page.locator('#purpose').first();
  if ((await box.count().catch(() => 0)) && !(await box.isChecked().catch(() => false))) {
    await app.click('#purpose', { note: 'More Info' });
    await app.sleep(1.5);
  }
}

/** Selector of the open salt form's <select> captioned `caption` (formcontrolname first, else the label next to it). */
export async function saltSelect(app: App, caption: string, control: string): Promise<string> {
  const sel = await app.page.evaluate(([cap, fc]) => {
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
    const all = [...document.querySelectorAll('ngb-modal-window select, select')].filter(vis) as HTMLSelectElement[];
    const el = all.find((e) => (e.getAttribute('formcontrolname') || '').toLowerCase() === fc.toLowerCase())
      ?? all.find((e) => {
        const l = e.id ? document.querySelector(`label[for="${e.id}"]`) : null;
        const near = (e.closest('.form-group, [class*="col-"]') as HTMLElement | null)?.innerText || '';
        return new RegExp(`^\\s*${cap}`, 'i').test(l ? (l as HTMLElement).innerText : near);
      });
    if (!el) return '';
    return el.id ? `select#${el.id}` : `select[formcontrolname="${el.getAttribute('formcontrolname')}"]`;
  }, [caption, control] as [string, string]).catch(() => '');
  await app.note(`Salt form '${caption}' box: ${sel || '(not found)'}`);
  if (!sel && !app.failed) throw new Error(`No '${caption}' box on the salt form (after More Info)`);
  return sel;
}

/** F10 on the open salt form (Save / Update); returns the toasts; the window is closed when it stays open. */
export async function saveSaltForm(app: App, what: string): Promise<string> {
  const mark = await m8.toastMark(app);
  await app.press('F10', { note: `F10 ${what}` });
  let said = '';
  for (let t = 0; t < 16 && !app.failed && !/successfully/i.test(said); t++) {
    await app.page.waitForTimeout(500);
    said = await m8.toastsSince(app, mark);
  }
  await app.note(`${what}: ${said || '(no message read)'}`);
  if (await app.page.locator('#txtSaltName:visible').count().catch(() => 0)) {
    await app.click('#btn-Close', { optional: true, insideModal: true, note: 'Close the salt window' });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
  return said;
}

/** Clean-up: delete salt `name` (made by this run) when listed. */
export async function deleteSalt(app: App, name: string): Promise<void> {
  await saltList(app, name);
  for (let i = 0; i < 2 && (await app.page.locator(saltRow(name)).count().catch(() => 0)); i++) {
    const mark = await m8.toastMark(app);
    await app.click(saltRow(name), { optional: true });
    await app.click(`${saltRow(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete salt ${name}` });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    await app.note(`Salt ${name} delete: ${(await m8.toastsSince(app, mark)) || '(no message)'}`);
    await saltList(app, name);
  }
}

// ------------------------------------------------------------------------------------------------ item master

/** Item List (Alt+I) -> Create/F2: an empty 'Create Item'. */
export async function openCreateItem(app: App): Promise<void> {
  await m8.itemList(app);
  await m8.createForm(app);
}

/** Product, Unit 1st PCS, HSN/SAC (first of the list), Tax Category (first), Company `agency` (default Others). */
export async function mandatoryFields(app: App, product: string, agency = 'Others'): Promise<void> {
  // the specs' own keys (masters/TC_CHEM_124, live 11-Dec-2026; reached the Salt box in runs/base, 30-Dec-2026)
  await app.fill('#txtProduct', product, { note: `Product ${product}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const ch of 'PCS') await app.press(ch);
  await app.sleep(2);
  await app.press('Enter', { note: 'Take PCS' });
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space', { note: 'Select Agency' });
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  if (agency !== 'Others') {
    await app.fill(`xpath=(//${M}//input[@id="SearchBox" or contains(@placeholder,"Search")])[last()]`, agency, { insideModal: true, note: `Search ${agency}` });
    await app.sleep(2.5);
    await app.click(`xpath=//${M}//div[@role="gridcell"][normalize-space()=${xq(agency)}]`, { insideModal: true, note: `Company ${agency}` });
    await app.sleep(1);
  }
  if (await app.page.locator(M).filter({ visible: true }).filter({ hasText: 'Select Agency' }).count().catch(() => 0)) {
    await app.press('Enter', { note: `Take ${agency}` });
  }
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', agency);
}

/**
 * Salt box (input#salt) = `salt`: Space opens 'Select Salt', the salt is searched and its row clicked (the click takes
 * it and closes the window - runs/base); Ok when the window is still open. The box must show the salt.
 */
export async function pickSalt(app: App, salt: string): Promise<void> {
  await app.click('input#salt', { note: 'Salt box' });
  await app.press('Space', { note: 'Space: Select Salt' });
  await app.waitText('Select Salt');
  await app.sleep(1.5);
  await app.fill(`xpath=(//${M}//input[@id="SearchBox" or contains(@placeholder,"Search")])[last()]`, salt, { insideModal: true, note: `Search ${salt}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//${M}//div[@role="gridcell"][normalize-space()=${xq(salt)}])[1]`, { insideModal: true, note: `Salt ${salt}` });
  await app.sleep(1.5);
  if (await saltWindow(app).count().catch(() => 0)) {
    await app.click(`xpath=(//${M}[.//*[normalize-space()="Select Salt"]]//button[normalize-space()="Ok"])[last()]`, { insideModal: true, note: 'Ok (the row was only highlighted)' });
    await app.sleep(1.5);
  }
  await app.assertValue('input#salt', salt, { note: `Salt = ${salt}` });
}

/**
 * Save the open Create Item form with its 'F10 Save' button: the opening question 'Do you want to add item Opening'
 * must come (= saved); it is answered No. Returns the toasts seen.
 */
export async function saveItem(app: App, name: string, salt = ''): Promise<string> {
  if (app.failed) return '';
  // a 'Select Salt' window left open would cover the button. Its Close clears the item's salt (createitem
  // typeHeadChange: no result -> SelectedSalt(null)), so with a salt the salt's row is taken again; without one, Close
  if (await saltWindow(app).count().catch(() => 0)) {
    if (salt) {
      await app.note(`Select Salt is open again before the save: ${salt} taken again`);
      await app.click(`xpath=(//${M}//div[@role="gridcell"][normalize-space()=${xq(salt)}])[1]`, { insideModal: true, note: `Salt ${salt}` });
      await app.sleep(1.5);
      if (await saltWindow(app).count().catch(() => 0)) {
        await app.click(`xpath=(//${M}[.//*[normalize-space()="Select Salt"]]//button[normalize-space()="Ok"])[last()]`, { insideModal: true, note: 'Ok' });
        await app.sleep(1.5);
      }
    } else {
      await app.note('Select Salt is open before the save (the item has no salt): its Close button');
      await app.click(`xpath=(//${M}[.//*[normalize-space()="Select Salt"]]//button[contains(normalize-space(),"Close")])[last()]`, { insideModal: true });
      await app.sleep(1.5);
    }
  }
  if (salt) await app.assertValue('input#salt', salt, { note: `Salt still ${salt} before the save` });
  const mark = await m8.toastMark(app);
  await app.click(SAVE_BTN, { note: "Item form 'F10 Save' button (the F10 key in the Salt box opens 'Select Salt' instead)" });
  const asked = await m8.seenWithin(app, 'Do you want to add item Opening', 15000);
  let said = await m8.toastsSince(app, mark);
  if (!asked) {
    await app.note(`Item ${name} NOT saved: toasts ${said || '(none)'}; field messages ${(await m8.fieldErrors(app)) || '(none)'}; windows ${((await m8.windowsText(app)) || '(none)').slice(0, 250)}`);
    await app.screenshot(`item_not_saved_${name.slice(-8)}`);
  }
  if (!app.failed) expect(asked, `${name} is saved (opening stock question shown)`).toBe(true);
  for (let t = 0; t < 10 && asked && !/saved successfully/i.test(said); t++) {
    await app.page.waitForTimeout(500);
    said = await m8.toastsSince(app, mark);
  }
  await app.note(`Item ${name} saved: ${said || '(toast not read)'}`);
  await app.click('#btnNo', { insideModal: true, note: 'Opening stock: No' });
  await app.sleep(2);
  return said;
}

/** Create Item `name` (mandatory fields, Company `agency`) with Salt = `salt` (none when ''); saved with the button. */
export async function createItem(app: App, name: string, salt = '', agency = 'Others'): Promise<void> {
  await openCreateItem(app);
  await mandatoryFields(app, name, agency);
  if (salt) await pickSalt(app, salt);
  await saveItem(app, name, salt);
  await os.home(app);
}

/** Item List: the salt shown for `item` (column headed Salt), read from the list row. */
export async function itemSalt(app: App, item: string): Promise<string> {
  await m8.itemList(app, item);
  return (await m8.listCells(app, item, '^Salt')).join(' | ');
}

/** Clean-up: leave any open item form, then delete each item (made by this run) that is listed. */
export async function removeItems(app: App, names: string[]): Promise<void> {
  await m8.leaveItemForm(app);
  for (const n of names) await m8.removeItem(app, n);
}

// ------------------------------------------------------------------------------------------------ sale bill

/**
 * In the open 'Select Party' window: take `party` when the company has it, else create it once (Create/F2, a new
 * Bill-By-Bill debtor - outstandingSteps.createParty) and take it. The party box must show it.
 */
export async function ensureParty(app: App, party: string): Promise<void> {
  await app.fill(`xpath=//${M}//input[@id="SearchBox"]`, party, { insideModal: true, note: `Search ${party}` });
  await app.sleep(2.5);
  const cell = `xpath=(//${M}//div[@role="gridcell"][normalize-space()=${xq(party)}])[1]`;
  const there = await app.page.locator(cell).waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false);
  if (there) {
    await app.click(cell, { insideModal: true, note: `Party ${party}` });
    await app.press('Enter', { note: `Take ${party}` });
    await app.sleep(3);
  } else {
    await app.note(`TEST DATA: party ${party} is not in this company: created (Create/F2 in Select Party)`);
    await os.createParty(app, party);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
}

/**
 * Sale > Bill > Create (Alt+N) with party `party` (made when missing). Not outstandingSteps.newSaleBill: that one first
 * makes sure of QA_Item_Exempt (its own cases' item), which these cases do not use.
 */
export async function saleBill(app: App, party: string): Promise<void> {
  // live 30-Dec-2026 (F2_5, QA Chemist on login ajay): the new bill opened on 'Cash Account' with no 'Select Party' window,
  // and Space in the Party Name box did not open it either: the company does not ask for the party. As
  // invoiceTemplateSteps.groceryBill (FE_IT_021, QA Grocery): 'Ask Party in Retail Billing' = Ask (put back by the fixture)
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
  // still no window: the Party Name box is opened with Space, as a chemist bill's own 'pick the party again' (TC_MSTR_153)
  const asked = await app.page.getByText('Select Party').first().waitFor({ state: 'visible', timeout: 20000 }).then(() => true, () => false);
  if (!asked && !app.failed) {
    const now = await app.page.locator('[formcontrolname="ledgerName"]').first().inputValue().catch(() => '');
    await app.note(`the new bill opened without 'Select Party' (Party Name '${now}'): the Party Name box is opened with Space`);
    await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name box' });
    await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Space: Select Party' });
    await app.waitText('Select Party');
  }
  await app.sleep(2);
  await ensureParty(app, party);
}

/** Product names on the grid lines of the open bill. */
export async function gridItems(app: App): Promise<string[]> {
  return (await app.page.locator('xpath=//div[@row-index][not(ancestor::ngb-modal-window)]//div[@col-id="itemLinkID"]').allInnerTexts().catch(() => [] as string[]))
    .map((t) => t.trim()).filter(Boolean);
}

/**
 * Line 1 Product of the open sale bill: 'Select Item' (opened by the app after the party, else Space on the Product
 * cell - outstandingReportSteps.chemistItemSale, live 18-Dec-2026), search `item`, its row, Enter. Then waits up to 10 s
 * for what the app says: a prohibited / banned alert (window or toast) or the batch window ('Closing Qty.'). Returns
 * the toasts and window texts seen.
 */
export async function offerItem(app: App, item: string): Promise<string> {
  const mark = await m8.toastMark(app);
  // live 30-Dec-2026 (F2_5): the global toast record (lib/js.ts TOAST_JS) keeps a notifier toast only when its text has
  // a word like saved / error / cannot - "Item Prohibited from Salt!" has none, so it was never read and the item
  // looked untouched (Select Item stays open after a refusal). The notifier toasts are read directly, as
  // outstandingSteps.watchToasts does for trackerF1 / TC_MSTR_035 (live: "Item Prohibited !")
  const notes = os.watchToasts(app);
  if (!(await m8.visibleText(app, 'Total no of items')) && !(await app.page.locator('input#searchItems:visible').count().catch(() => 0))) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Line 1: Product cell' });
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open Select Item' });
    await app.sleep(1.5);
    if (!(await app.page.locator('input#searchItems:visible').count().catch(() => 0))) {
      await app.press('Enter', { target: '#txt-itemLinkID-0', optional: true, note: 'Open Select Item (Enter)' });
    }
  }
  await app.assertVisible('input#searchItems', { note: "'Select Item' is open" });
  await app.sleep(1);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  // live 30-Dec-2026 (F2_5, both chemist companies): a click on the item's ROW (its middle: the Packing cell) then Enter
  // took nothing - no alert, no batch window, the Select Item window stayed open on the item for 49 s. The item's
  // Description cell is clicked instead, as trackerF1 / TC_MSTR_035 (live: "Item Prohibited !") and outstandingSteps do
  await app.click(`xpath=//${M}//div[@role="gridcell"][normalize-space()=${xq(item)}]`, { insideModal: true, note: `Row ${item} (Description cell)` });
  await app.press('Enter', { note: `Enter: take ${item}` });
  // the answer: an alert / toast or the batch window ('Closing Qty.'), awaited up to 45 s (the Enter itself took 17.7 s
  // on a slow evening)
  const answered = (x: string) => /prohibit|banned/i.test(x) || /Closing Qty\./.test(x);
  const pickerOpen = async () => (await app.page.locator(`xpath=//${M}//input[@id="searchItems"]`).filter({ visible: true }).count().catch(() => 0)) > 0;
  let said = '';
  let again = false;
  const t0 = Date.now();
  for (let t = 0; t < 90 && !app.failed; t++) {
    await app.page.waitForTimeout(500);
    said = `${await notes()} | ${await m8.toastsSince(app, mark)} || ${await m8.windowsText(app)}`.replace(/\s+/g, ' ');
    if (answered(said)) break;
    if (!(await pickerOpen())) {
      // the window closed: a late toast is read once more
      await app.page.waitForTimeout(1500);
      said = `${await notes()} | ${await m8.toastsSince(app, mark)} || ${await m8.windowsText(app)}`.replace(/\s+/g, ' ');
      break;
    }
    // still nothing after 12 s and the window still open: Enter once more with the cursor in its search box (the list
    // is filtered to the item), as TC_MSTR_153 takes its item
    if (t === 24 && !again) {
      again = true;
      await app.note(`${item}: no answer 12 s after Enter on the row, Select Item still open: Enter in its search box`);
      await app.press('Enter', { target: 'input#searchItems', note: `Enter (search box): take ${item}` });
    }
  }
  const line1 = await app.page.locator(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,${xq(item)})]`).count().catch(() => 0);
  await app.note(`${item}: the app said (after ${Math.round((Date.now() - t0) / 1000)} s): ${said.slice(0, 400)}; Select Item open ${await pickerOpen()}; line 1 is the item ${line1 > 0}`);
  return said;
}

/** The batch window is open: take the highlighted batch (Enter); quantity `qty` on line 1. */
export async function takeBatch(app: App, qty: number): Promise<void> {
  // live 31-Dec-2026 (F2_5, QA GST Chemist): an item with one batch went straight onto line 1 with no batch window
  // (as crSheet2Steps.itemLine: the batch is taken only when its window is shown)
  if (await os.seen(app, 'Closing Qty.')) {
    await app.press('Enter', { note: 'Take the batch' });
    await app.sleep(1.5);
  } else {
    await app.note('no batch window: the item went straight onto the line');
  }
  const qtyBox = (await app.page.locator('#txt-unitToEnteredValue-0:visible').count().catch(() => 0)) ? '#txt-unitToEnteredValue-0' : '#txt-quantity-0';
  await app.press('Control+a', { target: qtyBox });
  await app.fill(qtyBox, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: qtyBox });
  await app.sleep(1.5);
}

// ------------------------------------------------------------------------------------------------ purchase (stock)

/** Clean-up: delete purchase bill `inv` (our own test data) from the Purchase list. */
export async function deletePurchase(app: App, inv: string): Promise<void> {
  await m8.deletePurchase(app, inv);
}

/** buyBatch's invoice number for `batch` (lib/testData.buyBatch: 'QA-DATA-' + batch, cut at 16). */
export const batchInvoice = (batch: string) => `QA-DATA-${batch}`.slice(0, 16);
