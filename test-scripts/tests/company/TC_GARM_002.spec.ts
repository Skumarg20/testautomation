// TC_GARM_002: Garment company seeds Barcode Management = Yes (base No)   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/crUi.ts (Settings gear > 'Dashboard Setting' > Control Room Configure > Search, live 14-Dec-2026); row
// select#ddl6014 'Barcode Management' (control_room.json, qa_baseline 20-Nov-2026); its Configure button is found the way
// lib/controlRoom.ts openRowConfigure finds a row's Configure button (it is never clicked here).
// Barcode Management is a ONE-WAY setting: it is only read, never selected or saved.
// Companies: no fresh Garment company can be made here, so QA Garment is read (the sheet warns it may have been changed
// by other tests), opened without the baseline put-back; comparison QA Chemist and QA Billing General.
// Test data: none. Not destructive (Esc must not ask to save).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as crUi from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const CSS = 'select#ddl6014';
const CONFIGURE = "xpath=//div[contains(@class,'row')][./div[normalize-space()='Barcode Management']]//button[normalize-space()='Configure']";

async function readBarcodeMgmt(app: App): Promise<string> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'Barcode Management');
  await app.assertVisible(CSS, { note: "the row 'Barcode Management'" });
  const v = await crUi.shown(app.page, CSS);
  await app.note(`Barcode Management = ${v}`);
  return v;
}

async function escNoSave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc without saving' });
  await app.sleep(2);
  const asked = await app.page.getByText('Save Changes ?').first().isVisible().catch(() => false);
  if (asked) await app.click(crUi.DONT_SAVE_BTN, { insideModal: true, note: "Don't Save" });
  expect(asked, 'nothing is saved: no "Save Changes ?" alert on Esc').toBe(false);
}

test('Garment company seeds Barcode Management = Yes (base No)',
  { tag: ['@TC_GARM_002', '@p2', '@company', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_002', createsData: false });

  await test.step("1. Log in and open the company named in 'Before you start'", async () => {
    await app.useCompany('QA Garment', { noBaseline: true });
  });

  await test.step("2-5. Settings (gear) > 'Dashboard Setting' > 'Control Room' Configure; search 'Barcode Management'; read its value and look for its 'Configure' button", async () => {
    expect(await readBarcodeMgmt(app), 'Garment: Barcode Management = Yes').toBe('Yes');
    await app.assertVisible(CONFIGURE, { note: "a 'Configure' button next to Barcode Management" });
    await app.screenshot('TC_GARM_002_garment');
  });

  await test.step('6. Press Esc without saving', async () => {
    await escNoSave(app);
  });

  await test.step('7. Repeat in QA Chemist and QA Billing General', async () => {
    for (const co of ['QA Chemist', 'QA Billing General']) {
      await app.useCompany(co, { noBaseline: true });
      expect(await readBarcodeMgmt(app), `${co}: Barcode Management = No`).toBe('No');
      await escNoSave(app);
    }
  });

  await os.home(app);
});
