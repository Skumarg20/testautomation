// TC_CMAS_172: Deleting a scheme used in saved bills   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run):
//  - scheme QA_Sch_1_<time>: Item - Free/Discount on QA_Item_Exempt, qty 2-100, a free-quantity offer of the same item,
//    1 free, valid today (scheme steps verified live in artifacts/verify/cases/TC_SALE_097.yaml, 19-Nov-2026);
//  - a NEW debtor QA_Party_CMAS_172_<time> and one credit sale bill QA_Item_Exempt x 2 with the scheme applied
//    (Load Scheme > Apply), saved: the bill that uses the scheme.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet: 'QA Billing General, any QA trade company works').
// QUESTION: live evidence contradicts the sheet's expected result - artifacts/verify/cases/TC_SALE_039.yaml (verified
// 19-Nov-2026): 'Scheme deleted (delete is allowed even when a bill uses it)'. The sheet's expected result is asserted
// (refused with a message, or Delete not offered); the sheet itself says to report a defect if it is deleted.
// QUESTION: the free-offer option text of #drp-offertype-0 is not known (only '(Same) Discount %' was seen live); the
// script takes the option that names Free (and Same). TC_SALE_038 (19-Nov-2026): Free stayed 0.00 after Apply there.
// Settings: Sales Promotions = Yes (the fixture puts it back).
// Destructive: creates a party, a scheme and a sale bill; the clean-up deletes the bill, and the scheme when it is still there.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const ITEM = os.ITEM;
const QTY = 2;   // meets the scheme (2-100)
const YES = 'ngb-modal-window #btnYes >> visible=true';
const schemeRow = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${name}"]]`;
const LIST_SEARCH = 'xpath=(//input[contains(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]';
const STATUS = 'xpath=(//select[option[normalize-space()="DeActive"]])[1]';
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

const DELETE = (name: string) => `xpath=${schemeRow(name)}//button[contains(@class,"del")]`;

test('Deleting a scheme used in saved bills → free scheme QA_Sch_1 applied in a saved bill → Sales Promotions, All → Delete refused with a message or not offered → the old bill still opens with its free qty',
  { tag: ['@TC_CMAS_172', '@p2', '@masters', '@scheme'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_172', createsData: true });
  const sch = os.freshName('QA_Sch_1');
  const party = os.freshName('QA_Party_CMAS_172');
  let bill = '';
  let billFree = 0;
  let offered = false;
  let said = '';

  try {
    await test.step('Precondition: Sales Promotions = Yes; scheme QA_Sch_1 used in a saved sale bill', async () => {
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
      billFree = await freeOfLine(app);
      await app.note(`Free qty on the bill line: ${billFree}`);
      if (!app.failed) expect(billFree, 'the scheme gives 1 free on the bill (precondition)').toBe(1);
      bill = await app.readValue('[formcontrolname="entryNo"]', 'bill', { note: 'Bill No.' });
      await os.saveBill(app);
    });

    await test.step('1. Open Master > Sales Promotions, status All, search QA_Sch_1', async () => {
      await openSchemes(app);
      const n = await filter(app, 'All', sch);
      if (!app.failed) expect(n, `${sch} is listed under All`).toBe(1);
    });

    await test.step('2. Look at the Action column: is Delete offered?', async () => {
      offered = await app.page.locator(DELETE(sch)).first().isVisible().catch(() => false);
      await app.note(`Delete offered for ${sch}: ${offered}`);
    });

    await test.step('3. If it is, click Delete and confirm', async () => {
      if (!offered) { await app.note('Delete is not offered: nothing to click'); return; }
      const t0 = await pageNow(app.page);
      await app.click(DELETE(sch), { note: `Delete ${sch}` });
      await app.waitText('Are you sure you want to delete the selected Record?');
      await app.click(YES, { insideModal: true, note: 'Confirm: Yes' });
      await app.sleep(3);
      said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
    });

    await test.step('4. Read the message; search QA_Sch_1 again under All', async () => {
      await app.note(`The app said: ${said || '(nothing)'}`);
      const n = await filter(app, 'All', sch);
      if (!app.failed) {
        if (offered) {
          // the sheet: Delete is refused with a message; if QA_Sch_1 is deleted, report a defect
          expect(said, 'the delete is refused with a message').toMatch(/\S/);
          expect(said, 'the message is not a success').not.toMatch(/deleted successfully|success/i);
          expect(n, `${sch} is still listed under All (delete refused)`).toBe(1);
        } else {
          expect(n, `${sch} (Delete not offered) is still listed under All`).toBe(1);
        }
      }
    });

    await test.step('5. Reopen the old sale bill that used it', async () => {
      await os.openBill(app, bill);
      const free = await freeOfLine(app);
      await app.note(`Bill ${bill}: free qty ${free}`);
      if (!app.failed) expect(free, `the old bill still opens and shows its free qty ${billFree}`).toBe(billFree);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (bill) await os.deleteBill(app, bill);
      await openSchemes(app);
      await app.select(STATUS, 'All', { optional: true });
      await app.sleep(2);
      await app.fill(LIST_SEARCH, sch, { optional: true });
      await app.sleep(2);
      await app.click(DELETE(sch), { optional: true, note: `Delete ${sch} if it is still there` });
      await app.click(YES, { optional: true, insideModal: true });
      await app.sleep(2);
      await os.home(app);
    });
  }
});
