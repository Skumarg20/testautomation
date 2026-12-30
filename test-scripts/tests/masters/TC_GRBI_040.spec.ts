// TC_GRBI_040: Item master: Purchase Rate above M.R.P shows 'PRate should be less than or equal to M.R.P.'   (P2; QA GST Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it changed 'CR 4124' (a label the Control Room does not have)
// and checked 'not saved' only by the missing opening-stock question.
// Settings: the sheet wants 'Billing rate greater then M.R.P on sale' = default (2) or purchase setting 4163 = No.
// Code (createitem.component.ts rateValidation, prate valueChanges): the error is set only when Profiler
// BillingrategreaterthenMRP == 2 or MRPonpurchase == 'F'. Tracker row 528 (Priyanka Dixit, 28-12-2026): "Its working
// according to control room setting". So the test SETS 'Billing rate greater then M.R.P on purchase' = No (CR 4163, F) with
// ensureSetting (journaled: the fixture puts the company's own value back), as masters/TC_CHEM_035 does.
// Screens / selectors: Create Item fields as lib/testData.ensureItem (live 15-Dec-2026); M.R.P. #txtmrp, P.Rate #txtprate
// (createitem.component.ts, old script). HSN, Tax Category and Company are filled too, so the P.Rate error is the only
// thing that can stop the save (otherwise 'not saved' would prove nothing).
// Test data the script makes itself: the item name QA_GRBI_040_<ddHHmmss> (never saved; looked for in the Item List after).
// Written 16-Dec-2026 from the sheet steps; 28-Dec-2026: CR 4163 set in step 1 (tracker remark). Live status: artifacts/tracker_2026-12-28/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const CO = 'QA GST Grocery';
const MSG = 'PRate should be less than or equal to M.R.P.';
const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

test("Item master: Purchase Rate above M.R.P shows 'PRate should be less than or equal to M.R.P.'",
  { tag: ['@TC_GRBI_040', '@p2', '@masters', '@item-master'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_040', createsData: true });
  const item = os.freshName('QA_GRBI_040');
  let mark = 0;
  let saved = false;

  try {
    await test.step("1. Press Alt+I (Master > Inventory Master > Item); press F2: 'Create Item' opens", async () => {
      await app.useCompany(CO);
      await app.ensureSetting('Billing rate greater then M.R.P on purchase = No');   // precondition (CR 4163 = F)
      await app.assertSetting('Billing rate greater then M.R.P on purchase = No');
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List (Alt+I)' });
      await app.waitText('Item List');
      await app.sleep(2);
      await app.press('F2', { note: 'F2' });
      await app.waitText('Create Item');
      await app.sleep(3);
    });

    await test.step('2. Type name QA_GRBI_040, Unit PCS', async () => {
      const code = app.page.locator('#txtItemCode');
      if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
        await app.fill('#txtItemCode', item.slice(-20), { note: 'Item Code (shown by the company setting)' });
      }
      await app.fill('#txtProduct', item, { note: `Name ${item}` });
      await app.click('#unit', { note: 'Unit 1st' });
      await app.sleep(1);
      for (const k of 'PCS') await app.press(k);
      await app.sleep(2);
      await app.press('Enter');
      await app.sleep(1);
      await app.assertValue('#unit', 'PCS');
      // the other mandatory fields (so that only the P.Rate error can stop the save)
      await app.click('#hsn', { note: 'HSN/SAC' });
      await app.press('Space', { note: 'HSN list' });
      await app.sleep(2);
      await app.press('Enter', { note: 'Take the first HSN' });
      await app.sleep(1.5);
      await app.press('Space', { note: 'Tax Category list' });
      await app.sleep(2);
      await app.press('Enter', { note: 'Take a tax category' });
      await app.sleep(1.5);
      await app.click('#txtcompName', { note: 'Company' });
      await app.press('Space');
      await app.waitText('Select Agency');
      await app.sleep(1.5);
      await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
      await app.sleep(2);
      await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
      await app.press('Enter');
      await app.sleep(1.5);
      await app.assertValue('#txtcompName', 'Others');
    });

    await test.step('3. M.R.P = 100', async () => {
      await app.click('#txtmrp', { note: 'M.R.P.' });
      await app.press('Control+a');
      await app.fill('#txtmrp', '100', { note: 'M.R.P. 100' });
      await app.press('Tab');
      await app.sleep(1);
    });

    await test.step('4. Purchase Rate (P.Rate) = 110; Tab', async () => {
      await app.click('#txtprate', { note: 'P.Rate' });
      await app.press('Control+a');
      await app.fill('#txtprate', '110', { note: 'P.Rate 110' });
      await app.press('Tab');
      await app.sleep(1.5);
    });

    await test.step('5. Read the message under P.Rate', async () => {
      await app.waitText(MSG, { note: 'field error under P.Rate' });
      // live 28-Dec-2026: the message is a red tooltip box under the Purchase Rate box (not a following sibling of it)
      await app.assertVisible('text=/PRate should be less than or equal to M\\.?R\\.?P/i >> visible=true', { note: 'the message is shown under P.Rate' });
      await app.screenshot('TC_GRBI_040_message');
    });

    await test.step('6. Press F10 and see if it saves', async () => {
      mark = (await getToasts(app.page)).length;
      await app.press('F10', { note: 'F10 Save' });
      await app.sleep(3);
      const said = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
      await app.note(`After F10: ${said || '(no toast)'}`);
      await app.assertNoText('Do you want to add item Opening', { note: 'no save (the opening-stock question comes after a save)' });
      expect(said, 'save is not allowed while the error shows').not.toMatch(/saved successfully/i);
      await app.assertVisible('#txtprate', { note: 'Create Item is still open' });
      // live 28-Dec-2026: the message is a tooltip of the P.Rate box, shown while the box has the focus; after F10 the
      // box keeps its error mark and the message comes back when the box is focused again (as a user would look)
      const cls = await app.page.locator('#txtprate').getAttribute('class').catch(() => '') ?? '';
      await app.note(`P.Rate box class after F10: ${cls}`);
      await app.click('#txtprate', { note: 'focus P.Rate again' });
      await app.sleep(1);
      await app.assertVisible('text=/PRate should be less than or equal to M\\.?R\\.?P/i >> visible=true', { note: 'the error still shows' });
      const pr = await app.page.locator('#txtprate').inputValue().catch(() => '');
      await app.note(`P.Rate after F10: ${pr}`);
      expect(parseFloat(pr.replace(/,/g, '')), 'P.Rate is still 110 (the app did not save nor correct it)').toBe(110);
    });

    await test.step('7. Close with Esc + Yes (no save)', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes (leave without saving)' });
      await app.sleep(2);
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List (Alt+I)' });
      await app.waitText('Item List');
      await app.sleep(2);
      await app.fill('input#searchItems', item, { note: `Search ${item}` });
      await app.sleep(3);
      saved = !app.failed && (await app.page.locator(itemRow(item)).count()) > 0;
      expect(saved, `${item} was not saved`).toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      if (saved) {
        await app.click(itemRow(item), { optional: true });
        await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Clean-up: delete the wrongly saved item' });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(2);
      }
      await os.home(app);
    });
  }
});
