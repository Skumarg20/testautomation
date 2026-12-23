// TC_CHEM_143: Item prohibited through its agency, manufacturer or category cannot be billed   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Company: QA Chemist (business type 5).
// Test data the script makes itself (fresh names, the sheet's names with a run stamp):
//   - agency QA_AGENCY_BAN_<t> + item QA_AG_ITEM_<t> (Company = that agency), manufacturer QA_MFR_BAN_<t> + item
//     QA_MFR_ITEM_<t> (MFR.Name = it), category QA_CAT_BAN_<t> + item QA_CAT_ITEM_<t> (Category = it);
//   - stock 10 of each item (lib/testData buyBatch) bought BEFORE the three masters are marked prohibited;
//   - a new debtor QA_Party_143_<t> (sheet QA_Party_Debtor).
// Settings (put back by the fixture): Agency Master = Yes, Manufacturer Required = Yes (masters/TC_CHEM_184), Category Master
// = Yes (masters/TC_CMAS_075).
// Screens: Agency form #txtCName / More Option #drpMoreOption / Prohibit #drpProhibit (add.itemcompany.component.html,
// masters/TC_CMAS_087); Manufacturer form name [formcontrolname="name"] / Prohibit #drpProhibeted (add.mfr.component.html);
// Category form #txtCategoryName (add.category.component.html); item MFR box #mfrname under Advance Info #moreInfo > Other
// Info (masters/TC_CHEM_184, live 15-Dec-2026); item Category box #category (masters/TC_CMAS_075).
// QUESTION: where a category is marked prohibited is UNVERIFIED (sheet refs): the category form has no Prohibit box in the
//   code index; the test looks for a box captioned 'Prohibit' on the category form and fails there if there is none.
// QUESTION: the agency / category alert texts are UNVERIFIED (client AlertMsg.itemProhibited; careportal:302912 'Item
//   Prohibited'); manufacturer: 'Item Banned From Manufacturer' / 'Item Prohibited from Manufacturer' (careportal:307933).
//   Each alert is checked with the sheet's words: prohibited / banned.
// Destructive: creates three masters, three items, a party and three purchase bills (kept: unique names); the sale bill is
// closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CO = 'QA Chemist';
const M = 'ngb-modal-window';
const LIST_SEARCH = 'xpath=(//input[@id="SearchBox" or starts-with(@placeholder,"Search here")][not(ancestor::ngb-modal-window)])[1]';
const anyRow = (name: string) => `xpath=//div[@role="row"][@row-index][contains(normalize-space(.),"${name}")]`;
const LINE1 = (item: string) => `xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")])[1]`;
const PROHIBITED = /prohibit|banned/i;

/** Side menu search -> 'Master / Inventory Master / <entry>' (masters/TC_CMAS_090). */
async function menu(app: App, entry: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', entry, { insideModal: true, note: `Menu search: ${entry}` });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="Master / Inventory Master / ${entry}"]`, { insideModal: true, note: `Master > Inventory Master > ${entry}` });
  await app.sleep(3);
}

/** A master's list -> Create/F2 -> name -> F10 (Record Saved Successfully). */
async function createMaster(app: App, open: () => Promise<void>, nameBox: string, name: string): Promise<void> {
  await open();
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(2);
  await app.fill(nameBox, name, { note: `Name ${name}` });
  await app.press('F10', { note: 'F10 Save' });
  await app.waitText('Record Saved Successfully', { timeoutMs: 10000 });
  await app.sleep(1.5);
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** A master's list -> search -> edit -> More Option (when the box is under it) -> Prohibit = Yes -> F10 Update. */
async function markProhibited(app: App, open: () => Promise<void>, name: string, prohibit: string): Promise<void> {
  await open();
  await app.fill(LIST_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
  await app.click(anyRow(name), { note: `Row ${name}` });
  await app.click(`${anyRow(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.sleep(3);
  if (!app.failed && !(await app.page.locator(prohibit).first().isVisible().catch(() => false))) {
    await app.click('#drpMoreOption', { optional: true, note: 'More Option (the Prohibit box is under it)' });
    await app.sleep(1);
  }
  await app.select(prohibit, 'Yes', { note: `${name}: Prohibit = Yes` });
  await app.press('F10', { note: 'F10 Update' });
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

async function mandatoryFields(app: App, product: string, agency: string): Promise<void> {
  // as masters/TC_CMAS_075 basicFields / lib/testData.ensureItem (live 15-Dec-2026), Company = `agency`
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', product, { note: `Product ${product}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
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
  await app.fill(`xpath=//${M}//input[@id="SearchBox" or contains(@placeholder,"Search")]`, agency, { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//${M}//div[@role="gridcell"][normalize-space()="${agency}"]`, { insideModal: true, note: `Company ${agency}` });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', agency);
}

/** Type `text` in an autocomplete box and take the suggestion that is exactly `text`. */
async function pickSuggestion(app: App, box: string, text: string): Promise<void> {
  await app.click(box);
  await app.page.locator(box).first().pressSequentially(text, { delay: 60 }).catch(() => undefined);
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-typeahead-window//button | //*[@role="option"] | //li | //*[contains(@class,"dropdown-item")])[normalize-space()="${text}"]`, { note: `Take ${text}` });
  await app.sleep(1);
  await app.assertValue(box, text);
}

async function saveItem(app: App, name: string): Promise<void> {
  await app.press('F10', { note: 'F10 Save' });
  await app.waitText('Do you want to add item Opening', { note: `${name} saved` });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
}

/** Sale bill line 1: type `item`, Enter; returns what the app said (windows + toasts) once it said something. */
async function tryItem(app: App, item: string): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Item cell of line 1' });
  await app.press('Enter', { target: '#txt-itemLinkID-0', unlessText: 'Total no of items', note: 'Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Type ${item}` });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems', note: `Enter on ${item}` });
  let said = '';
  for (let t = 0; t < 10000 && !app.failed; t += 500) {
    const win = (await app.page.locator(`${M}:visible, .swal2-popup:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ');
    said = `${await toasts()} | ${win}`.replace(/\s+/g, ' ');
    if (PROHIBITED.test(said) || /Closing Qty\./.test(said)) break;
    await app.page.waitForTimeout(500);
  }
  await app.note(`${item}: the app said: ${said}`);
  await app.screenshot(`TC_CHEM_143_${item.slice(0, 12)}`);
  return said;
}

/** Read the alert, click OK, look at the grid: the item is not on line 1. */
async function refused(app: App, item: string, said: string, alert: RegExp, what: string): Promise<void> {
  if (!app.failed) expect(said, `${item} is refused with a prohibited alert (${what})`).toMatch(alert);
  await app.click(`xpath=(//${M}//button[@id="btnYes" or normalize-space()="OK" or normalize-space()="Ok"])[last()]`, { insideModal: true, optional: true, note: 'OK' });
  await app.sleep(1.5);
  await app.press('Escape', { optional: true, ifText: 'Total no of items', note: 'close the item list if still open' });
  await app.press('Escape', { optional: true, ifText: 'Closing Qty.', note: 'close the batch window if it opened' });
  await app.sleep(1);
  await app.assertNotVisible(LINE1(item), { note: `${item} is not added to the grid` });
}

test('Item prohibited through its agency, manufacturer or category cannot be billed',
  { tag: ['@TC_CHEM_143', '@p2', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_143', createsData: true });
  const agency = os.freshName('QA_AGENCY_BAN');
  const mfr = os.freshName('QA_MFR_BAN');
  const cat = os.freshName('QA_CAT_BAN');
  const agItem = os.freshName('QA_AG_ITEM');
  const mfrItem = os.freshName('QA_MFR_ITEM');
  const catItem = os.freshName('QA_CAT_ITEM');
  const party = os.freshName('QA_Party_143');
  const supplier = os.freshName('QA_Supp_143');
  const openAgency = () => menu(app, 'Agency');
  const openMfr = () => menu(app, 'Manufacturer');
  const openCat = async () => { await os.home(app); await app.goto('/mstr/category'); await app.sleep(3); };

  try {
    await app.useCompany(CO);
    await app.ensureSetting('Agency Master = Yes');
    await app.ensureSetting('Manufacturer Required = Yes');
    await app.ensureSetting('Category Master = Yes');
    await app.reload();

    // ---- preconditions (test data): masters, items, stock; then the masters are marked prohibited
    await createMaster(app, openAgency, '#txtCName', agency);
    await createMaster(app, openMfr, '[formcontrolname="name"] >> visible=true', mfr);
    await createMaster(app, openCat, '#txtCategoryName', cat);

    await mandatoryFields(app, agItem, agency);
    await saveItem(app, agItem);

    await mandatoryFields(app, mfrItem, 'Others');
    if (!app.failed && !(await app.page.locator('#moreInfo').isChecked().catch(() => false))) await app.click('#moreInfo', { note: 'Tick Advance Info' });
    await app.sleep(2);
    await app.clickText('Other Info');
    await app.sleep(2);
    await pickSuggestion(app, '#mfrname', mfr);
    await saveItem(app, mfrItem);

    await mandatoryFields(app, catItem, 'Others');
    await pickSuggestion(app, '#category', cat);
    await saveItem(app, catItem);

    for (const [item, batch] of [[agItem, 'QA_B_143A'], [mfrItem, 'QA_B_143M'], [catItem, 'QA_B_143C']]) {
      await td.buyBatch(app, { item, batch, mmyy: '1228', qty: 10, supplier });
    }
    await markProhibited(app, openAgency, agency, '#drpProhibit');
    await markProhibited(app, openMfr, mfr, '#drpProhibeted');
    await markProhibited(app, openCat, cat, `xpath=(//*[starts-with(normalize-space(text()),"Prohibit")]/following::select[1])[1]`);

    await test.step('1. Open Sale > Bill > Create (Alt+N), pick party QA_Party_Debtor', async () => {
      await os.newSaleBill(app);
      await os.createParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
    });

    await test.step('2-3. In the Item cell type QA_AG_ITEM and press Enter; read the alert, click OK, look at the grid', async () => {
      const said = await tryItem(app, agItem);
      await refused(app, agItem, said, PROHIBITED, 'agency');
    });

    await test.step('4. Repeat with QA_MFR_ITEM', async () => {
      const said = await tryItem(app, mfrItem);
      await refused(app, mfrItem, said, /Item (Banned|Prohibited) From Manufacturer/i, "manufacturer: 'Item Banned From Manufacturer' / 'Item Prohibited from Manufacturer'");
    });

    await test.step('5. Repeat with QA_CAT_ITEM', async () => {
      const said = await tryItem(app, catItem);
      await refused(app, catItem, said, PROHIBITED, 'category');
    });

    await test.step('6. Press Esc and close without saving', async () => {
      for (const item of [agItem, mfrItem, catItem]) await app.assertNotVisible(`xpath=//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `${item} is nowhere in the grid` });
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
