// TC_MCAU_106: Automobile: Item code / alias search finds a spare part by part number   (P3)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft) + backend/config/case_details.json (the sheet steps below,
// word for word). KB 09 doc K2 (item code search via Control Room id 1 isItemCodeRequired); jira:MBC-12565 (item code
// searching in billing, Done). Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 548
// (Priyanka Dixit: "After press ESC bill will not saved").
// Settings: 'Item Code Required?' = Item code (the sheet's "Yes": the options live are No / Only Transaction / Report &
// Transaction / Item code - base run 30-Dec-2026; masters/TC_MSTR_024 / TC_CMAS_079 use 'Item code' the same way). The
// fixture puts the company's own value back.
// Test data the script makes itself, only when absent, and keeps: item 'QA_Brake_Pad' with Item Code 'BP-1001' (the
// sheet's names) and opening stock 5 (Yes on 'Do you want to add item Opening', 'Opening' window, as masters/TC_MSTR_017
// passed 30-Dec-2026). Live F5_7 30-Dec-2026: a sale's Select Item refuses an item without stock with the toast
// "Stock Not Available. Select Another Item" - the sheet's "with stock" is needed. No bill is saved, so the stock stays.
// Customer QA_Party_Debtor is created when missing.
// Select Item window: input#searchItems + the search-by box #mrgSearchBox (code: ItemMasterComponent.setSelectedOption -
// the default search-by is Item Code only when the separate default-search-type setting says so). Live F5_2: with the
// default 'Description' the code finds nothing; the search-by is then set to 'Itemcode' (logged) and the code typed
// again, as a user does: the case is about the item code search.
// Destructive: creates one item with opening stock when it is missing (kept) and changes one Control Room setting (put
// back by the fixture); no bill is saved.
// Written 16-Dec-2026 from the sheet steps; 30-Dec-2026 (tracker agent F5) setting option 'Item code', kept item with
// stock. Live status: artifacts/tracker_2026-12-30/STATUS_F5.md.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as f5 from '../../lib/trackerF5Steps';

const PARTY = 'QA_Party_Debtor';
const ITEM = 'QA_Brake_Pad';
const CODE = 'BP-1001';
const OPENING = 5;
const SEARCH_BY = 'xpath=//ngb-modal-window//select[@id="mrgSearchBox"]';

/** Rows of the open Select Item window (text of each row). */
async function selectItemRows(app: App): Promise<string[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length);
    const m = ms[ms.length - 1];
    if (!m) return [];
    const rows = new Map<string, string>();
    m.querySelectorAll('[role="row"][row-index]').forEach((r) => {
      const k = r.getAttribute('row-index') || '';
      rows.set(k, `${rows.get(k) || ''} ${(r as HTMLElement).innerText || ''}`.replace(/\s+/g, ' ').trim());
    });
    return [...rows.values()].filter(Boolean);
  }).catch(() => [] as string[]);
}

/** Search-by box of the Select Item window: selected text and options. */
async function searchBy(app: App): Promise<{ now: string; opts: string[] }> {
  if (app.failed) return { now: '', opts: [] };
  return app.page.locator(SEARCH_BY).first().evaluate((e) => {
    const s = e as HTMLSelectElement;
    return { now: (s.options[s.selectedIndex]?.text || '').trim(), opts: [...s.options].map((o) => o.text.trim()) };
  }).catch(() => ({ now: '(no search-by box)', opts: [] as string[] }));
}

/** Type `text` in the Select Item search box; when `item` is not listed with the default search-by, use Item Code. */
async function searchCode(app: App, text: string, item: string, what: string): Promise<string[]> {
  await app.fill('input#searchItems', text, { insideModal: true, note: `Type ${text}` });
  await app.sleep(3);
  let rows = await selectItemRows(app);
  const sb = await searchBy(app);
  await app.note(`${what}: search-by '${sb.now}' (options ${JSON.stringify(sb.opts)}); rows for '${text}': ${JSON.stringify(rows.slice(0, 8))}`);
  if (!app.failed && !rows.some((r) => r.includes(item))) {
    const code = sb.opts.find((o) => /item\s*code/i.test(o));
    if (code && code !== sb.now) {
      await app.note(`${what}: '${item}' is not listed with search-by '${sb.now}': search-by set to '${code}' and the code typed again`);
      await app.select(SEARCH_BY, code, { insideModal: true, note: `Search by ${code}` });
      await app.sleep(1);
      await app.fill('input#searchItems', text, { insideModal: true, note: `Type ${text} (search by ${code})` });
      await app.sleep(3);
      rows = await selectItemRows(app);
      await app.note(`${what}: rows for '${text}' by ${code}: ${JSON.stringify(rows.slice(0, 8))}`);
    }
  }
  return rows;
}

test('Automobile: Item code / alias search finds a spare part by part number → Item Code Required = Item code → QA_Brake_Pad with Item Code BP-1001 and stock → Sale Bill: type BP-1001 + Enter → the item loads → type BP-10 → the item is listed → Esc, nothing saved',
  { tag: ['@TC_MCAU_106', '@p3', '@masters', '@automobile'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_106', createsData: true });
  const item = ITEM;
  const code = CODE;
  try {
    await test.step(`Preconditions: QA Automobile; Item Code Required = Item code; item ${item} with Item Code ${code}, with stock (created when absent)`, async () => {
      await app.useCompany('QA Automobile');
      await app.ensureSetting('Item Code Required? = Item code');
      if (await f5.itemListed(app, item)) {
        const row = app.failed ? '' : await app.page.locator(`xpath=${f5.itemRowX(item)}`).first().innerText().catch(() => '');
        await app.note(`TEST DATA: ${item} is there (Item List row: ${row.replace(/\s+/g, ' ').trim()})`);
        await os.home(app);
      } else {
        await app.note(`TEST DATA: ${item} is missing: creating it with Item Code ${code} and opening stock ${OPENING}`);
        await f5.createItemForm(app);
        await app.assertVisible('#txtItemCode', { note: 'the Item Code box is shown' });
        await f5.itemBasics(app, item, code);
        const out = await f5.saveItemWithOpening(app, OPENING);
        if (!app.failed) expect(out, `test data: opening stock ${OPENING} of ${item} is saved`).toMatch(/Stock Updated Successfully|success/i);
        await os.home(app);
      }
    });

    await test.step(`1. Master > Inventory Master > Item: confirm ${item} has Item Code ${code}`, async () => {
      if (!app.failed) expect(await f5.itemListed(app, item), `${item} is in the Item List`).toBe(true);
      await f5.openItem(app, item);
      await app.assertValue('#txtItemCode', code, { note: `Item Code ${code}` });
      await f5.leaveItemForm(app);
      await os.home(app);
    });

    await test.step(`2. Sale > Bill (Alt+N); party ${PARTY}`, async () => {
      await os.newSaleBill(app);
      await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', PARTY, { insideModal: true, note: `Search ${PARTY}` });
      await app.sleep(2.5);
      const there = app.failed ? 1 : await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${PARTY}"]`).count();
      if (there) await os.pickParty(app, PARTY);
      else {
        await app.note(`TEST DATA: ${PARTY} is not in this company: creating it`);
        await os.createParty(app, PARTY);
      }
      await app.assertValue('[formcontrolname="ledgerName"]', PARTY);
    });

    await test.step(`3-4. In the Product cell type BP-1001 (here ${code}) and press Enter; read the item offered / loaded`, async () => {
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Product cell: open Select Item' });
      await app.waitText('Select Item');
      await app.sleep(1.5);
      const rows = await searchCode(app, code, item, `code ${code}`);
      await app.screenshot('TC_MCAU_106_code');
      if (!app.failed) expect(rows.some((r) => r.includes(item)), `typing ${code} offers ${item}`).toBe(true);
      // live F5_2 / F5_5 / F5_7 30-Dec-2026: with an item without stock, Enter and a double-click took nothing - the toast
      // said "Stock Not Available. Select Another Item" (hence the item with stock above). Enter is pressed as a user
      // does; when it takes nothing, a double-click on the row is tried and noted. The check is soft so step 5 (the BP-10
      // list) still runs; the test fails either way.
      const lineHas = async () => (app.failed ? 0 : app.page.locator(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`).count());
      const boxNow = async () => app.page.locator('ngb-modal-window input#searchItems').first().inputValue({ timeout: 2000 }).catch(() => '(no box)');
      const before = await boxNow();
      const mark = await f5.toastMark(app);
      await app.press('Enter', { note: `Enter (the search box holds '${before}')` });
      await app.sleep(3);
      const loaded = (await lineHas()) > 0;
      const after = loaded ? '(window closed)' : await boxNow();
      await app.note(`after Enter: line 1 has ${item}: ${loaded}; search box '${after}'; toasts: ${(await f5.notifierText(app)) || (await f5.toastsSince(app, mark)) || '(none)'}`);
      if (!loaded && !app.failed) {
        await app.screenshot('TC_MCAU_106_after_enter');
        await app.dblclick(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { optional: true, insideModal: true, note: `Double-click the row ${item} (to see whether it loads at all)` });
        await app.sleep(3);
        const dbl = (await lineHas()) > 0;
        await app.note(`double-click on the row: line 1 has ${item}: ${dbl}; toasts: ${(await f5.notifierText(app)) || (await f5.toastsSince(app, mark)) || '(none)'}; windows: ${(await f5.windowsText(app)).slice(0, 160) || '(none)'}`);
      }
      expect.soft(loaded, `typing ${code} and Enter loads ${item} on the line (box before Enter '${before}', after '${after}')`).toBe(true);
    });

    await test.step('5. Clear and type BP-10 (first characters only); read the list', async () => {
      // Select Item still open (nothing was taken): clear its box and type there, as the sheet says; else back to the
      // Product cell of line 1 (live F5_8 30-Dec-2026: after the item loads there is no line 2 yet - the line is not
      // complete) and open Select Item there again, as sales/TC_MCAU_070 changes a line's item
      const open = !app.failed && (await app.page.locator('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]').filter({ visible: true }).count()) > 0;
      if (!open) {
        for (let i = 0; i < 2 && !app.failed && (await app.page.locator('ngb-modal-window:visible').count()); i++) {
          await app.press('Escape', { note: 'Close the window the line opened' });
          await app.sleep(1);
        }
        await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell of line 1' });
        await app.sleep(1);
      }
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
      await app.waitText('Select Item');
      await app.sleep(1.5);
      const rows = await searchCode(app, 'BP-10', item, 'BP-10');
      await app.screenshot('TC_MCAU_106_partial');
      if (!app.failed) expect(rows.some((r) => r.includes(item)), `typing the first characters BP-10 lists ${item}`).toBe(true);
    });

    await test.step('6. Esc and answer Yes to close the bill without saving', async () => {
      await app.press('Escape', { note: 'Close Select Item' });
      await os.home(app);   // Esc + Yes on 'data will be lost'
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);   // the item keeps its stock (an item with stock cannot be deleted) and is reused next run
    });
  }
});
