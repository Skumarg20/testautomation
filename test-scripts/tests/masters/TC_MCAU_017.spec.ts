// TC_MCAU_017: Serial No. Wise group pre-fills the title 'Item Serial Number', which can be renamed or deleted   (P2)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW Multi Group QA_TmpSerial_<time> (for QA_TmpSerial) with the title IMEI Number.
// Data notes: company QA Mobile Trade (the sheet); no Control Room setting is touched.
// Destructive: yes: saves one group; the clean-up deletes it.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

// Multi Group selectors from masters/TC_MCAU_016, TC_MCAU_039, TC_GARM_016/023, TC_MCAU_025 (side-menu search
// 'Master / Inventory Master / Multi Group', F2, #txtGroupname, #txtserialwise, #txtparamname, #parammethod, 'Save Parameter',
// #btnOk, 'Record Saved Successfully', list Grideditbtn / Griddeletetbtn). None of these was run live yet.
// TODO live: the title grid rows and their edit (pencil) / delete (trash) icons are found by the title text and by
// class/title words; the rename is typed in the title box (#txtparamname) and kept with the Save/Update Parameter button.
const COMPANY = 'QA Mobile Trade';
const listRow = (name: string) => `//div[@role="row"][.//div[normalize-space()="${name}"]]`;
const titleRowX = (t: string) => `//*[@role="row" or self::tr][.//*[normalize-space()="${t}"]]`;
const ICON = (t: string, words: string[]) => `xpath=(${titleRowX(t)}//*[${words.map((w) =>
  `contains(translate(@class,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"${w}") or contains(translate(@title,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"${w}")`).join(' or ')}])[1]`;
const PARAM_BTN = 'xpath=//button[contains(normalize-space(),"Parameter")]';

async function multiGroupList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Multi Group', { insideModal: true });
  await app.sleep(1.5);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Multi Group"]', { insideModal: true, note: 'Master > Inventory Master > Multi Group' });
  await app.waitText('Multi Group');
  await app.sleep(2);
}

/** Is a title row `t` on the screen? */
async function titleShown(app: App, t: string): Promise<boolean> {
  if (app.failed) return false;
  const loc = app.page.locator(`xpath=${titleRowX(t)}`);
  const n = Math.min(await loc.count().catch(() => 0), 8);
  for (let i = 0; i < n; i++) if (await loc.nth(i).isVisible().catch(() => false)) return true;
  return false;
}

/** Messages since `t0`: toasts and open windows other than the group window itself. */
async function saidSince(app: App, t0: number): Promise<string> {
  if (app.failed) return '';
  const toasts = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t);
  const boxes = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[]))
    .filter((b) => !/Group Name/i.test(b));
  const text = [...toasts, ...boxes].join(' | ').replace(/\s+/g, ' ').trim();
  await app.note(`The app said: ${text || '(nothing)'}`);
  return text;
}

/** Add one title (Manual input) with 'Save Parameter'. */
async function addTitle(app: App, t: string): Promise<void> {
  await app.fill('#txtparamname', t, { note: `Title ${t}` });
  await app.select('#parammethod', 'Manual', { optional: true, note: 'Input method Manual (when asked)' });
  await app.clickText('Save Parameter');
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Multi Group list: search the group and open it with Edit. */
async function reopen(app: App, group: string): Promise<void> {
  await multiGroupList(app);
  await app.fill('input[placeholder="Search here.."]', group, { note: `Search ${group}` });
  await app.sleep(2);
  await app.click(`xpath=${listRow(group)}`, { note: `Row ${group}` });
  await app.click(`xpath=${listRow(group)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${group}` });
  await app.sleep(3);
}

async function deleteGroup(app: App, group: string): Promise<void> {
  await multiGroupList(app);
  await app.fill('input[placeholder="Search here.."]', group, { optional: true });
  await app.sleep(2);
  await app.click(`xpath=${listRow(group)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Delete ${group}` });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

test("Serial No. Wise group pre-fills the title 'Item Serial Number', which can be renamed or deleted",
  { tag: ['@TC_MCAU_017', '@p2', '@masters', '@multigroup'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_017', createsData: true });
  const group = os.freshName('QA_TmpSerial');
  try {
    await test.step('1. Log in and open QA Mobile Trade', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step("2. Open Master > Inventory Master > Multi Group and click '+' (Create); the 'Multi Group' (Group Master) window opens", async () => {
      await multiGroupList(app);
      await app.press('F2', { note: "Create (+)" });
      await app.sleep(2);
      await app.assertVisible('#txtGroupname', { note: 'the Multi Group window is open' });
    });

    await test.step('3. Group Name: QA_TmpSerial', async () => {
      await app.fill('#txtGroupname', group, { note: `Group Name ${group}` });
    });

    await test.step("4. Click 'Serial No Wise'", async () => {
      await app.click('#txtserialwise', { note: 'Serial No Wise' });
      await app.sleep(1.5);
    });

    await test.step('5. Read the title grid: note the default row', async () => {
      const there = await titleShown(app, 'Item Serial Number');
      if (!app.failed) expect(there, "a default title 'Item Serial Number' appears in the grid").toBe(true);
    });

    await test.step("6. Click the edit (pencil) icon on 'Item Serial Number' and rename it to Serial No; confirm", async () => {
      await app.click(ICON('Item Serial Number', ['pencil', 'edit']), { note: 'Edit (pencil) on Item Serial Number' });
      await app.sleep(1);
      await app.fill('#txtparamname', 'Serial No', { note: 'Rename to Serial No' });
      await app.click(PARAM_BTN, { note: 'Save / Update Parameter' });
      await app.click('#btnOk', { optional: true, insideModal: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(1.5);
      if (app.failed) return;
      expect(await titleShown(app, 'Serial No'), 'the default title can be renamed: Serial No is in the grid').toBe(true);
      expect(await titleShown(app, 'Item Serial Number'), 'Item Serial Number is no longer in the grid').toBe(false);
    });

    await test.step('7. Click the delete (trash) icon on that row', async () => {
      await app.click(ICON('Serial No', ['trash', 'delete']), { note: 'Delete (trash) on Serial No' });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(1.5);
      if (!app.failed) expect(await titleShown(app, 'Serial No'), 'the renamed title can be deleted before save').toBe(false);
    });

    await test.step('8. Add a new title IMEI Number', async () => {
      await addTitle(app, 'IMEI Number');
      if (!app.failed) expect(await titleShown(app, 'IMEI Number'), 'IMEI Number is in the grid').toBe(true);
    });

    await test.step("9. Click 'Save' (F10) and reopen the group", async () => {
      await app.press('F10', { note: 'Save (F10)' });
      await app.waitText('Record Saved Successfully');
      await app.press('Escape', { optional: true });
      await reopen(app, group);
      if (app.failed) return;
      expect(await titleShown(app, 'IMEI Number'), 'after save IMEI Number is stored').toBe(true);
      expect(await titleShown(app, 'Item Serial Number'), 'after save Item Serial Number is not stored').toBe(false);
      expect(await titleShown(app, 'Serial No'), 'after save Serial No is not stored').toBe(false);
      await app.press('Escape');
      await app.click('#btnYes', { optional: true, insideModal: true });
    });
  } finally {
    await app.cleanup(async () => {
      await deleteGroup(app, group);
    });
  }
});
