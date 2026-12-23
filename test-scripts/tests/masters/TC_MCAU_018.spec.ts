// TC_MCAU_018: Serial No. Wise group allows at most 10 titles (boundary 10 / 11)   (P2)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW Multi Group QA_Serial10_<time> (for QA_Serial10) with the titles Item Serial Number, T2 ... T10.
// Data notes: company QA Mobile Trade (the sheet); no Control Room setting is touched.
// Destructive: yes: saves one group; the clean-up deletes it.
// Data note: the sheet asks to record the 11th title's message text: it is noted, and the refusal is asserted
// (a message is shown and T11 is not in the grid).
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

test('Serial No. Wise group allows at most 10 titles (boundary 10 / 11)',
  { tag: ['@TC_MCAU_018', '@p2', '@masters', '@multigroup'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_018', createsData: true });
  const group = os.freshName('QA_Serial10');
  const ten = ['Item Serial Number', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10'];
  const count = async () => { let n = 0; for (const t of [...ten, 'T11']) if (await titleShown(app, t)) n++; return n; };
  let msg = '';
  try {
    await test.step('1. Log in and open QA Mobile Trade', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step("2. Open Master > Inventory Master > Multi Group and click '+' (Create); the 'Multi Group' (Group Master) window opens", async () => {
      await multiGroupList(app);
      await app.press('F2', { note: 'Create (+)' });
      await app.sleep(2);
      await app.assertVisible('#txtGroupname', { note: 'the Multi Group window is open' });
    });

    await test.step('3. Group Name: QA_Serial10', async () => {
      await app.fill('#txtGroupname', group, { note: `Group Name ${group}` });
    });

    await test.step("4. Click 'Serial No Wise' and read the red note", async () => {
      await app.click('#txtserialwise', { note: 'Serial No Wise' });
      await app.sleep(1.5);
      if (app.failed) return;
      const text = await app.page.locator('body').innerText();
      expect(text, "red note 'Note: You can use maximum 10 Serial No.' is shown").toMatch(/Note\s*:?\s*You can use maximum 10 Serial No/i);
    });

    await test.step("5. Keep 'Item Serial Number' and add titles T2, T3 ... T10 (10 titles in total)", async () => {
      for (const t of ten.slice(1)) await addTitle(app, t);
      if (app.failed) return;
      for (const t of ten) expect(await titleShown(app, t), `title ${t} is accepted`).toBe(true);
      expect(await count(), '10 titles are accepted').toBe(10);
    });

    await test.step('6. Try to add an 11th title T11', async () => {
      const t0 = app.failed ? 0 : await pageNow(app.page);
      await addTitle(app, 'T11');
      msg = await saidSince(app, t0);
    });

    await test.step('7. Read the message shown and count the grid rows', async () => {
      await app.note(`Message on the 11th title: '${msg}'`);
      if (app.failed) return;
      expect(msg, 'the 11th title is refused with a message').not.toBe('');
      expect(await titleShown(app, 'T11'), 'the 11th title is refused (T11 is not in the grid)').toBe(false);
      expect(await count(), 'the grid keeps 10 rows').toBe(10);
      await app.click('#btnOk', { optional: true, insideModal: true });
    });

    await test.step("8. Click 'Save' (F10)", async () => {
      await app.press('F10', { note: 'Save (F10)' });
      await app.waitText('Record Saved Successfully');
      await app.press('Escape', { optional: true });
      await reopen(app, group);
      if (app.failed) return;
      for (const t of ten) expect(await titleShown(app, t), `stored title ${t}`).toBe(true);
      expect(await count(), 'Save stores 10 titles').toBe(10);
      await app.press('Escape');
      await app.click('#btnYes', { optional: true, insideModal: true });
    });
  } finally {
    await app.cleanup(async () => {
      await deleteGroup(app, group);
    });
  }
});
