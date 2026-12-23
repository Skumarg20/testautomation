// TC_CHEM_136: Prohibited salt: its items cannot be billed   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Company: QA Chemist (business type 5).
// Test data the script makes itself (fresh names, never an earlier case's data):
//   - salt QA_SALT_BAN_<time> (made with Prohibited = No; the test's step 2 sets it to Yes) and item QA_BAN_ITEM_<time> with
//     that salt and stock 10 (lib/testData buyBatch, bought BEFORE the salt is prohibited);
//   - a control salt QA_SALT_OK_<time> (not prohibited) and item QA_OK136_<time> with stock, for expected 3 ("items of other
//     salts can still be billed");
//   - a new debtor QA_Party_136_<time> (sheet QA_Party_Debtor), created from Select Party (lib/outstandingSteps.createParty).
// Setting: the Create Item screen setting 'Salt Required ?' must be Yes to give an item a salt; when it is not, it is set to
// Yes and put back at the end (Settings icon #aControlRoomSetting, Esc saves - masters/TC_CHEM_133).
// Screens: Salt List / Create Salt / Modify Salt as masters/TC_CHEM_132 (Prohibited #drpProhibited); Create Item as
// masters/TC_CHEM_124; the sale bill Product cell and Select Item as sales/TC_CHEM_194. TODO live: the item's Salt box,
// the Modify Salt 'Update' button (#btn-Update assumed, as the other master forms).
// Message (sheet, careportal:307366): 'Item Prohibited From Salt'.
// Destructive: creates two salts, two items, a party and two purchase bills (stock); the sale bill is closed without saving.
// The items and salts are kept (they have stock); their names are unique per run.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CO = 'QA Chemist';
const M = 'ngb-modal-window';
const SALT_ROW = 'xpath=(//*[starts-with(normalize-space(text()),"Salt Required")]/ancestor::*[.//select][1])[1]';
const SALT_SELECT = `${SALT_ROW}//select`;
const SALT_RENAME = `${SALT_ROW}//input[not(@type="checkbox") and not(@type="hidden") and not(@type="radio")]`;
const saltRow = (name: string) => `xpath=//div[@role="row"][.//div[@col-id="name"][normalize-space()="${name}"]]`;
const LINE1 = (item: string) => `xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")])[1]`;

async function openCreateItem(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
}

const selected = async (app: App, sel: string) => app.page.locator(sel).first()
  .evaluate((e) => { const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim(); }).catch(() => '');

/** Create Item settings: 'Salt Required ?' = `want`. Returns the value before and the salt box caption (Rename text). */
async function saltRequired(app: App, want: string): Promise<{ before: string; caption: string }> {
  await openCreateItem(app);
  await app.click('#aControlRoomSetting', { note: 'Create Item: Settings icon' });
  await app.sleep(1.5);
  const before = await selected(app, SALT_SELECT);
  const caption = (await app.page.locator(SALT_RENAME).first().inputValue().catch(() => '')).trim() || 'Salt';
  if (before && before !== want) await app.select(SALT_SELECT, want, { note: `'Salt Required ?' = ${want} (was ${before})` });
  await app.press('Escape', { note: 'Esc saves the settings' });
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  return { before, caption };
}

const fillMandatoryItemFields = async (app: App, product: string): Promise<void> => {
  // masters/TC_CHEM_124 (live 11-Dec-2026)
  await app.fill('#txtProduct', product);
  await app.click('#unit');
  await app.sleep(1);
  for (const ch of 'PCS') await app.press(ch);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#hsn:focus');
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txtcompName:focus');
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
};

async function createItemWithSalt(app: App, name: string, salt: string, caption: string): Promise<void> {
  const box = `xpath=(//label[normalize-space()="${caption}"]/following::input[not(@type="hidden")][1])[1]`;
  await openCreateItem(app);
  await fillMandatoryItemFields(app, name);
  await app.click(box, { note: `${caption} box` });
  await app.press('Space', { note: 'open the salt list' });
  await app.sleep(2);
  await app.fill(`xpath=(//${M}//input[@id="SearchBox" or contains(@placeholder,"Search")])[last()]`, salt, { insideModal: true, note: `Search ${salt}` });
  await app.sleep(2.5);
  await app.click(`xpath=//${M}//div[@role="gridcell"][normalize-space()="${salt}"]`, { insideModal: true, note: `Salt ${salt}` });
  await app.press('Enter', { optional: true, ifText: salt });
  await app.sleep(1.5);
  await app.assertValue(box, salt, { note: `Salt = ${salt}` });
  await app.press('F10', { note: 'F10 Save' });
  await app.waitText('Do you want to add item Opening', { note: `${name} saved` });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
}

async function saltList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('salt');
  await app.waitText('Salt List');
  await app.sleep(2);
}

async function createSalt(app: App, name: string): Promise<void> {
  await saltList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Salt');
  await app.sleep(2);
  await app.fill('#txtSaltName', name, { note: `Salt Name ${name}` });
  await app.click('#btn-Save', { insideModal: true, note: 'F10 Save' });
  await app.sleep(3);
  await app.click('#btn-Close', { optional: true, insideModal: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

/** Sale bill line 1: Product cell -> Enter -> Select Item -> search `item` -> Enter (sales/TC_CHEM_194). */
async function typeItem(app: App, item: string): Promise<void> {
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Item cell of line 1' });
  await app.press('Enter', { target: '#txt-itemLinkID-0', unlessText: 'Total no of items', note: 'Item cell Enter: Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Type ${item}` });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems', note: `Enter selects ${item}` });
  await app.sleep(2.5);
}

test('Prohibited salt: its items cannot be billed',
  { tag: ['@TC_CHEM_136', '@p2', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_136', createsData: true });
  const saltBan = os.freshName('QA_SALT_BAN');
  const saltOk = os.freshName('QA_SALT_OK');
  const banItem = os.freshName('QA_BAN_ITEM');
  const okItem = os.freshName('QA_OK136');
  const party = os.freshName('QA_Party_136');
  const supplier = os.freshName('QA_Supp_136');
  let setting = { before: '', caption: 'Salt' };
  let alert = '';

  try {
    await app.useCompany(CO);
    // preconditions (test data): two salts, 'Salt Required ?' = Yes, two items with stock
    await createSalt(app, saltBan);
    await createSalt(app, saltOk);
    setting = await saltRequired(app, 'Yes');
    await createItemWithSalt(app, banItem, saltBan, setting.caption);
    await createItemWithSalt(app, okItem, saltOk, setting.caption);
    await td.buyBatch(app, { item: banItem, batch: 'QA_B_136B', mmyy: '1228', qty: 10, supplier });
    await td.buyBatch(app, { item: okItem, batch: 'QA_B_136K', mmyy: '1228', qty: 10, supplier });

    await test.step('1. Open Master > Inventory Master > Salt', async () => {
      await saltList(app);
    });

    await test.step('2. Find QA_SALT_BAN, click Modify (F3), set Prohibited = Yes, click Update', async () => {
      await app.fill('#SearchBox', saltBan, { note: `Find ${saltBan}` });
      await app.sleep(3);
      await app.click(saltRow(saltBan), { note: `Select ${saltBan}` });
      await app.press('F3', { note: 'Modify (F3)' });
      await app.waitText('Modify Salt');
      await app.sleep(2);
      await app.click('#purpose', { optional: true, note: 'More Info (when Prohibited is under it)' });
      await app.select('#drpProhibited', 'Yes', { note: 'Prohibited = Yes' });
      await app.click('button#btn-Update >> visible=true', { insideModal: true, note: 'Update' });
      await app.sleep(3);
      await app.click('#btn-Close', { optional: true, insideModal: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      // read back: the salt keeps Prohibited = Yes
      await saltList(app);
      await app.fill('#SearchBox', saltBan);
      await app.sleep(3);
      await app.click(`${saltRow(saltBan)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${saltBan}` });
      await app.waitText('Modify Salt');
      await app.sleep(2);
      await app.assertValue('#drpProhibited', 'Yes', { note: `${saltBan} is Prohibited = Yes` });
      await app.click('#btn-Close', { optional: true, insideModal: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
    });

    await test.step('3. Open Sale > Bill > Create (Alt+N)', async () => {
      await os.newSaleBill(app);
    });

    await test.step('4. Pick party QA_Party_Debtor', async () => {
      await os.createParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
    });

    await test.step('5. In the Item cell type QA_BAN_ITEM and press Enter to select it', async () => {
      await typeItem(app, banItem);
    });

    await test.step('6. Read the alert and click OK', async () => {
      await app.waitText('Item Prohibited From Salt', { timeoutMs: 10000, note: "alert 'Item Prohibited From Salt'" });
      alert = (await app.page.locator(`${M}:visible`).last().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
      await app.note(`alert: ${alert}`);
      await app.screenshot('TC_CHEM_136_alert');
      await app.click(`xpath=(//${M}//button[@id="btnYes" or normalize-space()="OK" or normalize-space()="Ok"])[last()]`, { insideModal: true, note: 'OK' });
      await app.sleep(2);
    });

    await test.step('7. Look at the item grid', async () => {
      await app.press('Escape', { optional: true, ifText: 'Total no of items', note: 'close the item list if it is still open' });
      await app.sleep(1);
      await app.assertNotVisible(LINE1(banItem), { note: `${banItem} is NOT added to the grid (row stays empty)` });
      await app.assertNotVisible('xpath=//*[normalize-space(text())="Closing Qty."]', { note: 'no batch window for the prohibited item' });
      // expected 3: an item of a salt that is not prohibited can still be billed
      await typeItem(app, okItem);
      await app.waitText('Closing Qty.', { note: `batch window of ${okItem}` });
      await app.press('Enter', { note: 'Take the batch' });
      await app.sleep(2);
      await app.assertVisible(LINE1(okItem), { note: `${okItem} (salt ${saltOk}, not prohibited) is added to the grid` });
      await app.screenshot('TC_CHEM_136_grid');
    });

    await test.step('8. Press Esc and close the bill without saving', async () => {
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (setting.before && setting.before !== 'Yes') {
        await openCreateItem(app);
        await app.click('#aControlRoomSetting', { note: 'Settings icon' });
        await app.sleep(1.5);
        await app.select(SALT_SELECT, setting.before, { note: `put back 'Salt Required ?' = ${setting.before}` });
        await app.press('Escape');
        await app.sleep(2);
      }
      await os.home(app);
    });
  }
});
