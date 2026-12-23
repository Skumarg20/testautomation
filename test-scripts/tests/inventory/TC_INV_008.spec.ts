// TC_INV_008: Scan (type + Enter) the item's barcode in a sale bill   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet). Settings checked only (never changed): Pick item from barcode = Yes, Barcode Management = Yes.
// Data: the QA Garment variant barcode 11110005 (QA_Shirt Black/S, purchase QA-SH2; backend/config/qa_data.json keeps at
// least 5 in stock). Scanning does not change stock; nothing is saved. Party QA_Party_Debtor (created as a debtor when
// missing, as sales/TC_GARM_057).
// The rate the line must show is read from the app itself first: the 'Sale Rate' of 11110005 in the variant list of a
// new bill (Select Item > QA_Shirt > 'Show All Parameter', sales/TC_GARM_054, passed); that bill is left unsaved.
// Screens: sale bill grid col-ids tmp_barcode / itemLinkID / quantity / salePurchaseRate / DisplayAmount (sales/TC_GARM_064,
// passed); Barcode cell editor #txt-tmp_barcode-0 (sales/TC_SALE_166, passed).
// QUESTION: "Qty = default pick quantity" has no number in the sheet: a Qty above 0 is asserted. Spec saw "Barcode Not
// Available" once for 11110005 on another Garments company (UNVERIFIED on QA Garment).
// Destructive: no (the bill is never saved; the check reads the Sale Bill list).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Garment';
const PARTY = 'QA_Party_Debtor';
const SHIRT = 'QA_Shirt';
const CODE = '11110005';
const MODAL = 'ngb-modal-window';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const lineCell = (app: App, col: string) => app.page.locator(`xpath=(//div[@row-index="0"]//div[@col-id="${col}"])[1]`).innerText().then((t) => t.trim()).catch(() => '');

/** Leave an open bill without saving (Esc / Close, "leave without saving?" Yes) and go to the dashboard. */
async function leave(app: App): Promise<void> {
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.clickText('Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

/** Sale Rate of the variant `code` of QA_Shirt in a new bill's variant list (the bill is left unsaved). */
async function variantSaleRate(app: App, code: string): Promise<number> {
  await os.home(app);
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list (read only)' });
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.press('Enter');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', SHIRT, { insideModal: true });
  await app.sleep(2);
  await app.assertVisible(`xpath=//${MODAL}//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${SHIRT}"]`);
  await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  const rate = await app.readValue(`xpath=//${MODAL}//div[@role="row"][.//div[@col-id="BarCode" and contains(.,"${code}")]]//div[@col-id="saleRate"]`, 'variantRate', { note: `Sale Rate of ${code}` });
  await leave(app);
  return os.num(rate);
}

test("Scan (type + Enter) the item's barcode in a sale bill → QA Garment → new Sale Bill, QA_Party_Debtor → Barcode cell 11110005 + Enter → line QA_Shirt with barcode 11110005, Qty, the variant's Sale Rate → no \"Barcode Not Available\" → not saved",
  { tag: ['@TC_INV_008', '@p2', '@inventory', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_008', createsData: false });
  let billNo = '';
  let rate = 0;
  let toasts = async () => '';

  try {
    await app.useCompany(CO);
    await app.assertSetting('Pick item from barcode = Yes');   // precondition, only read
    await app.assertSetting('Barcode Management = Yes');       // precondition, only read
    rate = await variantSaleRate(app, CODE);
    if (!app.failed) expect(rate, `the variant list shows a Sale Rate for ${CODE}`).toBeGreaterThan(0);

    await test.step('1. Open Sale > Bill (Alt+N); a new "Sale Bill" tab opens', async () => {
      await os.home(app);
      await app.openScreen('sale_bill', { note: 'Sale > Bill (Alt+N)' });
      await app.waitText('Invoice Value');
      await app.sleep(4);
    });

    await test.step('2. In Party type a debtor / cash party name and pick it in "Select Party"', async () => {
      await app.click('[formcontrolname="ledgerName"]', { note: 'Party' });
      await app.press('Space', { unlessText: 'Select Party', note: 'Open Select Party' });
      await app.waitText('Select Party');
      await app.sleep(1.5);
      await app.fill(`xpath=//${MODAL}//input[@id="SearchBox"]`, PARTY, { insideModal: true, note: `Search ${PARTY}` });
      await app.sleep(2.5);
      if (!app.failed && !(await app.page.locator(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="${PARTY}"]`).count())) {
        await app.note(`TEST DATA: ${PARTY} is missing: creating it`);
        await os.createParty(app, PARTY);
      } else {
        await os.pickParty(app, PARTY);
      }
      await app.assertValue('[formcontrolname="ledgerName"]', PARTY, { note: `Party ${PARTY}` });
    });

    await test.step('3. Press Enter until the cursor is in the Barcode cell of the first grid row (if focus stops on Store, press Enter there)', async () => {
      for (let i = 0; i < 4 && !app.failed; i++) {
        if (await app.page.locator('#txt-tmp_barcode-0:focus').count()) break;
        await app.press('Enter', { note: 'Enter (towards the Barcode cell)' });
        await app.sleep(1);
      }
      if (!app.failed && !(await app.page.locator('#txt-tmp_barcode-0:focus').count())) {
        await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'Barcode cell of line 1' });
      }
      await app.assertVisible('#txt-tmp_barcode-0', { note: 'the Barcode cell of line 1 is being edited' });
      billNo = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No. (to check nothing is saved)' });
    });

    await test.step('4. Type 11110005 in the Barcode cell and press Enter (as a scanner does)', async () => {
      toasts = os.watchToasts(app);
      await app.fill('#txt-tmp_barcode-0', CODE, { note: `Scan ${CODE}` });
      await app.press('Enter', { target: '#txt-tmp_barcode-0' });
      await app.sleep(3);
    });

    await test.step('5. Read the line: Barcode, Product, Packing, Qty, Rate, Amount', async () => {
      halt(app);
      const windows = (await app.page.locator(`${MODAL}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ');
      const said = `${await toasts()} | ${windows}`.replace(/\s+/g, ' ');
      const line = { barcode: await lineCell(app, 'tmp_barcode'), item: await lineCell(app, 'itemLinkID'), qty: await lineCell(app, 'quantity'), rate: await lineCell(app, 'salePurchaseRate'), amount: await lineCell(app, 'DisplayAmount') };
      await app.note(`Line 1 after the scan: ${JSON.stringify(line)}; app said: ${said}`);
      await app.screenshot('TC_INV_008_line');
      expect(said, 'no "Barcode Not Available" alert').not.toMatch(/Barcode Not Available/i);
      expect(line.barcode, `Barcode ${CODE}`).toContain(CODE);
      expect(line.item, 'Product QA_Shirt (variant Black/S)').toBe(SHIRT);
      expect(os.num(line.qty), 'Qty = the default pick quantity (above 0)').toBeGreaterThan(0);
      expect(os.num(line.rate), `Rate from the item/batch = the variant's Sale Rate ${rate}`).toBeCloseTo(rate, 2);
    });

    await test.step('6. Do not save: press Esc and choose to leave without saving', async () => {
      await leave(app);
      // expected 3: no bill is saved
      await os.saleBillList(app);
      halt(app);
      expect(billNo, 'the bill number was read').toBeTruthy();
      expect(await os.inList(app, billNo), `bill ${billNo} is not in the Sale Bill list`).toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await leave(app);
    });
  }
});
