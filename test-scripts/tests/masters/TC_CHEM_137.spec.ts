// TC_CHEM_137: Salt Maximum Rate: sale above it is warned   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Company: QA Chemist (business type 5).
// Test data the script makes itself (fresh names): salt QA_SALT_MAX_<time>, item QA_MAX_ITEM_<time> with that salt and a
// stocked batch (lib/testData buyBatch), and a new debtor QA_Party_137_<time> (sheet QA_Party_Debtor).
// Data note: buyBatch gives the batch MRP 80 (sheet: MRP 100). The sheet's sale rate 60 is below both, so the only limit
// that rate 60 can cross is the salt's Maximum Rate 50 - the point of the case.
// Setting: the Create Item screen setting 'Salt Required ?' must be Yes to give an item a salt; when it is not, it is set to
// Yes and put back at the end (masters/TC_CHEM_133).
// Screens: Salt List / Modify Salt as masters/TC_CHEM_132; Maximum Rate box #txtMaximumRate (add.salt.component.html,
// (blur) onMaxRateChange); sale bill line as sales/TC_CHEM_194. TODO live: the item's Salt box, the Update button.
// QUESTION: masters/TC_CHEM_132 (run 11-Dec-2026, V 4.3.617.b) saw NO Maximum Rate field on Create Salt; this test looks for
//   it on Modify Salt (also under More Info) and fails at step 2 if the field is not there.
// QUESTION: no consumer of the salt MaximumRate is known (sheet refs: the warning is the case author's assumption). The test
//   asserts the sheet's expected warning (a message about the maximum rate when the Rate cell is left).
// Destructive: creates a salt, an item, a party and a purchase bill (stock); the sale bill is closed without saving.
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

/** Salt List: select the salt and Modify it ('Modify Salt'); More Info is ticked so the detail boxes show. */
async function modifySalt(app: App, name: string): Promise<void> {
  await saltList(app);
  await app.fill('#SearchBox', name, { note: `Find ${name}` });
  await app.sleep(3);
  await app.click(saltRow(name), { note: `Select ${name}` });
  await app.click(`${saltRow(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Modify ${name}` });
  await app.waitText('Modify Salt');
  await app.sleep(2);
  if (!app.failed && !(await app.page.locator('#txtMaximumRate').isVisible().catch(() => false))) {
    await app.click('#purpose', { optional: true, note: 'More Info (when Maximum Rate is under it)' });
    await app.sleep(1);
  }
}

test('Salt Maximum Rate: sale above it is warned',
  { tag: ['@TC_CHEM_137', '@p3', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_137', createsData: true });
  const salt = os.freshName('QA_SALT_MAX');
  const item = os.freshName('QA_MAX_ITEM');
  const party = os.freshName('QA_Party_137');
  let setting = { before: '', caption: 'Salt' };

  try {
    await app.useCompany(CO);
    // preconditions (test data)
    await createSalt(app, salt);
    setting = await saltRequired(app, 'Yes');
    await createItemWithSalt(app, item, salt, setting.caption);
    await td.buyBatch(app, { item, batch: 'QA_B_137', mmyy: '1228', qty: 10, supplier: os.freshName('QA_Supp_137') });

    await test.step('1. Open Master > Inventory Master > Salt, Modify QA_SALT_MAX', async () => {
      await modifySalt(app, salt);
    });

    await test.step('2. Type Maximum Rate = 50 and press Tab; note any message', async () => {
      const toasts = os.watchToasts(app);
      await app.press('Control+a', { target: '#txtMaximumRate' });
      await app.fill('#txtMaximumRate', '50', { insideModal: true, note: 'Maximum Rate 50' });
      await app.press('Tab', { target: '#txtMaximumRate' });
      await app.sleep(1.5);
      await app.note(`message after Tab on Maximum Rate: ${(await toasts()) || '(none)'}`);
    });

    await test.step('3. Click Update; reopen and check Maximum Rate shows 50', async () => {
      await app.click('button#btn-Update >> visible=true', { insideModal: true, note: 'Update' });
      await app.sleep(3);
      await app.click('#btn-Close', { optional: true, insideModal: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await modifySalt(app, salt);
      const v = await app.readValue('#txtMaximumRate', 'maxRate', { note: 'Maximum Rate after Update' });
      if (!app.failed) expect(os.num(v), 'Salt keeps Maximum Rate 50 after Update').toBe(50);
      await app.click('#btn-Close', { optional: true, insideModal: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
    });

    await test.step('4. Open Sale > Bill > Create (Alt+N), pick party QA_Party_Debtor', async () => {
      await os.newSaleBill(app);
      await os.createParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
    });

    await test.step('5. Add QA_MAX_ITEM, pick its batch, Qty 1', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Item cell of line 1' });
      await app.press('Enter', { target: '#txt-itemLinkID-0', unlessText: 'Total no of items', note: 'Select Item' });
      await app.waitText('Total no of items');
      await app.sleep(1.5);
      await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
      await app.sleep(2);
      await app.press('Enter', { target: 'input#searchItems', note: `Take ${item}` });
      await app.waitText('Closing Qty.', { note: 'Item Batch window' });
      await app.press('Enter', { note: 'Take the batch' });
      await app.sleep(1.5);
      await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
      await app.fill('#txt-unitToEnteredValue-0', 1, { note: 'Qty 1' });
      await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
      await app.sleep(1.5);
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")])[1]`, { note: `Line 1 is ${item}` });
    });

    await test.step('6-7. Type Rate 60 and press Enter; read any alert; press Esc and close without saving', async () => {
      const toasts = os.watchToasts(app);
      await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
      await app.fill('#txt-salePurchaseRate-0', 60, { note: 'Rate 60' });
      await app.press('Enter', { target: '#txt-salePurchaseRate-0', note: 'leave the Rate cell' });
      await app.sleep(2.5);
      const windows = (await app.page.locator(`${M}:visible, .swal2-popup:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ');
      const said = `${await toasts()} | ${windows}`.replace(/\s+/g, ' ');
      await app.note(`after Rate 60: ${said}`);
      await app.screenshot('TC_CHEM_137_rate60');
      if (!app.failed) expect(said, 'a warning that rate 60 is above the salt maximum rate 50').toMatch(/max(imum)?\.?\s*rate/i);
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
