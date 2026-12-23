// TC_CHEM_005: Rack Master default: off for Chemist (type 5), on for Pharma (type 13)   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/crUi.ts (Settings gear > Control Room Configure > Search, live 14-Dec-2026); row select#ddl1018
// 'Rack Master' (backend/config/control_room.json, qa_baseline live capture 20-Nov-2026).
// Companies: no fresh companies can be made here, so the sheet's fallback is used: QA Chemist and QA Pharma Distribution
// ("note that their values may have been changed"). Read only, opened without the baseline put-back.
// QUESTION: the QA Pharma Distribution baseline (20-Nov-2026) shows Rack Master = No and inventory.yaml says the seed is
// OFF only for types 3 and 5; the test asserts the sheet's Yes for type 13 and will fail on the current QA company.
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as crUi from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const CSS = 'select#ddl1018';

async function readRack(app: App): Promise<string> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'Rack Master');
  await app.assertVisible(CSS, { note: "the row 'Rack Master'" });
  const v = await crUi.shown(app.page, CSS);
  await app.note(`Rack Master = ${v}`);
  return v;
}

async function escNoSave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc without saving' });
  await app.sleep(2);
  const asked = await app.page.getByText('Save Changes ?').first().isVisible().catch(() => false);
  if (asked) await app.click(crUi.DONT_SAVE_BTN, { insideModal: true, note: "Don't Save" });
  expect(asked, 'nothing is changed: no "Save Changes ?" alert on Esc').toBe(false);
}

test('Rack Master default: off for Chemist (type 5), on for Pharma (type 13)',
  { tag: ['@TC_CHEM_005', '@p3', '@company', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_005', createsData: false });

  await test.step('1. Open the Chemist company', async () => {
    await app.useCompany('QA Chemist', { noBaseline: true });
  });

  await test.step("2-5. Open the dashboard (Alt+H), Settings (gear) > 'Control Room' Configure, type 'Rack Master'; read 'Rack Master'; press Esc without saving", async () => {
    expect(await readRack(app), 'type 5 (Chemist) company: Rack Master = No').toBe('No');
    await escNoSave(app);
  });

  await test.step('6. Open the Pharma Distribution company and repeat steps 2-5', async () => {
    await app.useCompany('QA Pharma Distribution', { noBaseline: true });
    const v = await readRack(app);
    await escNoSave(app);
    // QUESTION: QA baseline shows No here (see the header); the sheet's expected value is asserted.
    expect(v, 'type 13 (Pharma Distribution) company: Rack Master = Yes').toBe('Yes');
  });

  await os.home(app);
});
