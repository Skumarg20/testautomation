// TC_CMAS_170: Deactivating an unused scheme deletes it   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW scheme QA_Sch_Unused_<time> (Item - Free/Discount on QA_Item_Exempt, qty 2-100,
// (Same) Discount % 10, valid today only), never used in a bill. Made with the scheme steps that passed live in
// artifacts/verify/cases/TC_SALE_097.yaml (19-Nov-2026) and the side-menu search of masters/TC_GRBI_295 (passed).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet: 'QA Billing General, any QA trade company works').
// Settings: Sales Promotions = Yes (the fixture puts it back after the test).
// TODO live: the status filter (All / Active / DeActive) and the Deactivate toggle of the Action column have no known ids;
// they are found by the option text 'DeActive' and by title/class words (schememanagement.component.ts per the KB).
// Destructive: creates one scheme; the case itself deletes it (Deactivate); the clean-up deletes it if it is still there.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const ITEM = os.ITEM;
const YES = 'ngb-modal-window #btnYes >> visible=true';
const schemeRow = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${name}"]]`;
const LIST_SEARCH = 'xpath=(//input[contains(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]';
const STATUS = 'xpath=(//select[option[normalize-space()="DeActive"]])[1]';
const DEACTIVATE = (name: string) => `xpath=(${schemeRow(name)}//*[self::button or self::a or self::span or self::i or self::input or self::label]`
  + '[contains(translate(@title,"DEACTIVE","deactive"),"deactiv") or contains(translate(@class,"DEACTIVE","deactive"),"deactiv")'
  + ' or contains(@class,"toggle") or contains(@class,"switch")])[1]';

/** Master > Sales Promotions by the side-menu search (masters/TC_GRBI_295, passed). */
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

/** Item - Free/Discount scheme on QA_Item_Exempt, qty 2-100, (Same) Discount % 10, today (TC_SALE_097 steps, verified live). */
async function createScheme(app: App, name: string): Promise<void> {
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
  await app.select('#drp-offertype-0', '(Same) Discount %', { note: 'Offer (Same) Discount %' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  await app.fill('#txt-freequantity-0', '10', { insideModal: true, note: 'Offer value 10' });
  await app.press('Enter');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true, optional: true, note: 'Close the item window that opens for the next line' });
  await app.sleep(1);
  await app.press('F10', { note: 'Save the scheme' });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  await app.assertVisible(`xpath=${schemeRow(name)}[contains(.,"Active")]`, { note: 'New scheme listed, Active' });
}

test('Deactivating an unused scheme deletes it → new scheme never used in a bill → Sales Promotions, Active, search → Deactivate + confirm → \'Record deleted successfully.\' → not found under All, Active or DeActive',
  { tag: ['@TC_CMAS_170', '@p2', '@masters', '@scheme'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_170', createsData: true });
  const sch = os.freshName('QA_Sch_Unused');
  let said = '';

  try {
    await test.step('Precondition: Sales Promotions = Yes; scheme QA_Sch_Unused exists and was never used in any sale bill', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Sales Promotions = Yes');
      await createScheme(app, sch);
    });

    await test.step('1-2. Open Master > Sales Promotions, status filter Active; search QA_Sch_Unused', async () => {
      await openSchemes(app);
      const n = await filter(app, 'Active', sch);
      if (!app.failed) expect(n, `${sch} is listed under Active before the Deactivate`).toBe(1);
    });

    await test.step('3. In the Action column click Deactivate (activate/deactivate toggle) and confirm', async () => {
      const t0 = await pageNow(app.page);
      await app.click(`xpath=${schemeRow(sch)}`, { note: `Row ${sch}` });
      await app.click(DEACTIVATE(sch), { note: 'Action: Deactivate' });
      await app.sleep(1.5);
      await app.click(YES, { insideModal: true, note: 'Confirm: Yes' });
      await app.sleep(3);
      said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
    });

    await test.step('4. Read the message', async () => {
      await app.note(`The app said: ${said || '(nothing)'}`);
      if (!app.failed) expect(said, "message 'Record deleted successfully.'").toMatch(/Record deleted successfully/i);
      // QUESTION: the sheet asks to record as an open question whether deleting on Deactivate is intended
      // (KB user-tds-ims-loyalty-scheme.md#6-1-part-2: no sale lines -> isactive 2 + soft delete).
    });

    await test.step('5. Switch the status filter to All, then Active, then DeActive and search QA_Sch_Unused each time', async () => {
      for (const s of ['All', 'Active', 'DeActive'] as const) {
        const n = await filter(app, s, sch);
        await app.note(`${s}: ${n} row(s) of ${sch}`);
        if (!app.failed) expect(n, `${sch} is not found under ${s} (soft deleted)`).toBe(0);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await openSchemes(app);
      await app.select(STATUS, 'All', { optional: true });
      await app.sleep(2);
      await app.fill(LIST_SEARCH, sch, { optional: true });
      await app.sleep(2);
      await app.click(`xpath=${schemeRow(sch)}//button[contains(@class,"del")]`, { optional: true, note: `Delete ${sch} if it is still there` });
      await app.click(YES, { optional: true, insideModal: true });
      await app.sleep(2);
      await os.home(app);
    });
  }
});
