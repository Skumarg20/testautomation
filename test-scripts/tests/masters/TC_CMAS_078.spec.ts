// TC_CMAS_078: Create an Agency inline from Create Item   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet). Setting Agency Master = Yes (select#ddl1020; QA value Yes) with app.ensureSetting.
// Test data the script makes itself: the agency (sheet's QA_Agency_Inl) gets a fresh name per run, QA_Agency_Inl_<time>;
// the item QA_Inline_TMP is never saved (sheet step 10).
// Screens: Create Item as masters/TC_CMAS_063 (live 15-Dec-2026): the Company box #txtcompName opens 'Select Agency' when
// typed in / on Space (sheet ref create_item_page.py; live 15-Dec-2026). The create button of that dialog is UNVERIFIED
// (sheet): a 'Create' / 'Create New' button is clicked, F2 when none is drawn (F2 creates in 'Select Party', the same kind
// of list window). The small form is the Agency form (#txtCName, F10: backend/knowledge/inventory.yaml); the list is
// Master > Inventory Master > Agency through the side-menu search (masters/TC_CMAS_090).
// Expected (sheet): Agency QA_Agency_Inl saved and set in Company; listed in Master > Inventory Master > Agency.
// Destructive: creates an agency; it is deleted from the Agency list at the end (fresh names make that safe).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Reviewer (MargBooks_E2E_TestCases ... (1).xlsx, sheet Item, Remark): 'Agency should be enable from control room before creating in
// Item. And if agency field will disable then item should created with agency and don't show any error' - step 2 sets Agency Master
// = Yes in Control Room before Create Item; steps 13-15 add the second check: with Agency Master = No (the Company field disabled /
// not asked) a new item still saves with an agency (Company), and no error is shown. Both settings are put back by the fixture;
// the item of steps 13-15 (QA_AgNo_<time>) is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Billing General';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const DIALOG_CREATE = 'xpath=//ngb-modal-window//button[normalize-space()="Create" or normalize-space()="Create New" or starts-with(normalize-space(),"Create/") or starts-with(normalize-space(),"+ Create")]';

test('Create an Agency inline from Create Item → Create Item → Company: type a new agency → Select Agency: create → name → F10 → saved and set in Company → listed in Master > Inventory Master > Agency',
  { tag: ['@TC_CMAS_078', '@p3', '@masters', '@inline-master'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_078', createsData: true });
  const name = os.freshName('QA_Agency_Inl');
  const noAgencyItem = os.freshName('QA_AgNo');
  let said = '';
  let saveSaid = '';

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step("2. Control Room: search 'Agency Master', set it Yes and save (Agency enabled before creating it in Create Item)", async () => {
      await app.ensureSetting('Agency Master = Yes');
      await app.assertSetting('Agency Master = Yes');
    });

    await test.step("3-4. Press Alt+I (or Master > Inventory Master > Item); the 'Item List' opens; press F2; 'Create Item' opens", async () => {
      await newItemForm(app);
    });

    await test.step('5. Type QA_Inline_TMP in Product', async () => {
      await app.fill('#txtProduct', 'QA_Inline_TMP', { note: 'Product QA_Inline_TMP' });
    });

    await test.step('6. Fill all mandatory fields above the Company field: Unit 1st PCS, HSN/SAC (SpaceBar, first code), Tax Category', async () => {
      // live 17-Dec-2026: with Unit 1st empty the typed agency name went into Unit 1st (focus goes to the first empty mandatory
      // box) - the same fix the reviewer asked for the Unit / Category / Salt cases (TC_CMAS_073 / 075 / 076)
      await basicFields(app, 'QA_Inline_TMP', false);
    });

    await test.step('7. Go to the Company field and type QA_Agency_Inl', async () => {
      await app.click('#txtcompName', { note: 'Company' });
      await app.press('Control+a');
      await app.press('Backspace');
      for (const ch of 'QA_Agency_Inl') await app.press(ch);
      await app.waitText('Select Agency', { note: "typing opens 'Select Agency'" });
      await app.sleep(1.5);
      // the dialog's search box holds what was typed: give it the run's full name, so no row matches
      await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', name, { insideModal: true, note: `Search ${name}` });
      await app.sleep(2);
      await app.screenshot('TC_CMAS_078_no_match');
    });

    await test.step('8. When no match is found click the create option to open the new Company form', async () => {
      halt(app);
      expect(await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${name}"]`).count().catch(() => 0),
        'no agency of that name yet').toBe(0);
      if (await anyVisible(app, DIALOG_CREATE)) await app.click(DIALOG_CREATE, { insideModal: true, note: 'Create' });
      else await app.press('F2', { note: 'F2 (Create) in Select Agency' });
      await app.sleep(2.5);
      halt(app);
      expect(await anyVisible(app, '#txtCName'), 'the new Company (agency) form is open').toBe(true);
    });

    await test.step('9. Enter QA_Agency_Inl as the name', async () => {
      await app.fill('#txtCName', name, { insideModal: true, note: `Name ${name}` });
    });

    await test.step('10. Press F10 (Save) in the small form', async () => {
      const toasts = os.watchToasts(app);
      const t0 = await pageNow(app.page);
      const recorded = async () => (await getToasts(app.page)).filter((t) => Number(t.at ?? 0) >= t0).map((t) => String(t.t ?? '')).join(' | ');
      await app.press('F10', { target: '#txtCName', note: 'F10 (Save) in the small form' });
      for (let i = 0; i < 32 && !(await toasts()) && !(await recorded()); i++) await app.page.waitForTimeout(250);
      await app.sleep(2);
      said = `${await toasts()} ${await recorded()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
      await app.note(`Save of agency ${name}: ${said}`);
      await app.screenshot('TC_CMAS_078_saved');
      halt(app);
      // live 17-Dec-2026: no save message is shown; the small form closes and 'Select Agency' lists the new agency (saved)
      expect(said, 'Agency QA_Agency_Inl: no error on save').not.toMatch(/error|invalid|already exist|duplicate|failed/i);
      expect(await anyVisible(app, '#txtCName'), 'the small agency form closed after F10').toBe(false);
      if (await os.seen(app, 'Select Agency')) {
        expect(await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${name}"]`).count().catch(() => 0),
          'Agency QA_Agency_Inl saved: listed in Select Agency').toBeGreaterThan(0);
      }
      // the list window may stay open with the new row: take it
      if (await os.seen(app, 'Select Agency')) {
        await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, optional: true, note: `Row ${name}` });
        await app.press('Enter', { ifText: 'Select Agency', note: `Take ${name}` });
        await app.click('xpath=(//ngb-modal-window[contains(.,"Select Agency")]//button[normalize-space()="Ok"])[last()]', { insideModal: true, optional: true, note: 'Ok (when the list is still open)' });
        await app.sleep(1.5);
      }
    });

    await test.step('11. Look at the Company field on Create Item', async () => {
      halt(app);
      const v = (await app.page.locator('#txtcompName').first().inputValue().catch(() => '(no box)')).trim();
      expect(v, 'QA_Agency_Inl is set in Company').toBe(name);
    });

    await test.step('12. Press Esc on Create Item (do not save the item)', async () => {
      // live 17-Dec-2026 (r3): with the focus in the Company lookup Alt+H does not leave Create Item: Tab out, then the
      // form's 'Esc Close' button and 'Are you sure...?' Yes (nothing saved)
      await app.press('Tab', { note: 'Leave the Company box' });
      await app.sleep(1);
      await app.click('xpath=//button[contains(normalize-space(.),"Close")][contains(normalize-space(.),"Esc")][not(ancestor::ngb-modal-window)]', { note: 'Esc Close (do not save)' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving: Yes (when asked)' });
      await app.sleep(2);
      await os.home(app);
    });

    await test.step('13. Open the Company master list and search QA_Agency_Inl', async () => {
      await agencyList(app);
      await searchAgency(app, name);
      await app.screenshot('TC_CMAS_078_list');
      halt(app);
      expect(await agencyRows(app, name), 'listed in Master > Inventory Master > Agency').toBe(1);
    });

    await test.step("14. Control Room: set 'Agency Master' = No (the Company / agency field is disabled on Create Item)", async () => {
      await os.home(app);
      await app.setSetting('Agency Master = No');
      await app.reload();
      await app.sleep(6);
    });

    await test.step('15. Create Item: fill the mandatory fields (Product, Unit 1st PCS, HSN/SAC, Tax Category) and Save', async () => {
      await newItemForm(app);
      const comp = app.page.locator('#txtcompName');
      const shown = await comp.isVisible().catch(() => false);
      const editable = shown && await comp.isEditable().catch(() => false);
      await app.note(`Agency Master = No: Company field shown ${shown}, editable ${editable}`);
      await basicFields(app, noAgencyItem, false);
      saveSaid = await saveItem(app);
      await app.note(`Save of ${noAgencyItem}: ${saveSaid}`);
      await app.screenshot('TC_CMAS_078_agency_off_saved');
    });

    await test.step('16. The item is created with an agency and no error is shown', async () => {
      halt(app);
      expect(saveSaid, 'the item saves (success message)').toMatch(/saved successfully|Do you want to add item Opening/i);
      expect(saveSaid, 'no error is shown').not.toMatch(/error|required|invalid|something went wrong|failed/i);
      await app.click('#btnNo', { optional: true, insideModal: true, ifText: 'Opening', note: 'No opening stock (when asked)' });
      await app.sleep(2);
      await os.home(app);
      await itemList(app);
      await searchItem(app, noAgencyItem);
      expect(await itemRows(app, noAgencyItem), `${noAgencyItem} is in the Item List`).toBe(1);
      const agency = (await app.page.locator(`xpath=${ITEM_ROW(noAgencyItem)}//div[@col-id="CompanyName" or @col-id="companyname" or @col-id="Company" or @col-id="agency"]`).first().innerText().catch(() => '')).trim();
      await app.note(`Item List agency (Company) of ${noAgencyItem}: '${agency}'`);
      await openItem(app, noAgencyItem);
      const compNow = (await app.page.locator('#txtcompName').first().inputValue().catch(() => '')).trim();
      await app.note(`Modify Item Company of ${noAgencyItem}: '${compNow}'`);
      expect(compNow || agency, 'the item is saved with an agency (Company)').not.toBe('');
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteItem(app, noAgencyItem);
      await deleteAgency(app, name);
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
// ------------------------------------------------------------------------------------------------ local steps (Agency)
// Screen facts: backend/knowledge/inventory.yaml 'Company (Agency)' (#txtCName, #drpMainGroup, #drpMoreOption, F10);
// form controls cname / maingroup / parentlinkid / billprint (default 1) / dumpdays (default 60) from code-kb
// itemcompanycreate.component.ts (CreateItemCompanyComponent); menu search and list icons as masters/TC_CMAS_090.

const A_SEARCH = 'input[placeholder="Search here.."]';
const A_ROW = (n: string) => `//div[@role="row"][.//div[normalize-space()="${n}"]]`;

/** Master > Inventory Master > Agency through the side-menu search: the Agency (Company) List. */
async function agencyList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Agency', { insideModal: true, note: 'Menu search: Agency' });
  await app.sleep(1.5);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Agency"]', { insideModal: true, note: 'Master > Inventory Master > Agency' });
  await app.waitText('List');
  await app.sleep(2);
}

async function searchAgency(app: App, name: string): Promise<void> {
  await app.fill(A_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
}

/** Rows of the open Agency list whose name cell is `name` (letter case and outer spaces ignored). */
async function agencyRows(app: App, name: string): Promise<number> {
  return app.page.evaluate((n) => [...document.querySelectorAll('[role=row]')]
    .filter((r) => !r.closest('.ag-header') && [...r.querySelectorAll('[col-id]')]
      .some((c) => ((c as HTMLElement).innerText || '').trim().toLowerCase() === n.trim().toLowerCase())).length,
  name).catch(() => 0);
}

/** In the Agency list: the 'Create' button (F2 when no button is drawn): the 'Create Agency' / 'Create Company' form. */
async function agencyCreateForm(app: App): Promise<void> {
  await app.click('xpath=//button[contains(normalize-space(.),"Create")]', { note: "'Create'" });
  await app.waitText('Create');
  await app.sleep(2);
  await app.assertVisible('#txtCName', { note: 'Agency Name box' });
}

/** F10 on the open form; the toasts and windows seen in the next 8 s. */
async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 (Save)' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(1000);
  return `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
}

/** A new agency `name` (name only, defaults), saved and checked saved. */
async function createAgency(app: App, name: string): Promise<void> {
  await agencyList(app);
  await agencyCreateForm(app);
  await app.fill('#txtCName', name, { note: `Agency Name ${name}` });
  const said = await f10(app);
  await app.note(`Save of agency ${name}: ${said}`);
  halt(app);
  expect(said, `agency ${name} is saved`).toMatch(/Saved Successfully/i);
  await os.home(app);
}

/** In the open Agency list: the row's Edit icon. */
async function editAgency(app: App, name: string): Promise<void> {
  await searchAgency(app, name);
  await app.click(`xpath=${A_ROW(name)}//div[normalize-space()="${name}"]`, { note: `Row ${name}` });
  await app.click(`xpath=${A_ROW(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.sleep(2.5);
  await app.assertVisible('#txtCName', { note: 'the agency form is open' });
}

/** Clean-up: delete agency `name` when it is listed (Delete icon -> Yes). */
async function deleteAgency(app: App, name: string): Promise<string> {
  await agencyList(app);
  await searchAgency(app, name);
  if (!(await agencyRows(app, name))) return '';
  const toasts = os.watchToasts(app);
  await app.click(`xpath=${A_ROW(name)}//div[normalize-space()="${name}"]`, { note: `Row ${name}` });
  await app.click(`xpath=${A_ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete');
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  for (let i = 0; i < 24 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.sleep(1.5);
  return toasts();
}
