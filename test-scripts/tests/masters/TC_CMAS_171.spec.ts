// TC_CMAS_171: Deactivating a scheme used in a bill only deactivates it   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run):
//  - scheme QA_Sch_1_<time>: Item - Free/Discount on QA_Item_Exempt, qty 2-100, a free-quantity offer of the same item,
//    1 free, valid today (scheme steps verified live in artifacts/verify/cases/TC_SALE_097.yaml, 19-Nov-2026);
//  - a NEW debtor QA_Party_CMAS_171_<time> and one credit sale bill QA_Item_Exempt x 2 with the scheme applied
//    (Load Scheme > Apply, as TC_SALE_097), saved: the 'old bill' of the sheet, with its free qty noted.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet: 'QA Billing General, any QA trade company works').
// QUESTION: the free-offer option text of #drp-offertype-0 is not known (only '(Same) Discount %' was seen live); the
// script takes the option that names Free (and Same). Live evidence TC_SALE_038 (19-Nov-2026, QA Mobile Trade):
// Apply of a same-item free scheme left Free at 0.00 - if that happens here the case stops at its precondition.
// TODO live: status filter and Deactivate toggle have no known ids (found by option text / title and class words).
// Settings: Sales Promotions = Yes (the fixture puts it back).
// Destructive: creates a party, a scheme and two sale bills; the clean-up deletes both bills and the scheme.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const ITEM = os.ITEM;
const QTY = 2;   // meets the scheme (2-100)
const YES = 'ngb-modal-window #btnYes >> visible=true';
const schemeRow = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${name}"]]`;
const LIST_SEARCH = 'xpath=(//input[contains(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]';
const STATUS = 'xpath=(//select[option[normalize-space()="DeActive"]])[1]';
const DEACTIVATE = (name: string) => `xpath=(${schemeRow(name)}//*[self::button or self::a or self::span or self::i or self::input or self::label]`
  + '[contains(translate(@title,"DEACTIVE","deactive"),"deactiv") or contains(translate(@class,"DEACTIVE","deactive"),"deactiv")'
  + ' or contains(@class,"toggle") or contains(@class,"switch")])[1]';
const LOAD_SCHEME = 'xpath=//button[contains(normalize-space(),"Load Scheme")]';
const APPLY = (name: string) => `xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="${name}"]]//action//span[starts-with(@id,"GridApplybtn")]`;
const FREE_0 = 'xpath=(//div[@row-index="0"]//div[@col-id="free"])[1]';

async function openSchemes(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
  await app.waitText('Scheme Management');
  await app.sleep(2);
}

async function filter(app: App, status: 'All' | 'Active' | 'DeActive', name: string): Promise<number> {
  await app.select(STATUS, status, { note: `Status filter ${status}` });
  await app.sleep(2.5);
  await app.fill(LIST_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
  return app.page.locator(`xpath=${schemeRow(name)}`).count();
}

/** Same-item free scheme on QA_Item_Exempt, qty 2-100, 1 free, today. */
async function createFreeScheme(app: App, name: string): Promise<void> {
  await openSchemes(app);
  await app.press('F2', { note: 'Create/F2: new scheme' });
  await app.waitText('Create Scheme');
  await app.sleep(2);
  await app.fill('#txtSchemeName', name, { note: `Scheme name ${name}` });
  await app.select('#ddlSchemeType', 'Item - Free/Discount');
  await app.select('#ddlSelectionCriteria', 'Item');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Applicability: From Date' });
  await app.sleep(1);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Second click starts editing' });
  await app.assertVisible('#txt-fromdate-0');
  await app.fill('#txt-fromdate-0', '{today}', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.fill('#txt-todate-0', '{today}', { insideModal: true, note: 'To Date today' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter', { note: 'From Time 12:00 am' });
  await app.sleep(1);
  await app.press('Enter', { note: 'To Time 11:59 pm' });
  await app.sleep(1);
  await app.select('#drp-days-0', 'All', { note: 'Days: All' });
  await app.press('Enter');
  await app.sleep(1);
  await app.click('xpath=//button[normalize-space()="Go to Grid"]', { note: 'Go to Grid (item list opens)' });
  await app.waitText('Scheme Item-Wise');
  await app.sleep(1);
  await app.click(`xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="${ITEM}"]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]`,
    { insideModal: true, note: `Tick ${ITEM}` });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  await app.select('#drp-basis-0', '<>', { note: 'Basis: <>' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  await app.fill('#txt-fromquantity-0', '2', { insideModal: true, note: 'From Qty 2' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  await app.fill('#txt-toquantity-0', '100', { insideModal: true, note: 'To Qty 100' });
  await app.press('Enter');
  await app.sleep(1);
  await app.select('#drp-unit-0', 'PCS');
  await app.press('Enter');
  await app.sleep(1);
  const opts = await app.page.locator('#drp-offertype-0').first()
    .evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [] as string[]);
  const free = opts.find((t) => /free/i.test(t) && /same/i.test(t)) || opts.find((t) => /free/i.test(t) && !/disc/i.test(t)) || '';
  await app.note(`Offer options: ${opts.join(' | ') || '(none read)'}; free offer taken: ${free || '(none)'}`);
  if (!app.failed) expect(free, 'a free-quantity offer (same item) is offered in the scheme grid').toBeTruthy();
  await app.select('#drp-offertype-0', free, { note: `Offer ${free}` });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  await app.fill('#txt-freequantity-0', '1', { insideModal: true, note: 'Free 1' });
  await app.press('Enter');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true, optional: true, note: 'Close the item window that opens for the next line' });
  await app.sleep(1);
  await app.press('F10', { note: 'Save the scheme' });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  await app.assertVisible(`xpath=${schemeRow(name)}[contains(.,"Active")]`, { note: 'New scheme listed, Active' });
}

/** Line 1 of the open bill: QA_Item_Exempt, qty `qty` (keys as TC_SALE_097: Qty, Free, Rate, Disc). */
async function itemLine(app: App, qty: number): Promise<void> {
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${ITEM}"]`, { insideModal: true, note: `Row ${ITEM}` });
  await app.press('Enter', { note: `Take ${ITEM}` });
  await app.sleep(3);
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', String(qty), { note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.assertVisible('#txt-free-0', { note: 'Free column (shown when Sales Promotions is on)' });
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc 1 % empty' });
  await app.sleep(1);
}

const freeOfLine = async (app: App) => os.num(await app.page.locator(FREE_0).innerText().catch(() => ''));

/** Save the open bill with End (the sheet's key); Mode Of Payment: SAVE with nothing received (credit bill). */
async function saveWithEnd(app: App): Promise<void> {
  await app.press('End', { note: 'End: save' });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, optional: true, note: 'Mode Of Payment: SAVE (credit bill), when asked' });
  await app.waitText('Sale Bill Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

test('Deactivating a scheme used in a bill only deactivates it → free scheme QA_Sch_1 applied in a saved bill → Deactivate → listed under DeActive → old bill keeps its free qty → new bill gets no free from QA_Sch_1',
  { tag: ['@TC_CMAS_171', '@p2', '@masters', '@scheme'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_171', createsData: true });
  const sch = os.freshName('QA_Sch_1');
  const party = os.freshName('QA_Party_CMAS_171');
  let oldBill = '';
  let oldFree = 0;
  let newBill = '';

  try {
    await test.step('Precondition: Sales Promotions = Yes; scheme QA_Sch_1 is Active and was applied in a saved sale bill (note the bill no and its free qty)', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Sales Promotions = Yes');
      await createFreeScheme(app, sch);
      await os.newSaleBill(app);
      await os.createParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
      await itemLine(app, QTY);
      await app.click(LOAD_SCHEME, { note: 'Load Scheme' });
      await app.waitText('Applicable Scheme');
      await app.sleep(2);
      await app.click(APPLY(sch), { insideModal: true, note: `Apply ${sch}` });
      await app.sleep(3);
      oldFree = await freeOfLine(app);
      await app.note(`Free qty on the bill line: ${oldFree}`);
      if (!app.failed) expect(oldFree, 'the scheme gives 1 free on the bill (precondition)').toBe(1);
      oldBill = await app.readValue('[formcontrolname="entryNo"]', 'oldBill', { note: 'Bill No. of the old bill' });
      await os.saveBill(app);
    });

    await test.step('1. Open Master > Sales Promotions, status Active, search QA_Sch_1', async () => {
      await openSchemes(app);
      const n = await filter(app, 'Active', sch);
      if (!app.failed) expect(n, `${sch} is listed under Active`).toBe(1);
    });

    await test.step('2. Click Deactivate in the Action column and confirm', async () => {
      await app.click(`xpath=${schemeRow(sch)}`, { note: `Row ${sch}` });
      await app.click(DEACTIVATE(sch), { note: 'Action: Deactivate' });
      await app.sleep(1.5);
      await app.click(YES, { insideModal: true, note: 'Confirm: Yes' });
      await app.sleep(3);
    });

    await test.step('3. Switch the filter to DeActive and search QA_Sch_1', async () => {
      const n = await filter(app, 'DeActive', sch);
      if (!app.failed) expect(n, `${sch} is listed under DeActive (not deleted)`).toBe(1);
    });

    await test.step('4. Open the old sale bill from the Sale > Bill list; read the free qty row', async () => {
      await os.openBill(app, oldBill);
      const free = await freeOfLine(app);
      await app.note(`Old bill ${oldBill}: free qty ${free}`);
      if (!app.failed) expect(free, `the old bill still shows its free qty ${oldFree}`).toBe(oldFree);
      await os.home(app);
    });

    await test.step('5. Make a new Sale > Bill with the same item and qty that met the scheme; press End to save', async () => {
      await os.newSaleBill(app);
      await os.pickParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
      await itemLine(app, QTY);
      // Load Scheme is offered only when some scheme fits the line; when it is there, QA_Sch_1 must have no Apply
      if (await app.page.locator(LOAD_SCHEME).first().isVisible().catch(() => false)) {
        await app.click(LOAD_SCHEME, { note: 'Load Scheme' });
        await app.waitText('Applicable Scheme');
        await app.sleep(2);
        const applies = await app.page.locator(APPLY(sch)).count();
        if (!app.failed) expect(applies, `${sch} cannot be applied to the new bill`).toBe(0);
        await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
        await app.sleep(1);
      } else {
        await app.note('No Load Scheme button: no scheme is offered for the line');
      }
      const free = await freeOfLine(app);
      if (!app.failed) expect(free, 'the new bill gets no free row from QA_Sch_1').toBe(0);
      const disc = os.num(await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="discount1"])[1]').innerText().catch(() => ''));
      if (!app.failed) expect(disc, 'the new bill gets no discount from QA_Sch_1').toBe(0);
      newBill = await app.readValue('[formcontrolname="entryNo"]', 'newBill', { note: 'Bill No. of the new bill' });
      await saveWithEnd(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      for (const no of [newBill, oldBill]) if (no) await os.deleteBill(app, no);
      await openSchemes(app);
      await app.select(STATUS, 'All', { optional: true });
      await app.sleep(2);
      await app.fill(LIST_SEARCH, sch, { optional: true });
      await app.sleep(2);
      await app.click(`xpath=${schemeRow(sch)}//button[contains(@class,"del")]`, { optional: true, note: `Delete ${sch}` });
      await app.click(YES, { optional: true, insideModal: true });
      await app.sleep(2);
      await os.home(app);
    });
  }
});
