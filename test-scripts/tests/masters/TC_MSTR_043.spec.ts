// TC_MSTR_043: Multi Deletion of unused items and brands   (P2; scenario IM-27)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps, word for word in the steps).
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 482 (Priyanka Dixit): remark "Working fine".
// Expected (sheet): the list shows only items / brands with no billing in the current and previous FY; ticked items are
//   deleted and disappear from the Item List; items with bills are never listed or deleted.
// Code KB: NonWorkingDataComponent (MultiDeletion/NonWorkingData.component.ts): Delete type (Item, Company, Salt, HSN,
//   Category, Duplicate Item, ...), an agency filter for Item (onClickMultiSelection), Load = POST item/Allunuseditem
//   (ItemMasterDal.GetAllunusedItem leaves out items in purchase / sale details or with batch stock), Delete = the grid's
//   SELECTED rows (getSelectedNodes) to item/Removeunuseditem after 'Delete The Selected Record?'. The server does not
//   check again that the records are unused.
// SHARED QA COMPANY - SAFETY: the script makes its own throw-away brands and items with the per-run prefix QA-<ddHHmmss>-.
//   Before any tick the list must hold ONLY the script's rows: the screen's search box does not hide rows (live M8_3), so
//   the list is narrowed with the company filter ('--All Company--') to the own brand; if that is not possible the
//   delete is not done (stopped before Delete: Not automatable for that part). Then the own rows are ticked by name, the
//   ticked rows checked (all own, count = what was made), and a network guard lets item/Removeunuseditem through ONLY
//   with exactly the own linkids from the Load answer - anything else is aborted in the browser.
// Test data the script makes itself: brands (item companies) QA-<st>-Brand and QA-<st>-NoItemCo, items QA-<st>-Unused1 and
//   QA-<st>-Unused2 of brand QA-<st>-Brand (no bills). The case deletes them; whatever is left is deleted at the end
//   (items by prefix, then the brands from Master > Company).
// Items with bills: QA_Item_Exempt (QA data, sold by many cases) must never be in the Non-Working Item list, and brand
//   'Others' (its items have bills) never in the Non-Working company list.
// Company: QA GST Billing General (the sheet: QA Billing General, "any QA trade company works").
// Destructive: yes, but only on the records above.
// Live (runs M8_10-M8_12, 30-Dec-2026): the company filter opens with Space (NonWorkingData onKeyDownMultiSelect); the
//   delete request is POST v4.2/item/Removeunuseditem {delType, linkids} and goes through the app's service worker (a
//   page route misses it; the guard is a context route); no success toast after Yes (only the loader). 'Non-working
//   Company' has no company filter, so the brand delete stops before Delete (Not automatable part). Passed in M8_12.
// Written 30-Dec-2026 (tracker agent M8); live status: see artifacts/tracker_2026-12-30/STATUS_M8.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as m8 from '../../lib/trackerM8Steps';
import * as ors from '../../lib/outstandingReportSteps';

test('Multi Deletion of unused items and brands → own brand QA-<run>-Brand with items QA-<run>-Unused1/2 and an unused brand QA-<run>-NoItemCo → Utilities & Tools > Non Working Data → Non-Working Item → brand filter → Load: own unused items listed, QA_Item_Exempt (has bills) not → tick only the own items → Delete → Yes → gone from the Item List → Non-Working company → Load: own unused brands listed, Others not → tick only them → Delete → Yes → gone',
  { tag: ['@TC_MSTR_043', '@p2', '@masters', '@item-master', '@destructive'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_043', createsData: true });
  const st = m8.stamp();
  const prefix = `QA-${st}-`;
  const brand = `${prefix}Brand`;
  const noItemCo = `${prefix}NoItemCo`;
  const items = [`${prefix}Unused1`, `${prefix}Unused2`];
  const unused = m8.watchUnused(app);
  let mineItems: m8.UnusedRow[] = [];
  let mineCos: m8.UnusedRow[] = [];

  /**
   * Narrow the list to brand `co` with the company filter, check that it holds only own rows, tick each of `names`,
   * check the selection. Returns '' when it is safe to delete, else why not (nothing is deleted then).
   */
  const tickOwn = async (co: string, names: string[]): Promise<string> => {
    if (app.failed) return 'an earlier step failed';
    const filtered = await m8.agencyFilter(app, co);
    if (filtered) await m8.loadList(app, unused);
    if (!filtered) return 'the list has no company filter to narrow it to the own records';
    const why = await m8.onlyOwnRows(app, unused, (n) => n.startsWith(prefix));
    if (why) return why;
    for (const n of names) await m8.tickRow(app, n);
    const ticked = (await m8.gridRows(app)).filter((r) => r.selected);
    await app.note(`Ticked rows: ${JSON.stringify(ticked.map((r) => r.text.slice(0, 80)))}`);
    if (!app.failed) {
      expect(ticked.length, `exactly ${names.length} rows ticked`).toBe(names.length);
      expect(ticked.every((r) => r.text.includes(prefix)), 'every ticked row is the script\'s own').toBe(true);
    }
    return '';
  };

  /** Delete + Yes under the network guard (only `allowed` linkids may go out). Returns the messages. */
  const guardedDelete = async (allowed: number[]): Promise<void> => {
    if (app.failed) return;
    const g = await m8.guardRemove(app, allowed);
    const mark = await m8.toastMark(app);
    try {
      await app.click('xpath=//button[contains(normalize-space(),"Delete")][not(ancestor::ngb-modal-window)]', { note: 'Delete' });
      await app.waitText('Delete The Selected Record');
      await app.click('xpath=//ngb-modal-window//button[@id="btnYes" or normalize-space()="Yes"]', { insideModal: true, note: 'Yes' });
      await m8.waitGuard(app, g.state);
    } finally {
      await g.off();
    }
    const said = await m8.toastsSince(app, mark);
    await app.note(`Delete: guard ${JSON.stringify(g.state)}; messages: ${said || '(none)'}`);
    if (!app.failed) {
      expect(g.state.seen, 'the Delete request was sent').toBe(true);
      expect(g.state.allowed, `the Delete request carried only the own linkids ${JSON.stringify(allowed)} (sent ${JSON.stringify(g.state.ids)})`).toBe(true);
      // the sheet asks for no message; live M8_10 / M8_11 the screen showed only its loader after Yes (no success toast)
      // and re-loaded the list -> recorded above, the outcome is checked in the Item List (next step)
    }
  };

  try {
    await test.step('Precondition: QA GST Billing General; own brands QA-<run>-Brand and QA-<run>-NoItemCo; items QA-<run>-Unused1/2 of QA-<run>-Brand (no bills)', async () => {
      await app.useCompany(os.COMPANY);
      await ors.ensureAgency(app, brand);
      await ors.ensureAgency(app, noItemCo);
      for (const it of items) await m8.createItem(app, it, { agency: brand });
    });

    await test.step('1-2. Open Utilities & Tools > Non Working Data; select "Non-Working Item"', async () => {
      await m8.nonWorkingData(app);
      await m8.deleteType(app, 'Non-working Item');
    });

    await test.step('4 (all brands first). Load the list -> items with bills (QA_Item_Exempt) are not listed; the own unused items are', async () => {
      await m8.loadList(app, unused);
      const all = unused.last() ?? [];
      mineItems = all.filter((r) => items.includes(r.name));
      const billed = all.filter((r) => r.name === os.ITEM);
      await app.note(`Load (Item, all brands): ${all.length} rows; keys ${JSON.stringify(all[0]?.keys ?? [])}; own ${JSON.stringify(mineItems.map((r) => `${r.name}:${r.linkid}`))}; ${os.ITEM} listed ${billed.length}`);
      await app.screenshot('TC_MSTR_043_items_all');
      if (!app.failed) {
        expect(all.length, 'the Load answer was read').toBeGreaterThan(0);
        expect(billed.length, `${os.ITEM} (has bills) is never listed`).toBe(0);
        expect(mineItems.length, 'both own unused items are listed').toBe(2);
      }
    });

    await test.step('3-5. Click the company dropdown; in the agency list tick the own brand; load the list -> only its items; tick only the QA-<run>-Unused items', async () => {
      const why = await tickOwn(brand, items);
      await app.screenshot('TC_MSTR_043_items_brand');
      if (why && !app.failed) {
        test.info().annotations.push({ type: 'not-automatable', description: `Non-working Item: stopped before Delete: ${why}` });
        test.skip(true, `Not automatable - stopped before Delete: ${why}`);
      }
      mineItems = (unused.last() ?? []).filter((r) => items.includes(r.name));
      if (!app.failed) expect(mineItems.map((r) => r.name).sort(), `the narrowed list holds exactly the own items`).toEqual([...items].sort());
    });

    await test.step('6. Click "Delete" and confirm "Yes"', async () => {
      await guardedDelete(mineItems.map((r) => r.linkid));
      await app.screenshot('TC_MSTR_043_items_deleted');
    });

    await test.step('7. Search the deleted items in the Item List -> gone', async () => {
      await m8.itemList(app, prefix);
      const left = await Promise.all(items.map((n) => m8.rowCount(app, n)));
      await app.note(`Item List rows left: ${JSON.stringify(items.map((n, i) => `${n}=${left[i]}`))}`);
      if (!app.failed) expect(left.reduce((a, b) => a + b, 0), 'the ticked items disappear from the Item List').toBe(0);
    });

    await test.step('8. Repeat with "Non-Working company" for an unused brand -> own unused brands listed, Others (items with bills) not; tick only the own unused brand; Delete -> gone', async () => {
      await m8.nonWorkingData(app);
      await m8.deleteType(app, 'Non-working Company');
      await m8.loadList(app, unused);
      const all = unused.last() ?? [];
      mineCos = all.filter((r) => r.name === brand || r.name === noItemCo);
      const others = all.filter((r) => r.name === 'Others');
      await app.note(`Load (Company): ${all.length} rows; keys ${JSON.stringify(all[0]?.keys ?? [])}; own ${JSON.stringify(mineCos.map((r) => `${r.name}:${r.linkid}`))}; Others listed ${others.length}`);
      await app.screenshot('TC_MSTR_043_companies');
      if (!app.failed) {
        expect(others.length, "brand 'Others' (its items have bills) is never listed").toBe(0);
        expect(mineCos.some((r) => r.name === noItemCo), `the unused brand ${noItemCo} is listed`).toBe(true);
      }
      const why = await tickOwn(noItemCo, [noItemCo]);
      if (why) {
        // the item part above is done; the brand delete is not done in the shared company without a narrowed list
        test.info().annotations.push({ type: 'not-automatable', description: `Non-working company delete: stopped before Delete: ${why}` });
        await app.note(`Non-working company: NOT deleted (stopped before Delete): ${why}`);
        return;
      }
      const mineCo = (unused.last() ?? []).filter((r) => r.name === noItemCo);
      await guardedDelete(mineCo.map((r) => r.linkid));
      if (!app.failed) expect(await m8.agencyListed(app, noItemCo), `the deleted brand ${noItemCo} is gone from the Company list`).toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('Clean-up: own items and brands still there (when the case stopped before its Delete)', async () => {
        await m8.leaveItemForm(app);
        await os.home(app);
        await m8.removeByPrefix(app, prefix);
        for (const co of [brand, noItemCo]) await m8.deleteAgency(app, co);
        await os.home(app);
      });
    });
  }
});
