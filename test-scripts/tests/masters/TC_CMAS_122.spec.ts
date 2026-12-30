// TC_CMAS_122: Rack Management assigns racks to items store-wise   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (steps / expected below).
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 512 (Priyanka Dixit, 28-12-2026):
//   remark "Test by other tester" (she did not run it herself).
// Company: QA Grocery instead of the sheet's QA Billing General ('any QA test company works'): the Rack setting is ON by
//   default for Grocery (profile id 21) and OFF for Billing General; 'Rack Master' (select#ddl1018) = Yes is still made sure
//   with ensureSetting (the fixture puts any change back).
// Screens (live probe 28-Dec-2026, QA Grocery): Master / Inventory Master / Rack - 'Rack List' (empty company: 'No Rack Created
//   Yet' + '+ Create Rack'), Create/F2 opens 'Create Rack' with Store Name #storeNameDrp (default Main Store) and Rack #name,
//   #btn-Save F10. Master / Inventory Master / Rack Management (/rack-management): search #SearchBox, grid columns Item Name
//   (Product) / Packing / Company Name / Rack No. (rackNo, a 'Select Rack' link per row), Import / Export icons, #btnSave
//   'F10 Update', #btnClose. Save = POST item/branchrackmanagementsave (rackmanagement.component.ts:213).
// Test data the script makes itself: rack QA_Rack_1 in Main Store (created only when missing, kept) and a NEW item
//   QA_Item_RK122_<ddHHmmss> (stands for the sheet's QA_Item_GST12, so the shared item's rack is never changed); the item is
//   deleted at the end.
// Destructive: saves a rack for the new item (deleted again); QA_Rack_1 is kept for the next run.
// Written 28-Dec-2026; live status: see artifacts/tracker_2026-12-28/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import * as pm from '../../lib/priyankaMastersSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Grocery';
const RACK = 'QA_Rack_1';
const STORE = 'Main Store';
const ROW = (n: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${n}"]]`;

/** Rack QA_Rack_1 in Main Store exists (Rack master: F2, Store Name default Main Store, Rack, F10) - created when missing. */
async function ensureRack(app: App): Promise<void> {
  await pm.menu(app, 'Rack', 'Master / Inventory Master / Rack');
  await app.sleep(1);
  if (await app.page.locator(pm.LIST_SEARCH).first().isVisible().catch(() => false)) {
    await app.fill(pm.LIST_SEARCH, RACK, { optional: true, note: `Search ${RACK}` });
    await app.sleep(2.5);
  }
  if (await app.page.locator(`xpath=${ROW(RACK)}`).count().catch(() => 0)) {
    await app.note(`Rack ${RACK} exists`);
    return;
  }
  await app.press('F2', { note: `Create Rack ${RACK} (missing test data)` });
  await app.waitText('Create Rack');
  await app.sleep(1.5);
  await app.assertValue('#storeNameDrp', STORE, { note: 'Store Name defaults to Main Store' });
  await app.fill('#name', RACK, { note: `Rack ${RACK}` });
  const t0 = await pageNow(app.page);
  await app.click('#btn-Save', { insideModal: true, note: 'F10 Save' });
  await app.sleep(3);
  const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
  await app.note(`Rack save: ${said || '(nothing)'}`);
  expect(said, `rack ${RACK} is saved`).toMatch(/success/i);
  await pm.closeWindow(app);
}

async function rackManagement(app: App, item: string): Promise<void> {
  await pm.menu(app, 'Rack', 'Master / Inventory Master / Rack Management');
  await app.waitText('Rack Management');
  await app.sleep(3);
  await app.fill('#SearchBox', item, { note: `Pick item ${item} (search)` });
  await app.sleep(3);
}

/** The Rack No. cell of the item's row ('Select Rack' when none is set). */
async function rackOf(app: App, item: string): Promise<string> {
  const row = await pm.gridRow(app, item);
  await app.note(`Rack Management row of ${item}: ${JSON.stringify(row)}`);
  if (!row) return '';
  const k = Object.keys(row).find((h) => /rack/i.test(h)) ?? '';
  return row[k] ?? '';
}

test('Rack Management assigns racks to items store-wise → Rack Management → pick the item → rack picker shows a Store column → QA_Rack_1 (Main Store) → Update → reopened: the item shows rack QA_Rack_1',
  { tag: ['@TC_CMAS_122', '@p3', '@masters', '@rack'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_122', createsData: true });
  const item = os.freshName('QA_Item_RK122');
  let pickerHeads: string[] = [];

  try {
    await test.step('1. Log in and open the company (QA Grocery); Rack Master = Yes; rack QA_Rack_1 in Main Store and a new item exist', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Rack Master = Yes');
      await ensureRack(app);
      await td.ensureItem(app, item);
    });

    await test.step('2-3. Open Master > Inventory Master > Rack Management; pick the item', async () => {
      await rackManagement(app, item);
      await pm.describeScreen(app, 'Rack Management');
      const before = await rackOf(app, item);
      expect(await app.page.locator(`xpath=${ROW(item)}`).count(), `Rack Management lists ${item}`).toBeGreaterThan(0);
      expect(before, `${item} has no rack yet`).toMatch(/^(select rack)?$/i);
    });

    await test.step('4. Open the rack picker and look at its columns', async () => {
      await app.click(`xpath=(${ROW(item)}//div[@col-id="rackNo"])[last()]`, { note: 'Rack No. cell' });
      await app.sleep(1);
      if (!(await app.page.locator('ngb-modal-window:visible').count())) {
        await app.click(`xpath=(${ROW(item)}//*[normalize-space()="Select Rack"])[last()]`, { optional: true, note: "'Select Rack'" });
        await app.sleep(2);
      }
      if (!(await app.page.locator('ngb-modal-window:visible').count())) {
        await app.press('Enter', { note: 'Enter on the Rack No. cell' });
        await app.sleep(2);
      }
      await pm.describeScreen(app, 'Rack picker');
      pickerHeads = (await pm.gridColumns(app, true)).map((c) => c[1]);
      await app.screenshot('TC_CMAS_122_picker');
      expect(await app.page.locator('ngb-modal-window:visible').count(), 'the rack picker opens').toBeGreaterThan(0);
      expect(pickerHeads.some((h) => /store/i.test(h)), `the rack picker shows a Store column (columns: ${pickerHeads.join(' | ')})`).toBe(true);
    });

    await test.step('5. Click the row QA_Rack_1 (Main Store)', async () => {
      const pick = `xpath=(//ngb-modal-window//div[@role="row"][.//*[normalize-space()="${RACK}"]][.//*[normalize-space()="${STORE}"]])[1]`;
      const any = `xpath=(//ngb-modal-window//div[@role="row"][.//*[normalize-space()="${RACK}"]])[1]`;
      const sel = (await app.page.locator(pick).count()) ? pick : any;
      await app.click(sel, { insideModal: true, note: `${RACK} (${STORE})` });
      await app.sleep(1);
      if (await app.page.locator('ngb-modal-window:visible').count()) {
        await app.press('Enter', { note: 'Enter (take the rack)' });
        await app.sleep(1.5);
      }
      const now = await rackOf(app, item);
      expect(now, `the row of ${item} shows ${RACK}`).toContain(RACK);
    });

    await test.step('6. Save (F10 Update)', async () => {
      const t0 = await pageNow(app.page);
      await app.click('#btnSave', { note: 'F10 Update' });
      await app.sleep(4);
      const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
      await app.note(`After Update: ${said || '(nothing)'}`);
      expect(said, 'Update is saved').toMatch(/success|updated|saved/i);
    });

    await test.step('7. Reopen Rack Management for the item and read the rack', async () => {
      await rackManagement(app, item);
      const after = await rackOf(app, item);
      await app.screenshot('TC_CMAS_122_after');
      expect(after, `${item} shows rack ${RACK} for ${STORE} after saving`).toContain(RACK);
    });
  } finally {
    await app.cleanup(async () => {
      await pm.closeWindow(app);
      await pm.home(app);
      await pm.deleteItem(app, item);
      await pm.home(app);
    });
  }
});
