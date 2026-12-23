// TC_GARM_007: Enabling Parameters wise Inventory shows 'Save Changes' then the page-refresh alert   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/crUi.ts (live 14-Dec-2026, FE_CR_*): Settings gear > Control Room Configure > Search; Esc > 'Save Changes ?'
// > Save > 'Changes in control room setting, page need to refresh.' > OK (crUi.escSave); row select#ddl6005
// 'Parameters wise Inventory' (control_room.json; QA Billing General baseline No). Multi Group list through the side menu
// search and F2 (Create) > 'Group Master' window with the 'Parameter Wise' box #txtisParameter (masters/TC_GARM_025,
// TC_GARM_012, TC_MCAU_039).
// Company: QA Billing General (sheet: a non-garment company where the setting is No and editable; Garment / Mobile are
// locked at Yes, jira:MBC-4688). Its baseline value No is registered first (ensureSetting) and the change is told to the
// App (crUi.changedInUi), so the teardown puts it back even on a failure; the clean-up block also sets it back to No.
// RISK / QUESTION: the sheet treats the setting as reversible (backup -> restore). If MargBooks refused to turn it back to
// No, QA Billing General would keep Parameters wise Inventory = Yes: check the clean-up line in the log after a run.
// Test data: none (the Multi Group window is closed without saving). Destructive: changes one setting, put back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as crUi from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Billing General';
const CSS = 'select#ddl6005';
const LABEL = 'Parameters wise Inventory';
const PARAM_WISE = '#txtisParameter';

/** Master > Inventory Master > Multi Group through the side menu search (masters/TC_GARM_025). */
async function multiGroupList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Multi Group', { insideModal: true, note: 'Menu search: Multi Group' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Multi Group"]', { insideModal: true, note: 'Master > Inventory Master > Multi Group' });
  await app.waitText('Multi Group');
  await app.sleep(2);
}

test("Enabling Parameters wise Inventory shows 'Save Changes' then the page-refresh alert",
  { tag: ['@TC_GARM_007', '@p2', '@company', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_007', createsData: true });
  const page = app.page;

  try {
    await test.step("1. Log in and open the company named in 'Before you start'", async () => {
      await app.useCompany(CO);
      // backup: the baseline value is registered, so the teardown puts it back
      await app.ensureSetting(`${LABEL} = No`);
    });

    await test.step("2-3. Click the Settings (gear) icon on the dashboard; on the 'Control Room' row click 'Configure'", async () => {
      await crUi.openControlRoom(app);
    });

    await test.step("4. Type 'Parameter' in the Control Room search bar", async () => {
      await crUi.search(app, 'Parameter');
      await app.assertVisible(CSS, { note: `the row '${LABEL}'` });
      expect(await crUi.shown(page, CSS), `${LABEL} is No before the change`).toBe('No');
      await app.assertEnabled(CSS, { note: 'the dropdown is editable in this company' });
    });

    await test.step("5. Set 'Parameters wise Inventory' = Yes", async () => {
      await app.select(CSS, 'Yes', { note: `${LABEL} = Yes` });
      await app.sleep(1);
      crUi.changedInUi(app, LABEL, 'Yes');
    });

    await test.step("6. Press Esc; the 'Save Changes' alert appears", async () => {
      await app.press('Escape');
      await app.waitText('Save Changes ?', { note: "Esc shows the 'Save Changes' alert" });
    });

    await test.step("7. Click 'Save'; the alert 'Changes in Control Room Setting, page need to refresh' appears", async () => {
      await app.click(crUi.SAVE_BTN, { insideModal: true, note: 'Save' });
      await app.waitText('Changes in control room setting, page need to refresh.', { note: 'the page-refresh alert' });
      await expect(page.locator('ngb-modal-window').last(), 'alert text').toContainText(/Changes in Control Room Setting,? page need to refresh/i);
      await app.screenshot('TC_GARM_007_refresh_alert');
    });

    await test.step("8. Click 'Ok' and let the page reload", async () => {
      await app.click(crUi.OK_BTN, { insideModal: true, note: 'Ok' });
      await app.sleep(8);
      await os.home(app);
    });

    await test.step("9. Open Master > Inventory Master > Multi Group and click '+'", async () => {
      await multiGroupList(app);
      await app.press('F2', { note: "'+' (Create/F2)" });
      await app.waitText('Group Master', { note: 'the Multi Group window opens' });
      await app.sleep(2);
      await app.assertVisible(PARAM_WISE, { note: "the 'Parameter Wise' option is shown" });
      await app.assertEnabled(PARAM_WISE, { note: "the 'Parameter Wise' option is usable" });
      await app.screenshot('TC_GARM_007_multigroup');
      await os.home(app);   // closed without saving (Esc, Yes to close)
    });

    await test.step('Expected 4: reopening Control Room shows Parameters wise Inventory = Yes', async () => {
      await crUi.openControlRoom(app);
      await crUi.search(app, 'Parameter');
      expect(await crUi.shown(page, CSS), `${LABEL} = Yes after the reload`).toBe('Yes');
      await app.press('Escape', { note: 'Esc (nothing changed now)' });
      await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true });
      await app.sleep(2);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('10. Restore the Control Room backup afterwards', async () => {
        await os.home(app);
        await app.setSetting(`${LABEL} = No`);
        await app.assertSetting(`${LABEL} = No`);
        await os.home(app);
      });
    });
  }
});
