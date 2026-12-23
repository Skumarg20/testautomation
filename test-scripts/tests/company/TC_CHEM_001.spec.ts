// TC_CHEM_001: New Chemist company: Narco/Sch-H Item Billing Required? defaults to Yes   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/crUi.ts (live 14-Dec-2026: header Settings a#aControlRoomSetting > 'Control Room' Configure, the Control
// Room's own Search box; Esc with nothing changed goes straight to the dashboard, no 'Save Changes ?' alert).
// Row: select#ddl206 'Narco/Sch-H Item Billing Required?' (backend/config/qa_baseline/*.json, live capture 20-Nov-2026).
// Companies: QA Chemist (type 5), QA Pharma Distribution (type 13), QA Billing General (type 3), as the sheet names them.
// Read only: each company is opened WITHOUT the baseline put-back (noBaseline), so the value read is the company's own;
// the sheet notes that a QA company may have been changed after creation (a fresh company is the strict check).
// Test data: none. Not destructive (no setting is changed; Esc must not ask to save).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as crUi from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const CSS = 'select#ddl206';
const LABEL = 'Narco/Sch-H Item Billing Required?';

/** Steps 2-5: Alt+H > Settings gear > Control Room > Configure, search `find`; the shown value of the row `css`. */
async function crRead(app: App, find: string, css: string): Promise<string> {
  await crUi.openControlRoom(app);
  await crUi.search(app, find);
  await app.assertVisible(css, { note: `the row '${LABEL}'` });
  const v = await crUi.shown(app.page, css);
  await app.note(`${LABEL} = ${v}`);
  return v;
}

/** Step 6: Esc; nothing was changed, so no 'Save Changes ?' alert may come (answered Don't Save if it does). */
async function escNoSave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc without saving' });
  await app.sleep(2);
  const asked = await app.page.getByText('Save Changes ?').first().isVisible().catch(() => false);
  if (asked) await app.click(crUi.DONT_SAVE_BTN, { insideModal: true, note: "Don't Save" });
  expect(asked, 'no setting is changed: Esc closes the Control Room without a "Save Changes ?" alert').toBe(false);
}

test('New Chemist company: Narco/Sch-H Item Billing Required? defaults to Yes',
  { tag: ['@TC_CHEM_001', '@p2', '@company', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_001', createsData: false });

  await test.step('1. Log in and open QA Chemist', async () => {
    await app.useCompany('QA Chemist', { noBaseline: true });
  });

  await test.step("2-5. Open the dashboard (Alt+H), Settings (gear) > 'Control Room' Configure, type 'Narco' in the search box and read 'Narco/Sch-H Item Billing Required?'", async () => {
    expect(await crRead(app, 'Narco', CSS), 'QA Chemist: Narco/Sch-H Item Billing Required? = Yes').toBe('Yes');
  });

  await test.step('6. Press Esc and answer No if asked to save (nothing is changed)', async () => {
    await escNoSave(app);
  });

  await test.step('7. Repeat steps 2-6 in QA Pharma Distribution', async () => {
    await app.useCompany('QA Pharma Distribution', { noBaseline: true });
    expect(await crRead(app, 'Narco', CSS), 'QA Pharma Distribution: Narco/Sch-H Item Billing Required? = Yes').toBe('Yes');
    await escNoSave(app);
  });

  await test.step('8. Repeat steps 2-6 in QA Billing General', async () => {
    await app.useCompany('QA Billing General', { noBaseline: true });
    expect(await crRead(app, 'Narco', CSS), 'QA Billing General: Narco/Sch-H Item Billing Required? = No (base default)').toBe('No');
    await escNoSave(app);
  });

  await os.home(app);
});
