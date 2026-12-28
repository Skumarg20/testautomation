// TC_CHEM_133: Salt Required? in Create Item settings shows / hides the Salt field and renames it   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) restored the setting with '{ctx.salt_orig}' and the name with a fixed
// 'Salt'; it now puts back exactly the value and the name it read first.
// Company: QA Chemist (Chemist trade, business type 5).
// Test data: none. Setting changed: the Create Item screen setting 'Salt Required ?' and its Rename text (careportal:296645:
// Create Item > Settings icon > 'Salt Required ?' with Rename; Esc saves). It is put back in the clean-up to the value and the
// name read before the test changed them.
// Data notes: the Settings icon is #aControlRoomSetting (the screen settings panel lib/app.formSetting opens); the panel's
// row is found by its caption 'Salt Required' (select) and the Rename box is the text box of the same row
// (ControlRoom/salt.setting.html: select #isSalt, rename #txtSalt). TODO live: the row's boxes.
// Destructive: changes an item-master screen setting and restores it.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Chemist';
const ROW = 'xpath=(//*[starts-with(normalize-space(text()),"Salt Required")]/ancestor::*[.//select][1])[1]';
const SALT_SELECT = `${ROW}//select`;
const SALT_RENAME = `${ROW}//input[not(@type="checkbox") and not(@type="hidden") and not(@type="radio")]`;
const QA_LABEL = 'xpath=//label[normalize-space()="QA Salt"] | //*[normalize-space(text())="QA Salt"][not(ancestor::*[contains(@class,"setting")])]';

/** Create Item: Settings icon -> the settings panel with 'Salt Required ?'. */
async function openSettings(app: App): Promise<void> {
  await app.click('#aControlRoomSetting', { note: 'Settings icon' });
  await app.sleep(1.5);
  await app.assertVisible(SALT_SELECT, { note: "'Salt Required ?' is in the settings" });
}

const selected = async (app: App, sel: string) => app.page.locator(sel).first()
  .evaluate((e) => { const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim(); }).catch(() => '');

/** 'Salt Required ?' = `value`, Rename = `name` (when given), then Esc as the sheet says (Esc saves). */
async function setSalt(app: App, value: string, name?: string): Promise<void> {
  await openSettings(app);
  await app.select(SALT_SELECT, value, { note: `'Salt Required ?' = ${value}` });
  await app.sleep(1);
  if (name !== undefined) {
    await app.click(SALT_RENAME, { note: 'Rename' });
    await app.press('Control+a', { target: SALT_RENAME });
    await app.fill(SALT_RENAME, name, { note: `Rename = '${name}'` });
    await app.press('Tab', { target: SALT_RENAME });
  }
  await app.press('Escape', { note: 'Esc saves the settings' });
  await app.sleep(3);
}

async function openCreateItem(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
}

test("Salt Required Setting Shows / Hides Salt Field → QA Chemist → Create Item → Settings: Salt Required Yes, Rename QA Salt → QA Salt Field Shown → Set No → Salt Field Hidden",
  { tag: ['@TC_CHEM_133', '@p2', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_133', createsData: false });
  let origValue = '';
  let origName = '';

  try {
    await app.useCompany(CO);

    await test.step('1. Master > Inventory Master > Item > Create', async () => {
      await openCreateItem(app);
    });

    await test.step('2. Click the Settings icon', async () => {
      await openSettings(app);
      origValue = await selected(app, SALT_SELECT);
      origName = (await app.page.locator(SALT_RENAME).first().inputValue().catch(() => '')).trim();
      await app.note(`setting before the test: 'Salt Required ?' = ${origValue || '?'}, name '${origName}'`);
      if (!app.failed) expect(origValue, "the current 'Salt Required ?' value is read (to put it back)").not.toBe('');
      await app.press('Escape', { note: 'close the settings (nothing changed yet)' });
      await app.sleep(2);
    });

    await test.step("3-4. 'Salt Required ?' = Yes; Rename = 'QA Salt'; press Esc to save the settings", async () => {
      await setSalt(app, 'Yes', 'QA Salt');
    });

    await test.step('5. Read the Create Item form', async () => {
      await app.screenshot('TC_CHEM_133_yes');
      await app.assertVisible(QA_LABEL, { note: "Yes: a field labelled 'QA Salt' is shown" });
      await app.assertVisible(`xpath=(//*[normalize-space(text())="QA Salt"]/following::input[not(@type="hidden")][1])[1]`, { note: "a box to pick a salt next to 'QA Salt'" });
    });

    await test.step("6. Open Settings again; 'Salt Required ?' = No; Esc", async () => {
      await setSalt(app, 'No');
    });

    await test.step('7. Read the form again; then restore the original setting / name', async () => {
      await app.screenshot('TC_CHEM_133_no');
      await app.assertNotVisible(QA_LABEL, { note: 'No: the salt field is hidden' });
      await app.assertNotVisible('xpath=//label[normalize-space()="Salt"]', { note: 'No: no Salt field under its old name either' });
    });
  } finally {
    await app.cleanup(async () => {
      if (origValue) {
        await app.press('Escape', { optional: true });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await openCreateItem(app);
        await setSalt(app, origValue, origName);
        await app.note(`setting put back: 'Salt Required ?' = ${origValue}, name '${origName}'`);
      }
      await app.press('Escape', { optional: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await os.home(app);
    });
  }
});
