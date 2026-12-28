// TC_MSTR_163: New code offered in the item master HSN/SAC lookup   (P2)
// Source: D:\Merged_Test_Cases.xlsx (Tester Priyanka, remark "Cases not correct") + test-cases/library/masters.yaml.
// The sheet's steps are the old Studio recording (sleep / wait_text lines); written here as the case they describe:
// create a new code in Master > Inventory Master > HSN/SAC, then in Create Item the HSN/SAC lookup (SpaceBar) offers
// the new code and clicking it fills the item's HSN/SAC. The item is never saved (Esc > Yes), the code is deleted.
// Expected (sheet): "Selectable" - the new code 99887744 is offered in the item HSN/SAC list and fills HSN/SAC.
// Screens / ids: Create HSN/SAC #inphsncode / #inphsnname / #btn-Save and the item keys Unit 1st > Unit-2 > Unit in
// Decimal > HSN/SAC (#hsn focused) > SpaceBar as the passed TC_MSTR_009; side-menu path "Master / Inventory Master /
// HSN/SAC" as TC_MSTR_144; Esc/Close button and #btnYes from the sheet.
// Test data the script makes itself: a NEW 8-digit code per run (9 + 7 clock digits) instead of the fixed 99887744,
// so a leftover of an earlier run never blocks the save; name QA_HSN_163_<code>. The item name is never saved.
// Company: QA GST Billing General (the sheet's use_company).
// Destructive: creates one HSN code and deletes it again; the item is not saved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA GST Billing General';
const M = 'ngb-modal-window';
const SEARCH = 'input[placeholder="Search here.."]';
const YES = `${M} #btnYes >> visible=true`;
const hsnRow = (code: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${code}"]]`;
/** The code as an entry of an open lookup list (any element but the input box itself). */
const offered = (code: string) => `xpath=//*[normalize-space()="${code}"][not(self::input)]`;
const freshHsn = () => `9${String(Math.floor(Date.now() / 1000)).slice(-7)}`;

/** Master > Inventory Master > HSN/SAC from the side menu ("HSN/SAC List"), as the passed TC_MSTR_009 / TC_MSTR_144. */
async function openHsnList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'HSN', { insideModal: true, note: 'Menu search: HSN' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / HSN/SAC"]', { insideModal: true, note: 'Master > Inventory Master > HSN/SAC' });
  await app.waitText('HSN/SAC List');
  await app.sleep(2);
}

async function searchList(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

const hsnCount = (app: App, code: string) => app.page.locator(`xpath=${hsnRow(code)}`).count();

async function closeWindow(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  await app.click(YES, { optional: true, insideModal: true, note: 'Close? Yes (when asked)' });
  await app.sleep(1);
}

async function deleteHsn(app: App, code: string): Promise<void> {
  await openHsnList(app);
  await searchList(app, code);
  for (let i = 0; i < 3 && (await hsnCount(app, code)); i++) {
    await app.click(`xpath=(${hsnRow(code)}//button[starts-with(@id,"Griddeletetbtn")])[1]`, { note: `Delete HSN ${code}` });
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click(YES, { insideModal: true, note: 'Yes' });
    await app.sleep(3);
    await searchList(app, code);
    if (app.failed) return;
  }
}

test('New HSN/SAC Code Offered In Item HSN Lookup → QA GST Billing General → HSN/SAC List → Create/F2 → Code, Name → F10 → Item List → Create/F2 → Product, Unit 1st PCS → Unit-2 → Unit In Decimal → SpaceBar On HSN/SAC → New Code Offered → Click It → Fills Item HSN/SAC',
  { tag: ['@TC_MSTR_163', '@p2', '@masters', '@hsn'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_163', createsData: true });
  const code = freshHsn();
  const name = `QA_HSN_163_${code}`;
  const item = os.freshName('QA_Hsn163_Item');
  let made = false;
  try {
    await test.step('1. Open the company QA GST Billing General', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step(`2. Master > Inventory Master > HSN/SAC > Create/F2: HSN/SAC Code ${code}, HSN/SAC Name ${name}, F10 Save`, async () => {
      await openHsnList(app);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create HSN/SAC');
      await app.sleep(1.5);
      await app.fill('#inphsncode', code, { insideModal: true, note: `HSN/SAC Code ${code}` });
      await app.fill('#inphsnname', name, { insideModal: true, note: `HSN/SAC Name ${name}` });
      await app.click('#btn-Save', { insideModal: true, note: 'F10 Save' });
      made = true;
      await app.sleep(3);
      if (await os.seen(app, 'Create HSN/SAC')) await closeWindow(app);
    });

    await test.step('3. Code created and listed', async () => {
      await openHsnList(app);
      await searchList(app, code);
      if (app.failed) return;
      expect(await hsnCount(app, code), `HSN ${code} is listed in the HSN/SAC List`).toBe(1);
    });

    await test.step('4. Item List > Create/F2: Product (not saved), Unit 1st PCS, Unit-2, Unit in Decimal: cursor on HSN/SAC', async () => {
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List (Alt+I)' });
      await app.waitText('Item List');
      await app.sleep(3);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Item');
      await app.sleep(3);
      if (!(await app.page.locator('#txtProduct:visible').count())) {
        await app.press('F2', { note: 'Create/F2 again (the Create Item form did not open)' });
        await app.sleep(3);
      }
      await app.fill('#txtProduct', item, { note: `Product ${item} (the item is not saved)` });
      await app.click('#unit', { note: 'Unit 1st' });
      await app.sleep(1);
      for (const k of 'PCS') await app.press(k);
      await app.sleep(2);
      await app.press('Enter', { note: 'Take PCS' });
      await app.sleep(1);
      await app.assertValue('#unit', 'PCS');
      await app.press('Enter', { note: 'Unit-2' });
      await app.sleep(1);
      await app.press('Enter', { note: 'Unit in Decimal' });
      await app.sleep(1);
      await app.assertVisible('#hsn:focus', { note: 'Cursor on HSN/SAC' });
    });

    await test.step(`5. SpaceBar opens the HSN list: the new code ${code} is offered; click it: it fills the item's HSN/SAC`, async () => {
      await app.press('Space', { note: 'SpaceBar: HSN list' });
      await app.sleep(2.5);
      if (app.failed) return;
      let shown = await app.page.locator(`${offered(code)} >> visible=true`).count();
      if (!shown) {
        // a long list draws only its first rows: the new code is looked up by typing it in the lookup (it filters)
        await app.note(`${code} not drawn in the first rows of the list: typing it to filter the lookup`);
        for (const k of code) await app.press(k);
        await app.sleep(2.5);
        shown = await app.page.locator(`${offered(code)} >> visible=true`).count();
      }
      await app.screenshot('TC_MSTR_163_lookup');
      expect(shown, `the new code ${code} is offered in the item HSN/SAC lookup`).toBeGreaterThan(0);
      await app.click(`${offered(code)} >> visible=true`, { note: `Click ${code} in the list` });
      await app.sleep(1.5);
      if (app.failed) return;
      expect((await app.page.locator('#hsn').first().inputValue()).trim(), `Selectable: the item's HSN/SAC is ${code}`).toBe(code);
      await app.screenshot('TC_MSTR_163');
    });

    await test.step('6. Leave the unsaved item form (Esc Close > Yes)', async () => {
      await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { note: 'Esc Close' });
      await app.sleep(1);
      await app.click(YES, { optional: true, insideModal: true, note: 'Yes' });
      await app.sleep(2);
    });

    await test.step(`7. Clean-up: HSN ${code} deleted from the HSN/SAC List`, async () => {
      await deleteHsn(app, code);
      if (app.failed) return;
      made = false;
      expect(await hsnCount(app, code), `HSN ${code} removed`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      if (await os.seen(app, 'Create Item')) await closeWindow(app);
      if (made) await deleteHsn(app, code);
      await os.home(app);
    });
  }
});
