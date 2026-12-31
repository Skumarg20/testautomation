// TC_CMAS_061: Item Min/Max/Reorder quantities accept whole numbers only   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run): it created the item with typed keys that live picked wrong values and its
// final check only looked for '.5' in an HTML attribute.
// Test data the script makes itself: a NEW item QA_Item_MinMax_061_<time> (the sheet's QA_Item_MinMax), keyed as
// lib/testData.ensureItem (live 15-Dec-2026).
// Screens: Advance Info = checkbox #moreInfo, tab 'Quantity' (masters/TC_CMAS_059); Minimum Qty = form control
// MinimumQuantity (backend/knowledge/inventory.yaml; DB column int).
// Company: QA Billing General (sheet).
// Expected (sheet): the decimal is not kept - the field refuses '.', the save is refused, or the value is stored as a
// whole number (2 or 3); which one happens is written to the step log; the field must never show 2.5 after reopening.
// Destructive: creates an item; it is deleted at the end.
// Written 16-Dec-2026 from the sheet steps. Base run 30-Dec-2026 (tracker F4): typing 2 . 5 left '25' in the box
// (screenshot: the '.' is refused), Update 'Record Updated Successfully'; every read of the box used
// '#X, [formcontrolname=X]'.first(), not the visible input, so it read '' / '(no box)': fixed 30-Dec-2026 with
// lib/trackerF4Steps.boxValue.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import { boxValue } from '../../lib/trackerF4Steps';

const COMPANY = 'QA Billing General';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const MIN = '#MinimumQuantity, [formcontrolname="MinimumQuantity"]';
/** The visible Minimum Qty box's value ('(no box)' when it is not on the screen); label 'Min. Quantity' (live 30-Dec-2026). */
const minNow = async (app: App) => ((await boxValue(app, 'MinimumQuantity', 'Min. Quantity'))?.value ?? '(no box)').trim();

test('Item Min/Max/Reorder quantities accept whole numbers only → Minimum Qty 2.5 → F10 → the decimal is not kept (refused, or stored as a whole number) → never 2.5 after reopening',
  { tag: ['@TC_CMAS_061', '@p3', '@masters', '@item'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_061', createsData: true });
  const item = os.freshName('QA_Item_MinMax_061');
  let typed = '';
  let said = '';

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
      await app.useCompany(COMPANY);
      await createItem(app, item);
    });

    await test.step('2. Press Alt+I, search QA_Item_MinMax, select it and press F3', async () => {
      await openItem(app, item);
    });

    await test.step('3. Open Advance Info > Quantity', async () => {
      await advanceTab(app, 'Quantity');
    });

    await test.step("4. In Minimum Qty type 2.5 (watch whether the '.' is accepted while typing)", async () => {
      await app.click(MIN, { note: 'Minimum Qty' });
      await app.press('Control+a');
      await app.press('2');
      await app.press('.');
      const afterDot = await minNow(app);
      await app.press('5');
      typed = await minNow(app);
      await app.note(`While typing: after '.' the box shows '${afterDot}', after '5' it shows '${typed}' (the '.' was ${afterDot.includes('.') ? 'accepted' : 'refused'})`);
      await app.screenshot('TC_CMAS_061_typed');
    });

    await test.step('5. Press F10 (Update) and read the message', async () => {
      said = await saveItem(app, 'F10');
      await app.note(`Update: ${said || '(no message read)'}`);
      await os.home(app);
    });

    await test.step('6. Reopen the item (F3) and read Minimum Qty', async () => {
      await openItem(app, item);
      await advanceTab(app, 'Quantity');
      halt(app);
      const now = await minNow(app);
      await app.screenshot('TC_CMAS_061_reopened');
      const outcome = !typed.includes('.') ? "the field refused '.'"
        : !/updated successfully/i.test(said) ? 'the save was refused' : `the value was stored as '${now}'`;
      await app.note(`Outcome (recorded for the sheet): ${outcome}; Minimum Qty after reopening = '${now}'`);
      expect(now, 'the Minimum Qty box is on the reopened item').not.toBe('(no box)');
      expect(now, 'Minimum Qty never shows 2.5 after reopening').not.toMatch(/^2[.,]50*$/);
      expect(Number.isInteger(os.num(now)), `Minimum Qty after reopening is a whole number (shows '${now}')`).toBe(true);
      if (typed.includes('.') && /updated successfully/i.test(said)) {
        expect([2, 3], 'saved with the decimal typed: it is stored as a whole number (2 or 3)').toContain(os.num(now));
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
