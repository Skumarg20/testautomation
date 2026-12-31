// TC_CHEM_136: Prohibited salt: its items cannot be billed   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word). Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 493
// (Priyanka Dixit, 24-12-2026: "Working fine").
// Company: QA Chemist (business type 5).
// Test data the script makes itself (fresh names, never an earlier case's data):
//   - salt QA_SALT_BAN_<time> (made with Prohibited = No; the test's step 2 sets it to Yes) and item QA_BAN_ITEM_<time> with
//     that salt and stock 10 (lib/testData buyBatch, bought BEFORE the salt is prohibited);
//   - a control salt QA_SALT_OK_<time> (not prohibited) and item QA_OK136_<time> with stock, for expected 3 ("items of other
//     salts can still be billed");
//   - the party QA_Party_Debtor (sheet) is taken when the company has it, else created once (standing QA party).
// Setting: the Create Item screen setting 'Salt Required ?' must be Yes to give an item a salt; when it is not, it is set to
// Yes and put back at the end (Settings icon #aControlRoomSetting, Esc saves - masters/TC_CHEM_133).
// Screens: Salt List / Modify Salt (pencil), More Info #purpose, the 'Prohibited' select, F10 Update; Create Item salt box
// input#salt; the sale bill Product cell and 'Select Item' (lib/trackerF2Steps.offerItem).
// Message (sheet, careportal:307366): 'Item Prohibited From Salt' (server ItemMasterDal.IsItemProhibited result 2 = salt).
// live 30-Dec-2026 (runs/base): the F10 KEY pressed in the Salt box opens 'Select Salt' again and nothing is saved, so items
// are saved with the form's 'F10 Save' button (lib/trackerF2Steps.saveItem).
// Destructive: creates two salts, two items and two purchase bills (stock); the sale bill is closed without saving. The
// clean-up deletes the purchase bills, then the items, then the salts (all made by this run).
// Written 16-Dec-2026 from the sheet steps; reworked 30-Dec-2026 by tracker agent F2 after the baseline run.
// Live status 31-Dec-2026: PASS - runs/F2_5/ajay/TC_CHEM_136-2 (00:04-00:18, QA Chemist, login ajay): 'Item Prohibited From
//   Salt!', not added; the other salt's item is added (artifacts/tracker_2026-12-30/STATUS_F2.md).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import * as f2 from '../../lib/trackerF2Steps';
import * as m8 from '../../lib/trackerM8Steps';

const CO = 'QA Chemist';
const PARTY = 'QA_Party_Debtor';
const SALT_ROW = 'xpath=(//*[starts-with(normalize-space(text()),"Salt Required")]/ancestor::*[.//select][1])[1]';
const SALT_SELECT = `${SALT_ROW}//select`;
const M = 'ngb-modal-window';

const selected = async (app: App, sel: string) => app.page.locator(sel).first()
  .evaluate((e) => { const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim(); }).catch(() => '');

/** Create Item settings: 'Salt Required ?' = `want`. Returns the value before. */
async function saltRequired(app: App, want: string): Promise<string> {
  await f2.openCreateItem(app);
  await app.click('#aControlRoomSetting', { note: 'Create Item: Settings icon' });
  await app.sleep(1.5);
  const before = await selected(app, SALT_SELECT);
  if (before && before !== want) await app.select(SALT_SELECT, want, { note: `'Salt Required ?' = ${want} (was ${before})` });
  await app.press('Escape', { note: 'Esc saves the settings' });
  await app.sleep(2);
  await m8.leaveItemForm(app);
  await app.note(`'Salt Required ?' was ${before || '?'}`);
  return before;
}

test('Prohibited salt: its items cannot be billed → own salt with an item in stock → Modify Salt: Prohibited = Yes, Update → Sale bill: the item is refused with "Item Prohibited From Salt" and not added → an item of another salt is still added',
  { tag: ['@TC_CHEM_136', '@p2', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_136', createsData: true });
  const saltBan = os.freshName('QA_SALT_BAN');
  const saltOk = os.freshName('QA_SALT_OK');
  const banItem = os.freshName('QA_BAN_ITEM');
  const okItem = os.freshName('QA_OK136');
  const t = f2.hms();
  const batchBan = `BN${t}`;
  const batchOk = `OK${t}`;
  const supplier = 'QA_Supplier';
  let before = '';
  const bought: string[] = [];

  try {
    await app.useCompany(CO);
    // preconditions (test data): two salts, 'Salt Required ?' = Yes, two items with stock
    await f2.createSalt(app, saltBan);
    await f2.createSalt(app, saltOk);
    before = await saltRequired(app, 'Yes');
    await f2.createItem(app, banItem, saltBan);
    await f2.createItem(app, okItem, saltOk);
    await td.buyBatch(app, { item: banItem, batch: batchBan, mmyy: '1228', qty: 10, supplier });
    if (!app.failed) bought.push(f2.batchInvoice(batchBan));
    await td.buyBatch(app, { item: okItem, batch: batchOk, mmyy: '1228', qty: 10, supplier });
    if (!app.failed) bought.push(f2.batchInvoice(batchOk));

    await test.step('1. Open Master > Inventory Master > Salt', async () => {
      await f2.saltList(app);
    });

    await test.step('2. Find QA_SALT_BAN, click Modify (F3), set Prohibited = Yes, click Update', async () => {
      await f2.modifySalt(app, saltBan);
      const box = await f2.saltSelect(app, 'Prohibited', 'Prohibited');
      await app.select(box, 'Yes', { note: 'Prohibited = Yes' });
      const said = await f2.saveSaltForm(app, 'Update');
      if (!app.failed) expect(said, 'the salt is updated').toMatch(/successfully/i);
      // read back: the salt keeps Prohibited = Yes
      await f2.modifySalt(app, saltBan);
      const now = await selected(app, await f2.saltSelect(app, 'Prohibited', 'Prohibited'));
      await app.note(`${saltBan}: Prohibited = ${now}`);
      if (!app.failed) expect(now, `${saltBan} is Prohibited = Yes after Update`).toBe('Yes');
      await app.click('#btn-Close', { optional: true, insideModal: true, note: 'Close' });
      await app.click('#btnYes', { optional: true, insideModal: true });
    });

    await test.step('3-4. Open Sale > Bill > Create (Alt+N); pick party QA_Party_Debtor', async () => {
      await f2.saleBill(app, PARTY);
    });

    let said = '';
    await test.step('5. In the Item cell type QA_BAN_ITEM and press Enter to select it', async () => {
      said = await f2.offerItem(app, banItem);
    });

    await test.step('6. Read the alert and click OK', async () => {
      await app.screenshot('TC_CHEM_136_alert');
      if (!app.failed) expect(said, "alert 'Item Prohibited From Salt' when the prohibited item is selected").toMatch(/Item Prohibited From Salt/i);
      await app.click(`xpath=(//${M}//button[@id="btnYes" or normalize-space()="OK" or normalize-space()="Ok"])[last()]`, { insideModal: true, optional: true, note: 'OK' });
      await app.sleep(2);
    });

    await test.step('7. Look at the item grid', async () => {
      await app.press('Escape', { optional: true, ifText: 'Total no of items', note: 'close the item list if it is still open' });
      await app.press('Escape', { optional: true, ifText: 'Closing Qty.', note: 'close the batch window if it opened' });
      await app.sleep(1);
      const lines = await f2.gridItems(app);
      await app.note(`grid after the prohibited item: ${lines.join(' | ') || '(empty)'}`);
      if (!app.failed) expect(lines.some((l) => l.includes(banItem)), `${banItem} is NOT added to the grid (row stays empty)`).toBe(false);
      // expected 3: an item of a salt that is not prohibited can still be billed
      const ok = await f2.offerItem(app, okItem);
      if (!app.failed) expect(ok, `${okItem} (salt ${saltOk}, not prohibited) is not refused`).not.toMatch(/prohibit|banned/i);
      // live 31-Dec-2026 (F2_5 round 5): the item went straight onto line 1 with no batch window (one batch); the batch
      // window is not part of the expected result - the grid check below is
      await f2.takeBatch(app, 1);
      const after = await f2.gridItems(app);
      await app.note(`grid after ${okItem}: ${after.join(' | ')}`);
      await app.screenshot('TC_CHEM_136_grid');
      if (!app.failed) expect(after.some((l) => l.includes(okItem)), `${okItem} is added to the grid`).toBe(true);
    });

    await test.step('8. Press Esc and close the bill without saving', async () => {
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await m8.leaveItemForm(app);
      await os.home(app);
      for (const inv of bought) await f2.deletePurchase(app, inv);
      await f2.removeItems(app, [banItem, okItem]);
      for (const s of [saltBan, saltOk]) await f2.deleteSalt(app, s);
      if (before && before !== 'Yes') {
        await f2.openCreateItem(app);
        await app.click('#aControlRoomSetting', { note: 'Settings icon' });
        await app.sleep(1.5);
        await app.select(SALT_SELECT, before, { note: `put back 'Salt Required ?' = ${before}` });
        await app.press('Escape');
        await app.sleep(2);
        await m8.leaveItemForm(app);
      }
      await os.home(app);
    });
  }
});
