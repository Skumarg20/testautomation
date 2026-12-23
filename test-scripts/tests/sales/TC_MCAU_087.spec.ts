// TC_MCAU_087: Serial picked on a sale challan travels to the bill on conversion; stock moves only once   (P2)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word).
// Test data the script makes itself: the Serial No Wise group 'Mobile Setup' when the company has none; a NEW serial item per
// run (QA_SamA15_<time>, group Mobile Setup, Numbering Manual, rate 15000) instead of 'Samsung A15 8/128'; serial SN1 (a
// fresh number) bought with a purchase bill from QA_Supplier_Reg (created when missing); customer QA_Party_Debtor.
// Settings: Parameters wise Inventory = Yes; Sale Challan = Yes (the challan screen); both put back by the fixture.
// QUESTION (sheet ref UNVERIFIED): whether the challan opens the serial window. The script expects it (it must pick SN1);
// when no window opens, the step fails and the note says so.
// Data notes: company QA Mobile Trade (the sheet's repeat in QA Computer Hardware is the same script with COMPANY changed).
// Stock is read from the Item List (lib/testData.itemStock). WhatsApp / SMS / e-mail requests are blocked.
// Destructive: saves a challan and a bill (deleted at the end: bill, challan, purchase bill, item), maybe the group.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import { pickOrCreateSupplier, itemStock } from '../../lib/testData';

const COMPANY = 'QA Mobile Trade';
const PENDING = /Pending Challans/i;

// ------------------------------------------------------------------ local steps of this spec (no lib file is changed)
// Used from passed / proven code: os.home, os.pickParty, os.createParty, os.saveBill, os.deleteBill (FE_OS_*);
// purchaseSteps newPurchaseBill / billHeader / pickItemAt / cellAt / savePurchaseBill / leaveBill / deleteBill and
// testData.pickOrCreateSupplier (purchase specs, 11-15 Dec-2026); Create Item fields as testData.ensureItem.
// TODO live (written from not-run specs): Multi Group (masters/TC_MCAU_016: #txtGroupname, #txtserialwise,
// #txtparamname, #parammethod, 'Save Parameter'), the item's Groups box #Groupname and Numbering (TC_MCAU_041), the
// purchase serial window 'Generate Auto Item Serial Numbers' (purchase/TC_MCAU_050) and the sale window 'Selected
// Product Parameters' (its rows, tick and Save).
const M = 'ngb-modal-window';
const LAST = 'xpath=(//ngb-modal-window)[last()]';
const GROUP = 'Mobile Setup';
const SUPPLIER = 'QA_Supplier_Reg';
const PARTY = 'QA_Party_Debtor';
const SEND = /whatsapp|sendsms|send-sms|smssend|sendmail|send-mail|sendemail|emailsend/i;
const blockSend = (r: import('@playwright/test').Route) => r.abort();

interface Serial { sn: string; mrp: number; prate: number; sale: number }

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
  return (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ');
}

/** Side-menu search (TC_MCAU_016): hover the menu, type, click the full menu path. */
async function menu(app: App, search: string, path: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(1.5);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true, note: path });
  await app.sleep(3);
}

/** The Serial No Wise group 'Mobile Setup' (titles IMEI Number, Model Name; Sale Warranty 12): created when missing. */
async function ensureGroup(app: App): Promise<void> {
  await menu(app, 'Multi Group', 'Master / Inventory Master / Multi Group');
  await app.waitText('Multi Group');
  await app.fill('input[placeholder="Search here.."]', GROUP, { optional: true, note: `Search ${GROUP}` });
  await app.sleep(2.5);
  if (app.failed || (await app.page.locator(`xpath=//div[@role="row"]//div[normalize-space()="${GROUP}"]`).count())) {
    await app.note(`TEST DATA: group ${GROUP} is there`);
    await os.home(app);
    return;
  }
  await app.note(`TEST DATA: group ${GROUP} is missing in this company: creating it`);
  await app.press('F2', { note: 'Create Multi Group' });
  await app.fill('#txtGroupname', GROUP, { note: `Group Name ${GROUP}` });
  await app.click('#txtserialwise', { note: 'Serial No. Wise' });
  await app.sleep(1.5);
  for (const title of ['IMEI Number', 'Model Name']) {
    await app.fill('#txtparamname', title, { note: `Title ${title}` });
    await app.select('#parammethod', 'Manual');
    // QUESTION: the sheet needs IMEI as a 'Unique value' parameter; the control for it is not known (TODO live)
    await app.clickText('Save Parameter');
    await app.click('#btnOk', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
  await app.fill('xpath=//label[contains(normalize-space(),"Sale Warranty Period")]/following::input[1]', '12', { note: 'Sale Warranty Period 12' });
  await app.press('F10', { note: 'Save the group' });
  await app.waitText('Record Saved Successfully');
  await os.home(app);
}

/** Master > Item > Create: a serial item linked to 'Mobile Setup' with Numbering Manual; Sale Rate = rate, M.R.P = mrp. */
async function createSerialItem(app: App, name: string, rate: number, mrp = rate): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit', { note: 'Unit 1st' });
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
  await app.click('#txtcompName', { note: 'Company (agency)' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  await app.click('#Groupname', { note: 'Groups' });
  await app.press('Space', { note: 'Spacebar opens Groups' });
  await app.waitText('Groups');
  await app.sleep(1.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${GROUP}"]`, { insideModal: true, note: `Pick ${GROUP}` });
  await app.press('Enter', { optional: true });
  await app.sleep(1.5);
  await app.assertValue('#Groupname', GROUP);
  await app.select('xpath=//label[contains(normalize-space(.),"Numbering")]/following::select[1]', 'Manual', { note: 'Numbering Manual' });
  await app.fill('#txtmrp', mrp, { optional: true, note: `M.R.P ${mrp} (a sale rate above M.R.P is refused)` });
  await app.fill('#txtratea', rate, { note: `Sale Rate ${rate} (item master rate)` });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Purchase > Bill from QA_Supplier_Reg: one line of Qty 1 per serial; the serial window's 'Generate Auto Item Serial
 *  Numbers' gets the serial, M.R.P, purchase and sale rate of that serial. Saved. */
async function buySerials(app: App, inv: string, item: string, serials: Serial[]): Promise<void> {
  await pur.newPurchaseBill(app);
  await pickOrCreateSupplier(app, SUPPLIER);
  await pur.billHeader(app, inv);
  for (const [i, s] of serials.entries()) {
    await pur.pickItemAt(app, i, item);
    await pur.cellAt(app, i, 'quantity', 1);
    await until(app, async () => /Serial/i.test(await windows(app)), 8000);
    await app.clickText('Generate Auto Item Serial Numbers', { insideModal: true });
    await app.waitText('Starting Serial');
    await app.fill(`${LAST}//input[contains(@id,"tart") or contains(@placeholder,"Serial")][1]`, s.sn, { insideModal: true, note: `Serial ${s.sn}` });
    await app.fill(`${LAST}//input[contains(translate(@id,"MRP","mrp"),"mrp")][1]`, s.mrp, { insideModal: true, note: `M.R.P ${s.mrp}` });
    await app.fill(`${LAST}//input[contains(@id,"urchase") or contains(translate(@id,"PR","pr"),"prate")][1]`, s.prate, { insideModal: true, note: `P.Rate ${s.prate}` });
    await app.fill(`${LAST}//input[contains(translate(@id,"S","s"),"salerate")][1]`, s.sale, { insideModal: true, note: `Sale Rate ${s.sale}` });
    await app.click(`${LAST}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Save (generate window)' });
    await app.assertVisible(`xpath=//ngb-modal-window//div[@role="row"][contains(.,"${s.sn}")]`, { note: `row ${s.sn} in the serial window` });
    await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: 'Save the serial window' });
    await app.sleep(2);
    await app.press('Enter', { target: `#txt-salePurchaseRate-${i}`, optional: true, note: 'P.Rate: keep' });
    await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
    await app.press('Enter', { target: `#txt-discount1-${i}`, optional: true, note: 'Disc: Enter (next line)' });
    await app.sleep(1.5);
  }
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
}

/** Sale bill: Alt+N, party QA_Party_Debtor (created when missing). */
async function newBill(app: App, key = 'Alt+n', what = 'Sale > Bill'): Promise<void> {
  await os.home(app);
  await app.press(key, { note: `${what}: new (${key})` });
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', PARTY, { insideModal: true, note: `Search ${PARTY}` });
  await app.sleep(2.5);
  const there = app.failed ? 1 : await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${PARTY}"]`).count();
  if (there) await os.pickParty(app, PARTY);
  else {
    await app.note(`TEST DATA: ${PARTY} is not in this company: creating it`);
    await os.createParty(app, PARTY);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', PARTY, { note: `Party is ${PARTY}` });
}

/** Line `row`: Product = `item` (Enter in the Product column opens Select Item); waits for 'Selected Product Parameters'. */
async function pickSerialItem(app: App, row: number, item: string): Promise<void> {
  if (!app.failed && !(await app.page.locator(`#txt-itemLinkID-${row}:visible`).count()) && !/Select Item/.test(await windows(app))) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { note: `Product cell of line ${row + 1}` });
    await app.sleep(1);
  }
  await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: `Open Select Item on line ${row + 1}` });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.waitText('Selected Product Parameters', { note: "The 'Selected Product Parameters' window opens listing the serials in stock" });
  await app.sleep(2);
}

/** Row of serial `sn` in the open parameter window. */
const serialRow = (sn: string) => `xpath=(//ngb-modal-window)[last()]//div[@role="row"][@row-index][.//div[@col-id][normalize-space()="${sn}"]]`;

/** Tick the serials `sns` in the open 'Selected Product Parameters' window (TODO live: the row's tick box). */
async function tickSerials(app: App, sns: string[]): Promise<void> {
  for (const sn of sns) {
    await app.assertVisible(serialRow(sn), { note: `serial ${sn} is listed (in stock)` });
    await app.click(`${serialRow(sn)}//div[@col-id][1]`, { insideModal: true, note: `Row ${sn}` });
    await app.click(`${serialRow(sn)}//*[contains(@class,"checkbox") or @type="checkbox"][1]`, { insideModal: true, optional: true, note: `Select ${sn}` });
    await app.sleep(1);
  }
}

/** Save the open parameter window and wait for it to close. */
async function saveParamWindow(app: App): Promise<void> {
  await app.click(`${LAST}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Save the window' });
  await until(app, async () => !/Selected Product Parameters/.test(await windows(app)), 6000);
  await app.sleep(1.5);
}

/** Text of a cell of the sale grid ('' when the test already failed or the cell is not there). */
async function cell(app: App, row: number, col: string): Promise<string> {
  if (app.failed) return '';
  return (await app.page.locator(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`).innerText({ timeout: 5000 }).catch(() => '')).trim();
}

/** Lines of `item` on the open bill: [{row, qty, rate}]. */
async function linesOf(app: App, item: string): Promise<{ row: number; qty: number; rate: number }[]> {
  const out: { row: number; qty: number; rate: number }[] = [];
  if (app.failed) return out;
  for (let r = 0; r < 8; r++) {
    const name = await app.page.locator(`xpath=(//div[@row-index="${r}"]//div[@col-id="itemLinkID"])[1]`).innerText({ timeout: 1500 }).catch(() => '');
    if (name.includes(item)) out.push({ row: r, qty: os.num(await cell(app, r, 'quantity')), rate: os.num(await cell(app, r, 'salePurchaseRate')) });
  }
  await app.note(`lines of ${item}: ${JSON.stringify(out)}`);
  return out;
}

/** Clean-up: the purchase bill (so the item has no stock left), then the item (every step tolerant). */
async function dropData(app: App, inv: string | null, item: string): Promise<void> {
  await os.home(app);
  if (inv) await pur.deleteBill(app, inv);
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', item, { optional: true, note: `Search ${item}` });
  await app.sleep(3);
  const row = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
  await app.click(row, { optional: true, note: `Row ${item}` });
  await app.click(`${row}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Delete' });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, delete' });
  await app.sleep(2);
  await os.home(app);
}

/** Save the open sale document (F10; Mode Of Payment SAVE when asked); returns its number; leaves for the Dashboard. */
async function saveDoc(app: App, saved: string): Promise<string> {
  const no = await app.readValue('xpath=//input[contains(@formcontrolname,"ntryNo") or contains(@formcontrolname,"billNo")]', undefined, { note: 'Document No.' });
  await app.press('F10', { note: 'Save (F10)' });
  await until(app, async () => /Mode Of Payment|Select Format|Saved Successfully/i.test(`${await windows(app)} ${await app.page.locator('body').innerText().catch(() => '')}`), 15000);
  if (/Mode Of Payment/i.test(await windows(app))) {
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE (credit)' });
  }
  await app.waitText(saved, { note: 'Saved' });
  await os.home(app);
  return no;
}

/** Sale > Challan list: delete the challan `no` from its row menu (tolerant; clean-up only). */
async function deleteChallan(app: App, no: string): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { optional: true, note: 'Side menu: Sale' });
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-2-1-") and @title="Challan"]', { optional: true, note: 'Sale > Challan (list)' });
  await app.sleep(4);
  const row = `xpath=(//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${no}"]])[last()]`;
  await app.click(`${row}//button[@data-toggle="dropdown"]`, { optional: true, note: `Row menu of ${no}` });
  await app.sleep(1.5);
  await app.click('xpath=//div[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[contains(normalize-space(),"Delete")]', { optional: true, insideModal: true, note: 'Delete' });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, delete' });
  await app.sleep(2);
  await os.home(app);
}

test('Serial picked on a sale challan travels to the bill on conversion; stock moves only once',
  { tag: ['@TC_MCAU_087', '@p2', '@sales', '@serial'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_087', createsData: true });
  const item = os.freshName('QA_SamA15');
  const inv = os.freshName('QA87').replace(/_/g, '').slice(0, 16);
  const SN1 = `SN1${String(Date.now()).slice(-7)}`;
  let bought = false;
  let start: number | null = null;
  let afterChallan: number | null = null;
  let challan = '';
  let bill = '';
  await app.page.route(SEND, blockSend);
  try {
    await test.step('Preconditions: Parameters wise Inventory = Yes; serial item linked to Mobile Setup; SN1 in stock; note the item stock', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Parameters wise Inventory = Yes');
      await app.ensureSetting('Sale Challan = Yes', { note: 'Sale > Challan is on' });
      await ensureGroup(app);
      await createSerialItem(app, item, 15000);
      await buySerials(app, inv, item, [{ sn: SN1, mrp: 15999, prate: 12000, sale: 15000 }]);
      bought = !app.failed;
      start = await itemStock(app, item);
      if (!app.failed) expect(start, 'the item stock is read from the Item List (1 after the purchase)').toBe(1);
    });

    await test.step('1. Open Sale > Challan (+), Party QA_Party_Debtor', async () => {
      await newBill(app, 'Alt+c', 'Sale > Challan');
    });

    await test.step(`2. Product Enter -> item; pick SN1 in the window (note if no window opens); Save the window (here ${item}, ${SN1})`, async () => {
      await pickSerialItem(app, 0, item);
      await tickSerials(app, [SN1]);
      await saveParamWindow(app);
      if (app.failed) return;
      expect((await linesOf(app, item)).map((l) => l.qty), 'the challan line is the item, Qty 1').toEqual([1]);
    });

    await test.step('3. Save the challan (F10); check the stock', async () => {
      challan = await saveDoc(app, 'Saved Successfully');
      afterChallan = await itemStock(app, item);
      if (app.failed) return;
      await app.note(`challan ${challan}; stock ${start} -> ${afterChallan}`);
      expect(afterChallan, 'Stock falls by 1 at the challan').toBe((start ?? 0) - 1);
    });

    await test.step('4. Open Sale > Bill (+), Party QA_Party_Debtor, pull the pending challan', async () => {
      await newBill(app);
      await until(app, async () => PENDING.test(await windows(app)), 8000);
      if (!app.failed) expect(await windows(app), `the pending challan ${challan} is offered`).toContain(challan);
      await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${challan}"]`, { insideModal: true, note: `Challan ${challan}` });
      await app.press('Space', { note: 'Tick it' });
      await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true, note: 'Save' });
      await app.waitText('Pending Challan Item');
      await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: 'Load the challan item' });
      await app.sleep(3);
    });

    await test.step("5. Read the item's parameter info; Save the bill (F10)", async () => {
      if (!app.failed) {
        await app.screenshot('TC_MCAU_087_bill');
        expect((await linesOf(app, item)).map((l) => l.qty), 'the bill line is the challan item, Qty 1').toEqual([1]);
        // TODO live: where the bill line shows its serial (the line's parameter info / the window that opens)
        const shown = `${await windows(app)} ${await app.page.locator('body').innerText().catch(() => '')}`;
        expect(shown, `The bill carries SN1 (${SN1})`).toContain(SN1);
        if (/Selected Product Parameters/.test(await windows(app))) await saveParamWindow(app);
      }
      bill = await saveDoc(app, 'Sale Bill Saved Successfully');
    });

    await test.step('6. Check the stock again and the Sale > Bill serial list', async () => {
      const afterBill = await itemStock(app, item);
      if (!app.failed) expect(afterBill, 'Stock does not change again at the bill').toBe(afterChallan);
      // The challan leaves the pending list: a new bill of the party no longer offers it
      await newBill(app);
      await until(app, async () => PENDING.test(await windows(app)), 5000);
      if (!app.failed) expect(await windows(app), `The challan ${challan} leaves the pending list`).not.toContain(challan);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (bill) await os.deleteBill(app, bill);
      if (challan) await deleteChallan(app, challan);
      await dropData(app, bought ? inv : null, item);
    });
    await app.page.unroute(SEND, blockSend).catch(() => undefined);
  }
});
