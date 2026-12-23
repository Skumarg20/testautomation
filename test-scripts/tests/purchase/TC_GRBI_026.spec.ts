// TC_GRBI_026: Additional Details ledger list, percentage-amount linkage and predefined ledger protection   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) used the shared ledger QA_Exp_Txn and did not test the predefined ledger.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual
// Entry -> Invoice No. Enter, Enter -> Product cell -> M.R.P -> Qty -> Free -> Rate -> Disc % -> 'M.R.P Details' (Enter).
// Additional Details: lib/purchaseSteps.additionalLedger selectors (row 2: ledgerLinkID, #txt-percentage-2, #txt-amount-2,
// Space -> 'Select Expense'). Ledger create: the Ledger Master F2 steps of accounting/TC_CACC_116.
// Expected values come from the bill the script makes: Goods Value 20 x 100 = 2,000.00; 5% = 100.00; 50 / 2,000 = 2.50%.
// Test data the script makes itself: a NEW Indirect Expenses ledger per run (QA_Exp_GRBI026_<ddHHmmss>, in place of the
// shared QA_Exp_Txn) and a NEW Invoice No. (QA-G26_<ddHHmmss>).
// QUESTION: the group column of 'Select Expense' is not known; expected 1 is proven by the new expense ledger being listed
// and the supplier / customer / Cash ledgers NOT being listed (and by the group column when the window has one).
// QUESTION: which predefined ledger and which action the sheet means in step 10 is not written; the spec opens the
// predefined 'Cash Account' for edit in Ledger Master (Alt+L) after the bill is closed and asserts its name cannot be
// changed; it never presses Delete on a predefined ledger.
// Destructive: creates one expense ledger; no bill is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const QTY = 20;
const RATE = 100;
const GOODS = QTY * RATE;                 // 2,000.00
const ROW = 2;                            // first free row of Additional Details (lib/purchaseSteps.additionalLedger)
const PCT = `#txt-percentage-${ROW}`;
const AMT = `#txt-amount-${ROW}`;
const ALLOWED = ['Direct Income', 'Direct Expenses', 'Indirect Income', 'Indirect Expenses', 'Duties & Tax', 'Duties & Taxes'];

/** Ledger Master list (Alt+L) > F2: a new ledger in `groupLabel` (steps of accounting/TC_CACC_116). */
async function newLedger(app: App, name: string, groupTyped: string, groupLabel: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', groupTyped, { note: `Account Group ${groupLabel}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${groupLabel}"]`, { note: groupLabel });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', groupLabel);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.press('O');
    await app.press('t');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

/** Number cell `col` of line 1 (#txt-<col>-0): select all, type the keys, Enter. */
async function cell(app: App, col: string, value: string | number): Promise<void> {
  const box = `#txt-${col}-0`;
  await app.press('Control+a', { target: box });
  for (const ch of String(value)) await app.press(ch, { target: box, note: `${col} = ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.2);
}

/** Additional Details box: select all, type the keys, Enter; returns the value of `read` after it. */
async function typeBox(app: App, box: string, value: string | number, read: string): Promise<number> {
  await app.click(box, { note: box });
  await app.press('Control+a', { target: box });
  for (const ch of String(value)) await app.press(ch, { target: box, note: `${box} = ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(2);
  return os.num(await app.readValue(read, 'linked', { note: `${read} now` }));
}

test('Additional Details ledger list, percentage-amount linkage and predefined ledger protection',
  { tag: ['@TC_GRBI_026', '@p2', '@purchase', '@grocery', '@additional-ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_026', createsData: true });
  const inv = os.freshName('QA-G26');
  const exp = os.freshName('QA_Exp_GRBI026');
  await app.useCompany(CO);
  // precondition data (sheet): a ledger under Indirect Expenses
  await newLedger(app, exp, 'Indirect Exp', 'Indirect Expenses');

  try {
    await test.step("1-2. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await os.home(app);
      await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
      await app.waitText('Select Party');
      await app.sleep(1.5);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
    });

    await test.step('3. Invoice No. QA-G26, Enter, Enter', async () => {
      await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv} (QA-G26 + run time)` });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2);
    });

    await test.step('4. Product QA_Item_GST12, Qty 20, Rate 100, Enter to the end (Goods Value 2,000.00); accept M.R.P Details', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
      for (const ch of ITEM) await app.press(ch, { note: `Product: type ${ITEM}` });
      await app.sleep(2);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ITEM}"]`, { note: `${ITEM} in the item list` });
      await app.press('Enter', { note: `Take ${ITEM}` });
      await app.sleep(2);
      await app.press('Enter', { note: 'M.R.P: as offered' });
      await app.sleep(1.2);
      await cell(app, 'quantity', QTY);
      await app.press('Enter', { target: '#txt-free-0', note: 'Free: Enter' });
      await app.sleep(1);
      await cell(app, 'salePurchaseRate', RATE);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.press('Enter', { note: 'Disc %: Enter' });
      await app.waitText('M.R.P Details', { note: "'M.R.P Details' window" });
      await app.sleep(1.5);
      for (let i = 0; i < 4; i++) await app.press('Enter', { optional: true, ifText: 'M.R.P Details', note: 'M.R.P Details: Enter (accept)' });
      await app.sleep(1.5);
      const amount = await app.readValue('xpath=(//div[@row-index="0"]//div[@col-id="DisplayAmount"])[1]', 'amount', { note: 'Amount of line 1' });
      if (!app.failed) expect(os.num(amount), `Goods Value ${GOODS.toFixed(2)}`).toBe(GOODS);
    });

    await test.step("5. Go to 'Additional Details' below the grid; press Space on Ledger Name", async () => {
      await app.click(`xpath=(//div[@row-index="${ROW}"]//div[@col-id="ledgerLinkID"])[1]`, { note: 'Additional Details: Ledger Name' });
      await app.sleep(1);
      await app.press('Space', { target: `#txt-ledgerLinkID-${ROW}`, note: 'Space: ledger list' });
      await app.waitText('Select Expense');
      await app.sleep(1.5);
    });

    await test.step('6. Read the groups of the listed ledgers; pick an expense ledger (QA_Exp_Txn)', async () => {
      const win = 'xpath=(//ngb-modal-window)[last()]';
      const has = async (name: string) => {
        await app.fill(`${win}//input[@id="SearchBox"]`, name, { insideModal: true, note: `Search ${name}` });
        await app.sleep(2);
        return (await app.page.locator(`${win}//div[@col-id][normalize-space()="${name}"]`).count()) > 0;
      };
      const others = { [SUPPLIER]: await has(SUPPLIER), QA_Party_Debtor: await has('QA_Party_Debtor'), 'Cash Account': await has('Cash Account') };
      const groups = await app.page.evaluate(() => {
        const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length).pop();
        const h = [...(m?.querySelectorAll('.ag-header-cell[col-id]') ?? [])].find((e) => /group/i.test((e as HTMLElement).innerText || ''));
        if (!h) return null;
        const id = h.getAttribute('col-id');
        return [...(m?.querySelectorAll(`[role=row][row-index] [col-id="${id}"]`) ?? [])].map((c) => ((c as HTMLElement).innerText || '').trim()).filter(Boolean);
      }).catch(() => null);
      const mine = await has(exp);
      await app.note(`Select Expense: ${exp} ${mine}; others ${JSON.stringify(others)}; groups ${JSON.stringify(groups)}`);
      if (!app.failed) {
        expect.soft(mine, `the Indirect Expenses ledger ${exp} is listed`).toBe(true);
        for (const [n, v] of Object.entries(others)) expect.soft(v, `${n} (not an income / expense / duties ledger) is not listed`).toBe(false);
        if (groups) for (const g of groups) expect.soft(ALLOWED.some((a) => a.toLowerCase() === g.toLowerCase()), `listed group ${g} is Direct/Indirect Income/Expenses or Duties & Tax`).toBe(true);
        expect(test.info().errors, 'only ledgers under Direct Income, Direct Expenses, Indirect Income, Indirect Expenses, Duties & Tax are listed').toHaveLength(0);
      }
      await app.click(`${win}//div[@col-id][normalize-space()="${exp}"]`, { insideModal: true, note: exp });
      await app.press('Enter');
      await app.sleep(1.5);
    });

    await test.step('7. In % type 5, Enter; read Amount', async () => {
      const amount = await typeBox(app, PCT, 5, AMT);
      if (!app.failed) expect(amount, `5% of ${GOODS.toFixed(2)} gives Amount ${(GOODS * 0.05).toFixed(2)}`).toBe(GOODS * 0.05);
    });

    await test.step('8. Clear %, type Amount 50, Enter; read %', async () => {
      await app.click(PCT, { note: '%' });
      await app.press('Control+a', { target: PCT });
      await app.press('Delete', { target: PCT, note: 'clear %' });
      await app.press('Enter', { target: PCT });
      await app.sleep(1);
      const pct = await typeBox(app, AMT, 50, PCT);
      if (!app.failed) expect(pct, `Amount 50 of ${GOODS.toFixed(2)} gives ${(50 / GOODS * 100).toFixed(2)}%`).toBe(Math.round(50 / GOODS * 10000) / 100);
    });

    await test.step('9. Type 101 in %; read what happens', async () => {
      const toasts = os.watchToasts(app);
      await typeBox(app, PCT, 101, AMT);
      const pct = os.num(await app.readValue(PCT, 'pct_kept', { note: '% kept' }));
      const said = `${await toasts()} ${(await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' ')}`.trim();
      await app.note(`101%: kept ${pct}, said "${said}"`);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'Alert: OK (when shown)' });
      if (!app.failed) expect(pct > 100 && !said, '% above 100.00 is not accepted').toBe(false);
    });

    await test.step('10. Open the ledger list again and try to edit / delete a predefined ledger', async () => {
      // the bill is left first (sheet step 11), then the predefined Cash Account is opened for edit in Ledger Master
      for (let i = 0; i < 2; i++) {
        await app.press('Escape', { optional: true, note: 'Esc' });
        await app.sleep(1);
        await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
        await app.sleep(1.5);
      }
      await os.home(app);
      await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
      await app.waitText('Ledger Master');
      await app.sleep(2);
      await app.fill('input[placeholder="Search here.."]', 'Cash Account', { note: 'Search Cash Account' });
      await app.sleep(2.5);
      const row = 'xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="Cash Account"]]';
      await app.click(row, { note: 'Cash Account' });
      await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Edit Cash Account' });
      await app.sleep(3);
      const locked = await app.page.locator('#txtlegername').first().evaluate((e) => (e as HTMLInputElement).disabled || (e as HTMLInputElement).readOnly).catch(() => null);
      const said = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' ');
      await app.note(`Cash Account edit: name box locked ${locked}; windows "${said.replace(/\s+/g, ' ').slice(0, 200)}"`);
      if (!app.failed) expect(locked === true || /predefine|cannot|can't|not allowed/i.test(said), 'a predefined ledger cannot be modified').toBe(true);
    });

    await test.step('11. Close with Esc + Yes', async () => {
      await app.press('Escape', { optional: true, note: 'Esc' });
      await app.sleep(1);
      await app.click('#btnNo', { optional: true, insideModal: true, note: 'do not save the predefined ledger: No' });
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'close without saving: Yes' });
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
