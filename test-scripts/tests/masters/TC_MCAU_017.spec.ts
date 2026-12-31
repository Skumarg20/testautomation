// TC_MCAU_017: Serial No. Wise group pre-fills the title 'Item Serial Number', which can be renamed or deleted   (P2)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 474
// (Priyanka Dixit: "Working fine").
// Test data the script makes itself: a NEW Multi Group QA_TmpSerial_<time> (for QA_TmpSerial) with the title IMEI Number.
// Data notes: company QA Mobile Trade (the sheet); no Control Room setting is touched.
// Destructive: yes: saves one group; the clean-up deletes it.
// Code (parameterinventoryconfig.components.ts): a new Serial No. Wise group starts with the row 'Item Serial Number'
// (onGridReadyserial :687); the title grid is NO / Title / Action, the Title cell is edited in place (editable unless the
// group is linked) and the Action column has only a delete button (columnDefsserial :223-235, isedit 0 / isdelete 1);
// deleteData :474-499 refuses to delete 'Item Serial Number' itself, asks to confirm any other title, then opens a new row.
// So step 6's "edit (pencil) icon" is the Title cell's own editor (the spec logs whether any pencil is there).
// Written 16-Dec-2026 from the sheet steps; 30-Dec-2026 (tracker agent F5) list title 'Group Master' and the title grid
// steps from the code (base run 30-Dec failed at wait_text 'Multi Group'). Live status: artifacts/tracker_2026-12-30/STATUS_F5.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as f5 from '../../lib/trackerF5Steps';

const COMPANY = 'QA Mobile Trade';

test("Serial No. Wise group pre-fills the title 'Item Serial Number', which can be renamed or deleted → Multi Group → Create → Serial No Wise → default title 'Item Serial Number' → rename to Serial No → delete it → add IMEI Number → Save → reopen: only IMEI Number stored",
  { tag: ['@TC_MCAU_017', '@p2', '@masters', '@multigroup'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_017', createsData: true });
  const group = os.freshName('QA_TmpSerial');
  let saved = false;
  try {
    await test.step('1. Log in and open QA Mobile Trade', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step("2. Open Master > Inventory Master > Multi Group and click '+' (Create); the 'Multi Group' (Group Master) window opens", async () => {
      await f5.multiGroupList(app);
      await f5.newGroupWindow(app);
    });

    await test.step('3. Group Name: QA_TmpSerial', async () => {
      await app.fill('#txtGroupname', group, { note: `Group Name ${group}` });
    });

    await test.step("4. Click 'Serial No Wise'", async () => {
      await app.click('#txtserialwise', { note: 'Serial No. Wise' });
      await app.sleep(2);
    });

    await test.step('5. Read the title grid: note the default row', async () => {
      const t = await f5.serialTitles(app);
      await app.note(`title grid: ${JSON.stringify(t)}`);
      if (!app.failed) expect(t, "a default title 'Item Serial Number' appears in the grid").toEqual(['Item Serial Number']);
    });

    await test.step("6. Click the edit (pencil) icon on 'Item Serial Number' and rename it to Serial No; confirm", async () => {
      const pencils = app.failed ? 0 : await app.page.locator('xpath=//div[contains(@class,"ag-root")][.//div[contains(@class,"ag-header-cell")][@col-id="Title"]]//div[@row-index="0"]//button[starts-with(@id,"Grideditbtn")]').count();
      await app.note(`pencil (edit) buttons on the row: ${pencils} (code: the Action column has delete only; the Title cell is edited in place)`);
      await f5.setTitle(app, 0, 'Serial No');
      const t = await f5.serialTitles(app);
      await app.note(`title grid after the rename: ${JSON.stringify(t)}`);
      if (!app.failed) expect(t, 'the default title can be renamed: the grid holds Serial No (not Item Serial Number)').toEqual(['Serial No']);
    });

    await test.step('7. Click the delete (trash) icon on that row', async () => {
      const said = await f5.deleteTitle(app, 'Serial No');
      const t = await f5.serialTitles(app);
      await app.note(`title grid after the delete: ${JSON.stringify(t)} (app: ${said})`);
      if (!app.failed) expect(t, 'the renamed title can be deleted before save').not.toContain('Serial No');
    });

    await test.step('8. Add a new title IMEI Number', async () => {
      await f5.addTitle(app, 'IMEI Number');
      const t = await f5.serialTitles(app);
      await app.note(`title grid: ${JSON.stringify(t)}`);
      if (!app.failed) expect(t, 'the grid holds only IMEI Number').toEqual(['IMEI Number']);
    });

    await test.step("9. Click 'Save' (F10) and reopen the group", async () => {
      const out = await f5.saveGroup(app, group);
      if (!app.failed) expect(out, `group ${group} is saved`).toMatch(f5.SAVED);
      saved = true;
      await f5.multiGroupList(app);
      if (!app.failed) expect(await f5.groupListed(app, group), `${group} is in the Group Master list`).toBe(true);
      await f5.openGroup(app, group);
      const t = await f5.serialTitles(app);
      await app.note(`saved titles: ${JSON.stringify(t)}`);
      await app.screenshot('TC_MCAU_017_saved');
      if (!app.failed) expect(t, 'after save only IMEI Number is stored (no Item Serial Number, no Serial No)').toEqual(['IMEI Number']);
      await f5.closeGroupForm(app);
    });
  } finally {
    await app.cleanup(async () => {
      await f5.closeGroupForm(app);
      if (saved) await f5.dropGroup(app, group);
      else await os.home(app);
    });
  }
});
