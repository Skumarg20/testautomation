// TC_CMAS_083: Delete an item referenced only by a sale challan is refused   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet).
// Test data the script makes itself: item QA_Chl_Item_083_<time> (the sheet's QA_Chl_Item; no opening stock, no bills; keyed
// as lib/testData.ensureItem) and a NEW Bill-By-Bill debtor QA_Party_083_<time> (for the sheet's QA_Party_Debtor), made
// in the challan's Select Party (lib/outstandingSteps.createParty, live-proven in the sale bill).
// Screens: Sale > Challan = Alt+C, then the sale-bill keys (lib/outstandingReportSteps.saleChallan, NOT run live yet):
// 'Select Party', 'Select Item' (input#searchItems), #txt-quantity-0, F10 (+ 'SAVE' of Mode Of Payment when asked).
// QUESTION: the sheet says the challan "may need negative stock allowed or a stock entry" (UNVERIFIED); the item has no
// stock (sheet precondition), so a stock refusal of the challan fails the test at step 2.
// Expected (sheet): deletion refused with a message that the item is used in a challan; QA_Chl_Item stays in the Item List.
// Destructive: creates an item, a party and a sale challan of qty 1 in the QA company. They are left in place (the challan
// cannot be removed by a known, tested step, and the item cannot be deleted while it is on it).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

/** Sale > Challan (Alt+C): new party, `item` qty 1, F10 Save. */
async function saleChallan(app: App, party: string, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+c', { note: 'Sale > Challan (Alt+C)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await os.createParty(app, party);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
  if (!(await app.page.locator('#txt-quantity-0:visible').count())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '1', { note: 'Qty 1' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  for (let i = 0; i < 3 && !(await os.seen(app, 'Successfully')); i++) {
    await app.press('F10', { note: 'F10 Save' });
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true, note: 'Mode Of Payment: SAVE (when asked)' });
  }
  await app.waitText('Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

test('Delete an item referenced only by a sale challan is refused → item on one sale challan only → Item List → Delete → Yes → refused (used in a challan) → item stays listed',
  { tag: ['@TC_CMAS_083', '@p2', '@masters', '@item'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_083', createsData: true });
  const item = os.freshName('QA_Chl_Item_083');
  const party = os.freshName('QA_Party_083');
  let said = '';

  await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
    await app.useCompany(COMPANY);
    await createItem(app, item);
  });

  await test.step('2. Open Sale > Challan, F2, party QA_Party_Debtor, item QA_Chl_Item qty 1, F10 Save (if not already done)', async () => {
    await saleChallan(app, party, item);
  });

  await test.step('3. Press Alt+I; search QA_Chl_Item and click its row', async () => {
    await itemList(app);
    await searchItem(app, item);
    await app.click(`xpath=${ITEM_ROW(item)}//div[@col-id="Product"]`, { note: `Row ${item}` });
  });

  await test.step('4. Click Delete (or press Del), then Yes', async () => {
    const toasts = os.watchToasts(app);
    await app.click(`xpath=${ITEM_ROW(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${item}` });
    await app.sleep(1.5);
    // the confirmation comes first (unless the app refuses at once): Yes
    await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, ifText: 'Are you sure you want to delete', note: 'Yes' });
    for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
    await app.sleep(1);
    said = `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
    await app.screenshot('TC_CMAS_083_delete');
  });

  await test.step('5. Read the message and search QA_Chl_Item again', async () => {
    await app.note(`Delete of ${item}: ${said || '(no message read)'}`);
    halt(app);
    expect(said, 'no "Record deleted successfully"').not.toMatch(/deleted successfully/i);
    // QUESTION: the refusal text is UNVERIFIED (sheet); the KB message is "Item is being used, you can't delete!"
    // (ErrAdditembeingused); the sheet wants a message that the item is used in a challan
    expect(said, 'deletion refused with a message that the item is used in a challan').toMatch(/challan|being used|used in/i);
    await os.home(app);
    await itemList(app);
    await searchItem(app, item);
    halt(app);
    expect(await itemRows(app, item), 'QA_Chl_Item stays in the Item List').toBe(1);
    await os.home(app);
  });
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
