// TC_CPUR_157: 'M.R Required In Stock Issue' = Yes asks the M.R. in Stock Issue   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; trade:all). Setting 'M.R Required In Stock Issue' (ddl4520) = Yes with app.ensureSetting;
// the fixture sets it back afterwards (sheet step 7).
// Test data: item QA_Item_GST12 (lib/testData ensureItem when missing) - one piece is issued and the issue is deleted at the
// end; party QA_Party_Debtor when the party is asked (created from Select Party when missing). M.R.: QA_MR_1 when it is in
// the M.R. list (sheet "e.g."), else the first M.R. of the list. QUESTION: no M.R. master create screen is known to this
// script; with an empty M.R. list step 6 fails.
// QUESTION: the sheet marks it UNVERIFIED whether M.R. is mandatory or only shown. The setting is "M.R Required", so the spec
// asserts the sheet's mandatory branch: the save stops with 'Please enter M.R. Name' and nothing is saved (item stock
// unchanged); with the M.R. filled the issue saves (stock - 1).
// Screens: Sale > Stock Issue (+), item line, F10 twice, 'Select Format' print window Close, Stock Issue List row menu Delete
// 'Do you want to delete this' Yes - all as sales/TC_SALE_058 (passed, QA Billing General). The M.R. box is found by its
// label text (starts with "M.R"): TODO live.
// Destructive: saves one Stock Issue (1 x QA_Item_GST12) and deletes it at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const COMPANY = 'QA Billing General';
const ITEM = 'QA_Item_GST12';
const PARTY = 'QA_Party_Debtor';
const MR_BOX = 'xpath=(//*[starts-with(normalize-space(text()),"M.R")]/following::input[1])[1]';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test("'M.R Required In Stock Issue' = Yes asks the M.R. in Stock Issue → M.R. field shown → save without M.R.: 'Please enter M.R. Name', nothing saved → with QA_MR_1 the issue saves",
  { tag: ['@TC_CPUR_157', '@p3', '@inventory', '@stock-issue', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_157', createsData: true });
  let s0: number | null = null;
  let challan = '';
  let saved = false;

  try {
    await test.step("Precondition: QA Billing General; 'M.R Required In Stock Issue' = Yes; item stock noted", async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Stock Issue = Yes');
      await app.ensureSetting('M.R Required In Stock Issue = Yes');
      await td.ensureItem(app, ITEM);
      s0 = await td.itemStock(app, ITEM);
      halt(app);
      expect(s0, `${ITEM} has stock to issue 1 (Item List)`).toBeGreaterThanOrEqual(1);
    });

    await test.step('1. Open Sale > Stock Issue and click (+)', async () => {
      await os.home(app);
      await app.openScreen('sale_stock_issue', { note: 'Sale > Stock Issue (+)' });
      await app.sleep(2);
    });

    await test.step('2. Pick party QA_Party_Debtor if asked', async () => {
      if (!app.failed && await os.seen(app, 'Select Party')) {
        await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', PARTY, { insideModal: true, note: `Search ${PARTY}` });
        await app.sleep(2.5);
        const there = await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${PARTY}"]`).count().catch(() => 0);
        if (!there) await os.createParty(app, PARTY);
        else await os.pickParty(app, PARTY);
      }
    });

    await test.step('3. Look for the M.R. field in the header', async () => {
      await app.screenshot('TC_CPUR_157_header');
      halt(app);
      expect(await app.page.locator(MR_BOX).first().isVisible().catch(() => false), 'The M.R. field is shown in Stock Issue').toBe(true);
      challan = (await app.page.locator('[formcontrolname="entryNo"]').first().inputValue().catch(() => '')).trim();
      await app.note(`Challan No. of this issue: ${challan}`);
    });

    await test.step('4. Leave M.R. empty, add QA_Item_GST12 qty 1', async () => {
      await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { note: 'Product cell opens Select Item' });
      await app.waitText('Total no of items');
      await app.sleep(2);
      await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
      await app.sleep(2.5);
      await app.press('Enter', { target: 'input#searchItems' });
      await app.sleep(2);
      await app.press('Control+a', { target: '#txt-quantity-0', note: 'Qty' });
      await app.press('1', { target: '#txt-quantity-0' });
      await app.press('Enter', { target: '#txt-quantity-0' });
      await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
      await app.press('Enter', { target: '#txt-discount1-0' });
      await app.clickText('Challan No.', { note: 'Leave the grid' });
    });

    await test.step('5. Click Save (F10 / End)', async () => {
      const toasts = os.watchToasts(app);
      await app.press('F10');
      await app.sleep(2);
      await app.press('F10', { unlessText: 'Please enter M.R' });
      await app.sleep(3);
      const said = `${await toasts()} ${await windows(app)}`;
      await app.note(`save without M.R.: ${said}`);
      await app.screenshot('TC_CPUR_157_no_mr');
      halt(app);
      expect(said, "saving without it stops with 'Please enter M.R. Name'").toMatch(/Please enter M\.?\s?R\.? Name/i);
      expect(await os.seen(app, 'Select Format'), 'nothing is saved (no print window)').toBe(false);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok"]', { insideModal: true, optional: true, note: 'Close the message' });
      await app.sleep(1);
    });

    await test.step('6. If stopped, fill M.R. = QA_MR_1 and Save again', async () => {
      await app.click(MR_BOX, { note: 'M.R.' });
      await app.press('Space', { target: MR_BOX, note: 'M.R. list' });
      await app.sleep(2);
      const mr = await pickMr(app);
      await app.note(`M.R. picked: ${mr}`);
      halt(app);
      expect(mr, 'an M.R. is in the list').toBeTruthy();
      expect((await app.page.locator(MR_BOX).first().inputValue().catch(() => '')).trim(), 'the M.R. is filled').toBe(mr);
      await app.press('F10');
      await app.sleep(2);
      await app.press('F10', { unlessText: 'Select Format' });
      await app.waitText('Select Format', { note: 'With QA_MR_1 filled the issue saves (print window)' });
      saved = true;
      await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true, note: 'Close the print window' });
      await app.sleep(2);
      const s1 = await td.itemStock(app, ITEM);
      halt(app);
      expect(s1, 'the saved issue took 1 from the stock').toBe((s0 as number) - 1);
    });

    await test.step('7. Set the setting back afterwards', async () => {
      // the fixture puts 'M.R Required In Stock Issue' back to the value it had before the test
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (saved && challan) await deleteIssue(app, challan);
      await os.home(app);
    });
  }
});

/** Text of every open window. */
async function windows(app: App): Promise<string> {
  return (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');
}

/** In the open M.R. list: QA_MR_1 when listed, else the first row; Enter. Returns the name taken ('' when none). */
async function pickMr(app: App): Promise<string> {
  if (app.failed) return '';
  const want = app.page.locator('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_MR_1"]').first();
  let name = '';
  if (await want.isVisible().catch(() => false)) name = 'QA_MR_1';
  else name = (await app.page.locator('xpath=(//ngb-modal-window//div[@role="row"][@row-index="0"]//div[@role="gridcell"])[1]').first().innerText().catch(() => '')).trim();
  if (!name) return '';
  await app.click(`xpath=(//ngb-modal-window//div[@role="gridcell"][normalize-space()="${name}"])[1]`, { insideModal: true, note: `M.R. ${name}` });
  await app.press('Enter');
  await app.sleep(1.5);
  return name;
}

/** Clean-up: Sale > Stock Issue list -> row of Challan No. `no` -> three dots -> Delete -> Yes. */
async function deleteIssue(app: App, no: string): Promise<void> {
  await app.click('xpath=//span[contains(@class,"lft-toggle-bar")]', { optional: true, note: 'Side menu' });
  await app.sleep(1);
  await app.clickText('Stock Issue', { note: 'Sale > Stock Issue (list)' });
  await app.waitText('Stock Issue List');
  await app.sleep(3);
  await app.click(`xpath=${pur.listRow(no)}//div[@col-id="1"]//button[3]`, { note: `Three dots of issue ${no}` });
  await app.clickText('Delete');
  await app.waitText('Do you want to delete this');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Delete the stock issue' });
  await app.sleep(3);
}
