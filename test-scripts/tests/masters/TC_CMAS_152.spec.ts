// TC_CMAS_152: Item wise Discount Excel export and import   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (steps / expected below).
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 518 (Priyanka Dixit, 28-12-2026):
//   "Working fine".
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any trade works').
// Screen (code KB, system-kb/modules/master.md + item-and-pricing-masters.md 6.4): Master > Discount Master > Item wise
//   Discount (ItemWiseDiscountComponent), search box #SearchBox, columns Item Code / Item Name / Packing / Item Disc 1 % /
//   Item Disc 2 / Volume Disc. 1 / Volume Disc 2, Import and Export icons. Export = POST MargExcelDataExport/BranchItemDiscount
//   ('Branch Item Wise Discount.xlsx'); Import reads an .xlsx with the same columns, matches the item by item code, or packing
//   + name, or name, and shows failures in an error list ("Record is not found", "Numeric values only are allowed" ...).
// Test data the script makes itself: a NEW item QA_Item_IWD152_<ddHHmmss> (stands for the sheet's QA_Item_GST12, whose
//   discount would otherwise change for every other test), Item Disc 1 % = 0; deleted at the end.
// The imported file: the exported file's header row + the row of this run's item with Item Disc 1 % = 6 (the other rows are
//   left out so that an import never rewrites the discounts of other items). Written with lib/xlsxFile.writeXlsx.
// Destructive: creates and deletes one item; nothing else is changed (the page is left without Update when the import only
//   fills the grid).
// Written 28-Dec-2026; live status: see artifacts/tracker_2026-12-28/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import * as pm from '../../lib/priyankaMastersSteps';
import { writeXlsx } from '../../lib/xlsxFile';
import { getToasts, pageNow } from '../../lib/safety';

const ICON = (word: string) => `xpath=(//*[self::a or self::button or self::span or self::i][@title="${word}" or @ngbtooltip="${word}"][not(ancestor::ngb-modal-window)])[1]`;
const DISC1 = /^item\s*disc\.?\s*1\s*%?$/i;
const num = (s: string | undefined) => parseFloat(String(s ?? '').replace(/,/g, ''));

async function openItemWiseDiscount(app: import('../../lib/app').App): Promise<void> {
  await pm.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Item wise', { insideModal: true, note: 'Menu search: Item wise' });
  await app.sleep(2);
  await app.click('xpath=(//p[contains(normalize-space(),"Discount Master") and contains(normalize-space(),"Item wise Discount")])[1]', { insideModal: true, note: 'Master / Discount Master / Item wise Discount' });
  await app.waitText('Item Disc');
  await app.sleep(3);
}

async function search(app: import('../../lib/app').App, item: string): Promise<void> {
  await app.fill('#SearchBox', item, { note: `Search ${item}` });
  await app.sleep(3);
}

test("Item wise Discount Excel export and import → Item wise Discount → Export: the file holds the grid rows → Item Disc 1 % of the item = 6 in the file → Import the file → the item's row shows Item Disc 1 % = 6",
  { tag: ['@TC_CMAS_152', '@p3', '@masters', '@discount', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_152', createsData: true });
  const item = os.freshName('QA_Item_IWD152');
  let rows: string[][] = [];
  let exported = '';
  let t0 = 0;

  try {
    await test.step('0. Open QA GST Billing General; a new item for the case (Item Disc 1 % = 0)', async () => {
      await app.useCompany(os.COMPANY);
      await td.ensureItem(app, item);
    });

    await test.step('1. Open Master > Discount Master > Item wise Discount', async () => {
      await openItemWiseDiscount(app);
      const cols = await pm.gridColumns(app);
      await app.note(`Grid columns: ${cols.map((c) => `${c[0]}=${c[1]}`).join(' | ')}`);
      await pm.describeScreen(app, 'Item wise Discount');
      expect(cols.some((c) => DISC1.test(c[1])), 'the grid has the Item Disc 1 % column').toBe(true);
      await search(app, item);
      const row = await pm.gridRow(app, item);
      await app.note(`Grid row of ${item}: ${JSON.stringify(row)}`);
      expect(row, `the grid lists ${item}`).not.toBeNull();
    });

    await test.step('2. Click Export; open the Excel file', async () => {
      t0 = await pageNow(app.page);
      await app.download(ICON('Export'), { timeoutMs: 90000, note: 'Export' });
      exported = String(app.vars.download ?? '');
      await app.note(`Downloaded: ${exported}`);
      expect(exported, 'an Excel file is downloaded').toMatch(/\.xlsx?$/i);
      rows = pm.readXlsxRows(exported);
      await app.note(`Excel rows: ${rows.length}; header: ${JSON.stringify(rows[0])}; row of ${item}: ${JSON.stringify(rows.find((r) => r.includes(item)))}`);
      const head = rows[0] ?? [];
      for (const re of [/item\s*name|product/i, DISC1, /item\s*disc\.?\s*2/i]) {
        expect(head.some((h) => re.test(h.trim())), `the file has the grid column ${re}`).toBe(true);
      }
      expect(rows.length, 'export holds the grid rows (more than the header)').toBeGreaterThan(1);
      expect(rows.some((r) => r.includes(item)), `export holds the grid row of ${item}`).toBe(true);
    });

    let file = '';
    await test.step('3. Change Item Disc 1 % of the item to 6 and save the file', async () => {
      const head = rows[0];
      const di = head.findIndex((h) => DISC1.test(h.trim()));
      const mine = rows.find((r) => r.includes(item))!.slice();
      while (mine.length < head.length) mine.push('');
      mine[di] = '6';
      // the cells are written as the export has them (text, empty Packing kept as an empty text cell, sheet
      // 'ItemWiseDiscount'): live 28-Dec-2026 a file whose empty Packing cell was left out was refused with 'Record is
      // not found' (the import matches Product + Packing in this company)
      const out = [head, mine];
      file = writeXlsx(exported.replace(/^.*[\\/]/, '').replace(/^\d+_/, '') || 'Branch Item Wise Discount.xlsx', out, { sheet: 'ItemWiseDiscount', keepEmpty: true });
      await app.note(`File to import: ${file}; rows ${JSON.stringify(out)}`);
    });

    await test.step('4. Click Import and choose the file', async () => {
      t0 = await pageNow(app.page);
      const taken = await pm.importFile(app, ICON('Import'), file, 'Import');
      const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
      await app.note(`After Import the app said: ${said || '(nothing)'}`);
      await pm.describeScreen(app, 'After Import');
      await app.screenshot('TC_CMAS_152_after_import');
      expect(taken, 'the Import icon takes the file').toBe(true);
      expect(said, 'no import error').not.toMatch(/not found|cannot be empty|numeric values only|error|failed/i);
      await pm.closeWindow(app);   // an import result list, when one is shown
    });

    await test.step('5. Read the item row', async () => {
      await search(app, item);
      const row = await pm.gridRow(app, item);
      await app.note(`Grid row of ${item} after the import: ${JSON.stringify(row)}`);
      await app.screenshot('TC_CMAS_152_row');
      const key = Object.keys(row ?? {}).find((k) => DISC1.test(k)) ?? '';
      expect(row, `the grid lists ${item}`).not.toBeNull();
      expect(num(row![key]), `after import ${item} shows Item Disc 1 % = 6`).toBe(6);
    });
  } finally {
    await app.cleanup(async () => {
      await pm.closeWindow(app);
      await app.press('Escape', { optional: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      // live 29-Dec-2026 (p30): the imported values are on the grid but not yet saved (bottom 'Update' button), so leaving
      // the page asks 'Discard Changes? Are you sure want to Discard Changes.' (Yes / No, no #btnYes) - Yes: nothing saved
      await app.press('Alt+h', { optional: true });
      await app.sleep(1.5);
      await app.click('xpath=//*[contains(.,"Discard Changes")]//button[normalize-space()="Yes"] >> visible=true', { optional: true, note: 'Discard Changes? Yes' });
      await app.sleep(1.5);
      await pm.home(app);
      await pm.deleteItem(app, item);
      // items of earlier runs of this case whose clean-up failed (29-Dec-2026: Alt+I not taken) - only this script makes
      // QA_Item_IWD152_<stamp> items
      await pm.itemList(app);
      await app.fill(pm.LIST_SEARCH, 'QA_Item_IWD152_', { note: 'Search QA_Item_IWD152_' });
      await app.sleep(3);
      const left = (await app.page.locator('xpath=//div[@role="row"]//div[@col-id="Product"][starts-with(normalize-space(),"QA_Item_IWD152_")]').allInnerTexts().catch(() => [] as string[]))
        .map((t) => t.trim()).filter((t) => /^QA_Item_IWD152_\d+$/.test(t) && t !== item);
      await app.note(`Left from earlier runs: ${left.join(', ') || '(none)'}`);
      for (const old of [...new Set(left)].slice(0, 5)) await pm.deleteItem(app, old);
      await pm.home(app);
    });
  }
});
