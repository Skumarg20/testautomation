// TC_CHEM_134: Item linked to a salt is listed under that salt   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Company: QA Chemist (Chemist trade, business type 5).
// Test data the script makes itself: salt QA_SALT_PARA_<time> (in place of TC_CHEM_132's QA_SALT_PARA: no case depends on an
// earlier one) and the items QA_PARA_500_A_<time> / QA_PARA_500_B_<time> with that salt; all deleted at the end.
// Setting: the Create Item screen setting 'Salt Required ?' must be Yes (sheet precondition): when it is not, it is set to
// Yes for the test and put back at the end (as masters/TC_CHEM_133 sets it: Settings icon #aControlRoomSetting, Esc saves).
// Screens: Salt List / Create Salt (#txtSaltName, #btn-Save) as masters/TC_CHEM_132; Create Item as masters/TC_CHEM_124
// (live 11-Dec-2026). TODO live: the item's Salt box (found by its caption = the setting's Rename text, Space opens the salt
// list) and the Item list F8 filter window (ControlRoom/itemlist.setting.html: salt select #salt) and its OK button.
// Expected (sheet): both items are listed; items with other salts are not. The company has other items (other salts or none),
// so "every listed row is A or B" proves the filter.
// Destructive: creates one salt and two items, and deletes them.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Chemist';
const M = 'ngb-modal-window';
const SALT_ROW = 'xpath=(//*[starts-with(normalize-space(text()),"Salt Required")]/ancestor::*[.//select][1])[1]';
const SALT_SELECT = `${SALT_ROW}//select`;
const SALT_RENAME = `${SALT_ROW}//input[not(@type="checkbox") and not(@type="hidden") and not(@type="radio")]`;
const itemRow = (name: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${name}"]]`;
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

/** Create Item settings: 'Salt Required ?' = Yes. Returns the value before, and the salt box caption (its Rename text). */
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
  await app.note(`'Salt Required ?' was ${before || '?'}; salt box caption '${caption}'`);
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
  await app.assertVisible('#taxxCategory:focus');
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

/** Create Item with Salt = `salt` (the salt box: caption, Space -> salt list, search, row, Enter); F10. */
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

async function createSalt(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.openScreen('salt');
  await app.waitText('Salt List');
  await app.sleep(2);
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

async function deleteRowIn(app: App, row: string, open: () => Promise<void>, search: string, searchBox: string): Promise<void> {
  await open();
  await app.fill(searchBox, search, { optional: true });
  await app.sleep(3);
  await app.click(row, { optional: true });
  await app.click(`${row}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
  await app.waitText('Are you sure you want to delete the selected Record?', { optional: true, timeoutMs: 6000 });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
}

test('Item linked to a salt is listed under that salt',
  { tag: ['@TC_CHEM_134', '@p2', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_134', createsData: true });
  const salt = os.freshName('QA_SALT_PARA');
  const itemA = os.freshName('QA_PARA_500_A');
  const itemB = os.freshName('QA_PARA_500_B');
  let setting = { before: '', caption: 'Salt' };

  try {
    await app.useCompany(CO);
    // preconditions: the salt, and 'Salt Required ?' = Yes
    await createSalt(app, salt);
    setting = await saltRequired(app, 'Yes');

    await test.step('1-2. Master > Inventory Master > Item > Create; Name QA_PARA_500_A, Salt = QA_SALT_PARA; press F10', async () => {
      await createItemWithSalt(app, itemA, salt, setting.caption);
    });

    await test.step('3. Create QA_PARA_500_B with Salt = QA_SALT_PARA; F10', async () => {
      await createItemWithSalt(app, itemB, salt, setting.caption);
    });

    await test.step('4-5. In the Item list press F8 (Filter); select salt QA_SALT_PARA; OK', async () => {
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List' });
      await app.waitText('Item List');
      await app.sleep(3);
      await app.press('F8', { note: 'F8 Filter' });
      await app.sleep(2);
      await app.select('#salt', salt, { note: `Salt ${salt}` });
      await app.click(`xpath=(//${M}//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Apply"])[last()]`, { insideModal: true, note: 'OK' });
      await app.sleep(4);
    });

    await test.step('6. Read the listed items', async () => {
      const listed = (await app.page.locator('xpath=//div[@role="row"][@row-index]//div[@col-id="Product"]').allInnerTexts().catch(() => [] as string[]))
        .map((t) => t.trim()).filter(Boolean);
      await app.note(`Items listed for ${salt}: ${listed.join(' | ')}`);
      await app.screenshot('TC_CHEM_134');
      if (!app.failed) {
        expect(listed, `${itemA} is listed`).toContain(itemA);
        expect(listed, `${itemB} is listed`).toContain(itemB);
        expect(listed.filter((n) => n !== itemA && n !== itemB), 'items with other salts are not listed').toEqual([]);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await app.press('Escape', { optional: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      const itemList = async () => { await os.home(app); await app.press('Alt+i'); await app.sleep(3); };
      for (const n of [itemA, itemB]) await deleteRowIn(app, itemRow(n), itemList, n, 'input[placeholder="Search here.."]');
      await deleteRowIn(app, saltRow(salt), async () => { await os.home(app); await app.openScreen('salt'); await app.sleep(2); }, salt, '#SearchBox');
      if (setting.before && setting.before !== 'Yes') {
        await openCreateItem(app);
        await app.click('#aControlRoomSetting', { note: 'Settings icon' });
        await app.sleep(1.5);
        await app.select(SALT_SELECT, setting.before, { note: `put back 'Salt Required ?' = ${setting.before}` });
        await app.press('Escape');
        await app.sleep(2);
        await app.press('Escape', { optional: true });
        await app.click('#btnYes', { optional: true, insideModal: true });
      }
      await os.home(app);
    });
  }
});
