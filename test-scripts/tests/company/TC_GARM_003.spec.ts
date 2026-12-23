// TC_GARM_003: Garment company seeds Discount parameter wise = Yes (only business type 8)   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/crUi.ts (Settings gear > 'Dashboard Setting' > Control Room Configure > Search, live 14-Dec-2026); row
// select#ddl4339 'Discount parameter wise' (control_room.json, qa_baseline 20-Nov-2026).
// Companies: no fresh Garment company can be made here, so QA Garment is read (the sheet warns it may have been changed),
// opened without the baseline put-back; other trades: QA Billing General and QA Chemist.
// The sheet's third expected line ("with Yes the sale qty window shows a Disc % column, seen in QA Garment") has no step
// in this case; it is asserted live by sales/TC_GARM_058 (Qty window column 'Disc %' in QA Garment).
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as crUi from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const CSS = 'select#ddl4339';

async function readDiscParam(app: App): Promise<string> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'Discount parameter wise');
  await app.assertVisible(CSS, { note: "the row 'Discount parameter wise'" });
  const v = await crUi.shown(app.page, CSS);
  await app.note(`Discount parameter wise = ${v}`);
  return v;
}

async function escNoSave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc without saving' });
  await app.sleep(2);
  const asked = await app.page.getByText('Save Changes ?').first().isVisible().catch(() => false);
  if (asked) await app.click(crUi.DONT_SAVE_BTN, { insideModal: true, note: "Don't Save" });
  expect(asked, 'nothing is saved: no "Save Changes ?" alert on Esc').toBe(false);
}

test('Garment company seeds Discount parameter wise = Yes (only business type 8)',
  { tag: ['@TC_GARM_003', '@p2', '@company', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_003', createsData: false });

  await test.step("1. Log in and open the company named in 'Before you start'", async () => {
    await app.useCompany('QA Garment', { noBaseline: true });
  });

  await test.step("2-5. Settings (gear) > 'Dashboard Setting' > 'Control Room' Configure; search 'Discount parameter wise'; read its value", async () => {
    expect(await readDiscParam(app), 'Garment: Discount parameter wise = Yes').toBe('Yes');
  });

  await test.step('6. Press Esc without saving', async () => {
    await escNoSave(app);
  });

  await test.step('7. Repeat in QA Billing General and QA Chemist', async () => {
    for (const co of ['QA Billing General', 'QA Chemist']) {
      await app.useCompany(co, { noBaseline: true });
      expect(await readDiscParam(app), `${co} (other trade): Discount parameter wise = No`).toBe('No');
      await escNoSave(app);
    }
  });

  await os.home(app);
});
