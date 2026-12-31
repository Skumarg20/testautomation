// TC_CHEM_134: Item linked to a salt is listed under that salt   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word). Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 492
// (Priyanka Dixit, 24-12-2026: "Salt list will visible").
// Company: QA Chemist (Chemist trade, business type 5); login anuj opens it as QA GST Chemist.
// Test data the script makes itself: salt QA_SALT_PARA_<time> (in place of TC_CHEM_132's QA_SALT_PARA: no case depends on an
// earlier one) and the items QA_PARA_500_A_<time> / QA_PARA_500_B_<time> with that salt; all deleted at the end.
// Setting: the Create Item screen setting 'Salt Required ?' must be Yes (sheet precondition): when it is not, it is set to
// Yes for the test and put back at the end (as masters/TC_CHEM_133 sets it: Settings icon #aControlRoomSetting, Esc saves).
// Screens: Salt List / Create Salt (#txtSaltName, #btn-Save); Create Item with the salt box input#salt (Space -> 'Select
// Salt', row click takes it); Item List F8 = salt filter (careportal:296741: 'Filter' window, select the salt, Ok;
// itemmaster.component setFilterOnItemList keeps the filter in local storage, so the clean-up presses 'Clear Salt').
// Expected (sheet): both items are listed; items with other salts are not.
// live 30-Dec-2026 (runs/base): the F10 KEY pressed in the Salt box opens 'Select Salt' again and nothing is saved, so the
// item is saved with the form's 'F10 Save' button (lib/trackerF2Steps.saveItem).
// Destructive: creates one salt and two items, and deletes them.
// Written 16-Dec-2026 from the sheet steps; reworked 30-Dec-2026 by tracker agent F2 after the baseline run.
// Live status 30-Dec-2026: PASS - runs/F2_4/ajay/TC_CHEM_134-1 (QA Chemist, login ajay) (artifacts/tracker_2026-12-30/STATUS_F2.md).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as f2 from '../../lib/trackerF2Steps';
import * as m8 from '../../lib/trackerM8Steps';
import { describeScreen } from '../../lib/priyankaMastersSteps';

const CO = 'QA Chemist';
const M = 'ngb-modal-window';
const SALT_ROW = 'xpath=(//*[starts-with(normalize-space(text()),"Salt Required")]/ancestor::*[.//select][1])[1]';
const SALT_SELECT = `${SALT_ROW}//select`;

const selected = async (app: App, sel: string) => app.page.locator(sel).first()
  .evaluate((e) => { const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim(); }).catch(() => '');

/** Create Item settings: 'Salt Required ?' = `want`. Returns the value before. */
async function saltRequired(app: App, want: string): Promise<string> {
  await f2.openCreateItem(app);
  await app.click('#aControlRoomSetting', { note: 'Create Item: Settings icon' });
  await app.sleep(1.5);
  const before = await selected(app, SALT_SELECT);
  if (before && before !== want) await app.select(SALT_SELECT, want, { note: `'Salt Required ?' = ${want} (was ${before})` });
  await app.press('Escape', { note: 'Esc saves the settings' });
  await app.sleep(2);
  await m8.leaveItemForm(app);
  await app.note(`'Salt Required ?' was ${before || '?'}`);
  return before;
}

/** Product names of the rows the Item List shows now. */
const listedItems = async (app: App) => (await app.page.locator('xpath=//div[@role="row"][@row-index][not(ancestor::ngb-modal-window)]//div[@col-id="Product"]')
  .allInnerTexts().catch(() => [] as string[])).map((t) => t.trim()).filter(Boolean);

/** Item List: the 'Clear <salt>' button of an active salt filter is pressed (the filter is kept between visits). */
async function clearSaltFilter(app: App): Promise<void> {
  const btn = app.page.locator('xpath=//button[starts-with(normalize-space(),"Clear")][not(ancestor::ngb-modal-window)]').filter({ visible: true });
  const n = await btn.count().catch(() => 0);
  for (let i = 0; i < n; i++) {
    const t = ((await btn.first().innerText().catch(() => '')) || '').trim();
    await btn.first().click({ timeout: 3000 }).catch(() => undefined);
    await app.note(`Item List filter cleared: '${t}'`);
    await app.sleep(2);
  }
}

test('Item linked to a salt is listed under that salt → own salt + items A and B with that salt → Item List F8 filter by the salt → only A and B listed',
  { tag: ['@TC_CHEM_134', '@p2', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_134', createsData: true });
  const salt = os.freshName('QA_SALT_PARA');
  const itemA = os.freshName('QA_PARA_500_A');
  const itemB = os.freshName('QA_PARA_500_B');
  let before = '';

  try {
    await app.useCompany(CO);
    // preconditions: the salt, and 'Salt Required ?' = Yes
    await f2.createSalt(app, salt);
    before = await saltRequired(app, 'Yes');

    await test.step('1-2. Master > Inventory Master > Item > Create; Name QA_PARA_500_A, Salt = QA_SALT_PARA; press F10', async () => {
      await f2.createItem(app, itemA, salt);
    });

    await test.step('3. Create QA_PARA_500_B with Salt = QA_SALT_PARA; F10', async () => {
      await f2.createItem(app, itemB, salt);
    });

    await test.step('4-5. In the Item list press F8 (Filter); select salt QA_SALT_PARA; OK', async () => {
      await m8.itemList(app);
      await app.press('F8', { note: 'F8 Filter' });
      await app.sleep(2.5);
      await describeScreen(app, 'F8 window');
      const win = `xpath=(//${M})[last()]`;
      // the salt is chosen in the filter window: a drop-down offering the salt, else its list (search, row / tick)
      const viaSelect = await app.page.evaluate((s) => [...document.querySelectorAll('ngb-modal-window select')]
        .filter((e) => (e as HTMLElement).getClientRects().length)
        .map((e) => e as HTMLSelectElement).find((e) => [...e.options].some((o) => o.text.trim() === s))?.id || '', salt).catch(() => '');
      if (viaSelect) {
        await app.select(`${M} select#${viaSelect}`, salt, { insideModal: true, note: `Salt ${salt}` });
      } else {
        await app.fill(`${win}//input[@id="SearchBox" or contains(@placeholder,"Search")]`, salt, { insideModal: true, optional: true, note: `Search ${salt}` });
        await app.sleep(2.5);
        await app.click(`xpath=(//${M}//div[@role="row"][.//div[normalize-space()=${m8.xq(salt)}]]//input[@type="checkbox"])[1]`, { insideModal: true, optional: true, note: `Tick ${salt}` });
        if (!(await app.page.locator(`xpath=(//${M}//div[@role="row"][.//div[normalize-space()=${m8.xq(salt)}]]//input[@type="checkbox"])[1]`).isChecked().catch(() => false))) {
          await app.click(`xpath=(//${M}//div[@role="gridcell"][normalize-space()=${m8.xq(salt)}])[1]`, { insideModal: true, note: `Row ${salt}` });
        }
      }
      await app.sleep(1);
      if (await app.page.locator(`${M}:visible`).count().catch(() => 0)) {
        await app.click(`xpath=(//${M}//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Apply" or contains(normalize-space(),"Ok")])[last()]`, { insideModal: true, note: 'OK' });
      }
      await app.sleep(4);
    });

    await test.step('6. Read the listed items', async () => {
      const listed = await listedItems(app);
      const clear = await app.page.locator('xpath=//button[starts-with(normalize-space(),"Clear")][not(ancestor::ngb-modal-window)]').filter({ visible: true }).allInnerTexts().catch(() => [] as string[]);
      await app.note(`Items listed for ${salt}: ${listed.join(' | ') || '(none)'}; filter buttons: ${clear.join(' | ') || '(none)'}`);
      await app.screenshot('TC_CHEM_134');
      if (!app.failed) {
        expect(listed, `${itemA} is listed`).toContain(itemA);
        expect(listed, `${itemB} is listed`).toContain(itemB);
        expect(listed.filter((n) => n !== itemA && n !== itemB), 'items with other salts are not listed').toEqual([]);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await m8.leaveItemForm(app);
      await os.home(app);
      await m8.itemList(app);
      await clearSaltFilter(app);
      await f2.removeItems(app, [itemA, itemB]);
      await f2.deleteSalt(app, salt);
      if (before && before !== 'Yes') {
        await f2.openCreateItem(app);
        await app.click('#aControlRoomSetting', { note: 'Settings icon' });
        await app.sleep(1.5);
        await app.select(SALT_SELECT, before, { note: `put back 'Salt Required ?' = ${before}` });
        await app.press('Escape');
        await app.sleep(2);
        await m8.leaveItemForm(app);
      }
      await os.home(app);
    });
  }
});
