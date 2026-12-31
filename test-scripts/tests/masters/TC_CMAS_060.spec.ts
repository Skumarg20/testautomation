// TC_CMAS_060: Set Min Qty, Max Qty, Reorder Days and Reorder Qty on an item   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run): it typed the tax category key by key (live 15-Dec-2026 that picked a wrong
// category) and reused the fixed name QA_Itm_060.
// Test data the script makes itself: a NEW item QA_Item_MinMax_060_<time> (the sheet's QA_Item_MinMax; Product, Unit 1st
// PCS, HSN/SAC, Tax Category, Company Others), keyed as lib/testData.ensureItem (live 15-Dec-2026).
// Screens: Advance Info = checkbox #moreInfo, then its tab 'Quantity' (masters/TC_CMAS_059); the four boxes by their form
// controls MinimumQuantity / MaximumQuantity / ReorderDays / ReorderQuantity (backend/knowledge/inventory.yaml).
// Company: QA Billing General (sheet).
// Expected (sheet): toast 'Record updated successfully'; on reopening Minimum Qty 2, Maximum Qty 100, Reorder Days 10,
// Reorder Qty 10.
// Destructive: creates an item; it is deleted at the end.
// Written 16-Dec-2026 from the sheet steps. Base run 30-Dec-2026 (tracker F4): Update gave 'Record Updated Successfully'
// and the reopened Quantity tab showed 2 / 100 / 10 / 10 (screenshot), but the read used '#X, [formcontrolname=X]'.first()
// which is not the visible input ('(no box)'): fixed 30-Dec-2026 with lib/trackerF4Steps.boxValue (visible input of the
// control, else the input next to its label 'Min. Quantity' / 'Max. Quantity' / 'ReorderDays' / 'ReorderQty').
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import { boxValue } from '../../lib/trackerF4Steps';

const COMPANY = 'QA Billing General';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const BOX = (c: string) => `#${c}, [formcontrolname="${c}"]`;
// [form control, the sheet's name, the label on the Quantity tab (live 30-Dec-2026), value]
const WANT: [string, string, string, number][] = [
  ['MinimumQuantity', 'Minimum Qty', 'Min. Quantity', 2], ['MaximumQuantity', 'Maximum Qty', 'Max. Quantity', 100],
  ['ReorderDays', 'Reorder Days', 'ReorderDays', 10], ['ReorderQuantity', 'Reorder Qty', 'ReorderQty', 10],
];

test('Set Min Qty, Max Qty, Reorder Days and Reorder Qty on an item → Modify Item > Advance Info > Quantity: Min 2, Max 100, Reorder Days 10, Reorder Qty 10 → F10 → Record updated successfully → reopened shows the four values',
  { tag: ['@TC_CMAS_060', '@p2', '@masters', '@item'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_060', createsData: true });
  const item = os.freshName('QA_Item_MinMax_060');
  let said = '';

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
      await app.useCompany(COMPANY);
      await createItem(app, item);   // precondition: the item exists
    });

    await test.step('2-3. Press Alt+I; type QA_Item_MinMax in the search box and click its row; press F3 (Modify Item opens)', async () => {
      await openItem(app, item);
      await app.assertValue('#txtProduct', item);
    });

    await test.step('4. Open Advance Info > Quantity', async () => {
      await advanceTab(app, 'Quantity');
    });

    await test.step('5. Minimum Qty: 2; Maximum Qty: 100; Reorder Days: 10; Reorder Qty: 10', async () => {
      for (const [c, label, , v] of WANT) {
        await app.press('Control+a', { target: BOX(c) });
        await app.fill(BOX(c), v, { note: `${label} ${v}` });
      }
    });

    await test.step('6. Press F10 (Update)', async () => {
      said = await saveItem(app, 'F10');
      await app.note(`Update: ${said}`);
      halt(app);
      expect(said, "toast 'Record updated successfully'").toMatch(/Record updated successfully/i);
      await os.home(app);
    });

    await test.step('7. Reopen the item with F3 and go to Advance Info > Quantity', async () => {
      await openItem(app, item);
      await advanceTab(app, 'Quantity');
      await app.screenshot('TC_CMAS_060_reopened');
      halt(app);
      for (const [c, label, shown, v] of WANT) {
        const b = await boxValue(app, c, shown);
        const got = b ? b.value : '(no box)';
        await app.note(`on reopening ${label} = '${got}'${b ? ` (${b.how})` : ''}`);
        expect(got, `on reopening: the ${label} box is on the Quantity tab`).not.toBe('(no box)');
        expect(os.num(got), `on reopening: ${label} ${v} (box shows '${got}')`).toBe(v);
      }
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteItem(app, item);
      await os.home(app);
    });
  }
});
// ------------------------------------------------------------------------------------------------ local steps (items)

const SEARCH = 'input[placeholder="Search here.."]';
const ITEM_ROW = (n: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${n}"]]`;
const SAVE_BTN = 'xpath=//button[contains(normalize-space(.),"Save")]';

/** Dashboard, then Alt+I: the 'Item List'. */
async function itemList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
}

async function searchItem(app: App, name: string): Promise<void> {
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
}

/** Rows of the open Item List whose Product is `name`. */
async function itemRows(app: App, name: string): Promise<number> {
  return app.page.locator(`xpath=${ITEM_ROW(name)}`).count().catch(() => 0);
}

/** Item List -> F2: an empty 'Create Item'. */
async function newItemForm(app: App): Promise<void> {
  await itemList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
}

/** Item List: search `name`, click its row, F3: 'Modify Item'. */
async function openItem(app: App, name: string): Promise<void> {
  await itemList(app);
  await searchItem(app, name);
  await app.click(`xpath=${ITEM_ROW(name)}//div[@col-id="Product"]`, { note: `Row ${name}` });
  await app.press('F3', { note: 'F3 (Modify Item)' });
  await app.waitText('Modify Item');
  await app.sleep(2);
}

/**
 * The mandatory Create Item fields, keyed as lib/testData.ensureItem does (live 15-Dec-2026): Product, Unit 1st PCS,
 * the first HSN/SAC, a tax category from its list (Space + Enter), Company Others from 'Select Agency' (unless
 * `company` is false).
 */
async function basicFields(app: App, name: string, company = true): Promise<void> {
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code (shown by the company setting)' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list (SpaceBar)' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  if (!company) return;
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, note: 'Others' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
}

/** Click Save (F10) on Create Item; the toasts and windows seen in the next 8 s. */
async function saveItem(app: App, how: 'click' | 'F10' = 'click'): Promise<string> {
  const toasts = os.watchToasts(app);
  if (how === 'click') await app.click(SAVE_BTN, { note: 'Save (F10)' });
  else await app.press('F10', { note: 'F10' });
  for (let i = 0; i < 32 && !(await toasts()) && !(await os.seen(app, 'Do you want to add item Opening')); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(1500);
  return `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
}

/** A new item `name` with the mandatory fields, saved without opening stock. */
async function createItem(app: App, name: string): Promise<void> {
  await newItemForm(app);
  await basicFields(app, name);
  await app.click(SAVE_BTN, { note: 'Save (F10)' });
  await app.waitText('Do you want to add item Opening', { note: 'Saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Advance Info ticked, then its tab `tab` (Quantity / Other Info / Rate / Discount). */
async function advanceTab(app: App, tab: string): Promise<void> {
  if (!(await app.page.locator('#moreInfo').first().isChecked().catch(() => false))) {
    await app.click('#moreInfo', { note: 'Advance Info' });
    await app.sleep(2);
  }
  await app.click(`xpath=//*[self::a or self::button or self::li or self::span][normalize-space()="${tab}"]`, { note: `Advance Info > ${tab}` });
  await app.sleep(1.5);
}

/** Clean-up: delete item `name` from the Item List when it is there. */
async function deleteItem(app: App, name: string): Promise<void> {
  await itemList(app);
  await searchItem(app, name);
  if (!(await itemRows(app, name))) return;
  await app.click(`xpath=${ITEM_ROW(name)}//div[@col-id="Product"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ITEM_ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}

/** Is any element of `sel` visible now? */
async function anyVisible(app: App, sel: string): Promise<boolean> {
  const l = app.page.locator(sel);
  const n = Math.min(await l.count().catch(() => 0), 10);
  for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) return true;
  return false;
}
