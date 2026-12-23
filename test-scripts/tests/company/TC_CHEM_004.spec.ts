// TC_CHEM_004: Salt Master is enabled by default for Chemist and Pharma companies   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/crUi.ts (Settings gear > Control Room Configure > Search, live 14-Dec-2026); row select#ddl10005
// 'Salt Master' (qa_baseline live capture 20-Nov-2026); Master > Inventory Master > Salt = lib screen 'salt'
// (screens.json menu path; route /mstr/salt, SaltMasterComponent title 'Salt' in backend/knowledge/screens_index.yaml).
// Companies: QA Chemist (type 5), QA Pharma Distribution (type 13). Read only, opened without the baseline put-back.
// Pharma: the sheet asks only to RECORD the value (matrix default Yes for type 13; the crawl and the QA baseline show No).
// QUESTION: confirm the expected Salt Master default for type 13; the test asserts only that the row shows Yes or No,
// and that the Salt menu opens when it shows Yes.
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as crUi from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const CSS = 'select#ddl10005';

async function readSalt(app: App): Promise<string> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'Salt Master');
  await app.assertVisible(CSS, { note: "the row 'Salt Master'" });
  const v = await crUi.shown(app.page, CSS);
  await app.note(`Salt Master = ${v}`);
  return v;
}

async function escNoSave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc without saving' });
  await app.sleep(2);
  const asked = await app.page.getByText('Save Changes ?').first().isVisible().catch(() => false);
  if (asked) await app.click(crUi.DONT_SAVE_BTN, { insideModal: true, note: "Don't Save" });
  expect(asked, 'nothing is changed: no "Save Changes ?" alert on Esc').toBe(false);
}

/** Steps 6-7: Master > Inventory Master > Salt is listed and opens the Salt list. */
async function openSaltList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('salt', { note: 'Master > Inventory Master > Salt' });
  await app.waitText('Salt');
  await app.sleep(2);
  expect(app.page.url(), 'the Salt list opens (route /mstr/salt)').toMatch(/\/mstr\/salt\b/i);
  await app.screenshot('TC_CHEM_004_salt');
}

test('Salt Master is enabled by default for Chemist and Pharma companies',
  { tag: ['@TC_CHEM_004', '@p3', '@company', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_004', createsData: false });

  await test.step('1. Open QA Chemist', async () => {
    await app.useCompany('QA Chemist', { noBaseline: true });
  });

  await test.step("2-5. Open the dashboard (Alt+H), Settings (gear) > 'Control Room' Configure, type 'Salt Master'; read 'Salt Master'; press Esc without saving", async () => {
    expect(await readSalt(app), 'QA Chemist: Salt Master = Yes').toBe('Yes');
    await escNoSave(app);
  });

  await test.step("6-7. Open the menu Master > Inventory Master and look for 'Salt'; click Master > Inventory Master > Salt and see that the Salt list opens", async () => {
    await openSaltList(app);
  });

  await test.step('8. Repeat steps 2-7 in QA Pharma Distribution and note the value', async () => {
    await app.useCompany('QA Pharma Distribution', { noBaseline: true });
    const v = await readSalt(app);
    await escNoSave(app);
    expect(['Yes', 'No'], 'QA Pharma Distribution: the Salt Master row shows a value (recorded in the log)').toContain(v);
    // QUESTION: no fixed expected value for type 13 (matrix Yes, crawl / QA baseline No) - see the header.
    if (v === 'Yes') await openSaltList(app);
    else await app.note('QA Pharma Distribution: Salt Master = No, so the Salt menu is not expected (steps 6-7 not repeated)');
  });

  await os.home(app);
});
