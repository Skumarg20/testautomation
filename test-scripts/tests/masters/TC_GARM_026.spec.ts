// TC_GARM_026: Multi Group list add, edit, delete and search/reset work without blank rows (MBC-18959)   (P3; QA Garment)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it typed the parameter into a box id that other specs do not
// use, never compared the list before / after the search, and checked 'no blank rows' only once.
// Screens / selectors: side-menu search 'Master / Inventory Master / Multi Group', F2, #txtGroupname, #txtisParameter
// (Parameter Wise), #txtparamname + #parammethod + 'Save Parameter' (masters/TC_GARM_013, TC_MCAU_025, TC_MCAU_039);
// list rows with Grideditbtn / Griddeletetbtn as in the other masters lists.
// Test data the script makes itself: a NEW group per run (QA_Tmp2_GARM_026_<ddHHmmss>; the sheet's QA_Tmp2 + a time so a
// rerun never meets an old one), Parameter Wise with one Manual parameter QA_Size. The case deletes it itself (step 6).
// Destructive: creates, updates and deletes one group in QA Garment (deleted again in the clean-up if the test stopped early).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Garment';
const SEARCH = 'input[placeholder="Search here.."] >> visible=true';
const row = (name: string) => `xpath=//div[@role="row"][.//div[normalize-space()="${name}"]]`;

async function menu(app: App, search: string, path: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true, note: `Menu search: ${search}` });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true, note: path });
  await app.sleep(3);
}

/** Rows of the Multi Group list grid: their text, and how many are blank. */
async function listState(app: App): Promise<{ names: string[]; blank: number }> {
  if (app.failed) return { names: [], blank: 0 };
  await app.sleep(1.5);
  return app.page.evaluate(() => {
    const rows = [...document.querySelectorAll('.ag-center-cols-container [role=row][row-index]')]
      .filter((r) => !r.closest('ngb-modal-window')) as HTMLElement[];
    const texts = rows.map((r) => (r.innerText || '').replace(/\s+/g, ' ').trim());
    return { names: texts.filter(Boolean), blank: texts.filter((t) => !t).length };
  });
}

async function search(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: text ? `Search ${text}` : 'Clear the search' });
  await app.sleep(2.5);
}

test('Multi Group list add, edit, delete and search/reset work without blank rows (MBC-18959)',
  { tag: ['@TC_GARM_026', '@p3', '@masters', '@multi-group'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_026', createsData: true });
  const group = os.freshName('QA_Tmp2_GARM_026');
  let full: string[] = [];
  let deleted = false;

  try {
    await test.step('1. Open Master > Inventory Master > Multi Group list', async () => {
      await app.useCompany(CO);
      await menu(app, 'Multi Group', 'Master / Inventory Master / Multi Group');
      await app.waitText('Multi Group');
      const s = await listState(app);
      full = s.names;
      expect(s.blank, 'no blank rows in the list when it opens').toBe(0);
    });

    await test.step(`2. Click '+', create group QA_Tmp2 (Parameter Wise, one Manual parameter) and Save`, async () => {
      await app.press('F2', { note: "'+' (Create)" });
      await app.sleep(2);
      await app.fill('#txtGroupname', group, { note: `Group Name ${group}` });
      await app.click('#txtisParameter', { note: 'Parameter Wise' });
      await app.fill('#txtparamname', 'QA_Size', { note: 'Parameter Name QA_Size' });
      await app.select('#parammethod', 'Manual', { note: 'Input Method Manual' });
      await app.clickText('Save Parameter');
      await app.click('#btnOk', { optional: true, insideModal: true });
      await app.sleep(1.5);
      await app.press('F10', { note: 'Save' });
      await app.waitText('Record Saved Successfully');
      await app.sleep(2);
      await app.press('Escape', { optional: true, note: 'Back to the list' });
      await app.sleep(2);
      const s = await listState(app);
      expect(s.blank, 'after add: no blank rows').toBe(0);
    });

    await test.step('3. In the list search box type QA_Tmp2', async () => {
      await search(app, group);
      const s = await listState(app);
      expect(s.names.length, 'search shows only the test group (one row)').toBe(1);
      expect(s.names[0], 'the one row is the test group').toContain(group);
      expect(s.blank, 'no blank rows in the search result').toBe(0);
    });

    await test.step('4. Click reset / clear the search', async () => {
      await search(app, '');
      const s = await listState(app);
      expect(s.blank, 'after reset: no blank rows').toBe(0);
      expect(s.names.length, 'reset restores the full list (more than the one searched row)').toBeGreaterThan(1);
      expect(s.names.some((n) => n.includes(group)), 'the test group is in the restored list').toBe(true);
      for (const n of full.slice(0, 5)) expect(s.names, `group row "${n}" is back after reset`).toContain(n);
    });

    await test.step('5. Edit QA_Tmp2, change nothing, click Update', async () => {
      await search(app, group);
      await app.click(row(group), { note: `Row ${group}` });
      await app.click(`${row(group)}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Edit' });
      await app.sleep(2);
      await app.assertValue('#txtGroupname', group, { note: 'the group is open for edit' });
      await app.click('xpath=//button[contains(normalize-space(.),"Update")]', { note: 'Update' });
      await app.waitText('Record Updated Successfully');
      await app.sleep(2);
      await app.press('Escape', { optional: true, note: 'Back to the list' });
      await app.sleep(2);
      await search(app, group);
      const s = await listState(app);
      expect(s.names.length, 'after edit: the group is listed once').toBe(1);
      expect(s.blank, 'after edit: no blank rows').toBe(0);
    });

    await test.step('6. Delete QA_Tmp2 and confirm', async () => {
      await app.click(row(group), { note: `Row ${group}` });
      await app.click(`${row(group)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: 'Delete' });
      await app.waitText('Are you sure you want to delete');
      await app.click('#btnYes', { insideModal: true, note: 'Yes' });
      await app.sleep(3);
      deleted = true;
    });

    await test.step('7. Watch the list after each action', async () => {
      await search(app, group);
      const one = await listState(app);
      expect(one.names.filter((n) => n.includes(group)).length, 'the test group is gone after delete').toBe(0);
      expect(one.blank, 'after delete: no blank rows (search)').toBe(0);
      await search(app, '');
      const s = await listState(app);
      expect(s.blank, 'after delete: no blank rows (full list)').toBe(0);
      expect(s.names.some((n) => n.includes(group)), 'the test group is not in the full list').toBe(false);
      await app.screenshot('TC_GARM_026');
    });
  } finally {
    await app.cleanup(async () => {
      if (!deleted) {
        await menu(app, 'Multi Group', 'Master / Inventory Master / Multi Group');
        await app.fill(SEARCH, group, { optional: true });
        await app.sleep(2);
        await app.click(`${row(group)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Clean-up: delete the test group' });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(2);
      }
      await os.home(app);
    });
  }
});
