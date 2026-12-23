// TC_INV_074: "Rack Required?" No hides the Rack field   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet: any trade works; company-wide setting, tested in the QA company only and restored).
// Setting: Control Room "Rack Master" (select#ddl1018, backend/config/control_room.json). Steps 1-2 read it on the Control
// Room screen (lib/crUi.ts, live 14-Dec-2026); steps 3 / 6 / 8 set it with app.setSetting (the fixture also puts the
// original value back when the test stops half way) and reload the app (the item form reads it at load).
// Create Item (Alt+I, F2) as masters/TC_CMAS_063 (live 15-Dec-2026); the Rack field #rackAutoComplete / placeholder "Rack"
// from backend/knowledge/inventory.yaml.
// QUESTION: the sheet's third expected says older builds / careportal use "Rack Required?" under the Settings icon of Create
// Item (spec D3, UNVERIFIED which switch applies). The sheet steps use Control Room "Rack Master"; that is what is tested.
// Test data: none (nothing is saved; Create Item is closed with Esc).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/crUi';

const COMPANY = 'QA Chemist';
const CSS = 'select#ddl1018';
const RACK_FIELD = '#rackAutoComplete, input[placeholder="Rack"]';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('"Rack Required?" No hides the Rack field → Control Room "Rack Master" = No, reload → Create Item has no Rack field → "Rack Master" = Yes, reload → Create Item shows the Rack field → original value restored',
  { tag: ['@TC_INV_074', '@p2', '@inventory', '@rack', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_074', createsData: false });
  let orig = '';

  try {
    await test.step('1. Open Control Room > Configure', async () => {
      await app.useCompany(COMPANY);
      await cr.openControlRoom(app);
    });

    await test.step('2. Search the setting "Rack Master" and note its value', async () => {
      await cr.search(app, 'Rack Master');
      orig = app.failed ? '' : await cr.shown(app.page, CSS);
      await app.note(`Rack Master is ${orig}`);
      halt(app);
      expect(['Yes', 'No'], 'Rack Master shows Yes or No').toContain(orig);
      await app.press('Escape', { note: 'Leave the Control Room (nothing changed)' });
      await app.click(cr.DONT_SAVE_BTN, { optional: true, insideModal: true });
      await app.sleep(2);
    });

    await test.step('3. Set it to No and save; reload the app (the item form reads it at load)', async () => {
      await app.setSetting('Rack Master = No');
      await app.reload();
      await app.sleep(6);
    });

    await test.step('4. Open Master > Inventory Master > Item, press F2 and look in Basic Info for a Rack field', async () => {
      await newItemForm(app);
      await app.screenshot('TC_INV_074_no');
      halt(app);
      expect(await visibleCount(app, RACK_FIELD), '"Rack Master" = No: Create Item has no Rack field').toBe(0);
    });

    await test.step('5. Esc to close without saving', async () => {
      await os.home(app);   // Esc + "close?" Yes: nothing is saved
    });

    await test.step('6. Set "Rack Master" back to Yes, save, reload', async () => {
      await app.setSetting('Rack Master = Yes');
      await app.reload();
      await app.sleep(6);
    });

    await test.step('7. Open Create Item again and look for the Rack field', async () => {
      await newItemForm(app);
      await app.screenshot('TC_INV_074_yes');
      halt(app);
      expect(await visibleCount(app, RACK_FIELD), '"Rack Master" = Yes: Create Item shows the Rack field').toBeGreaterThan(0);
      expect(await app.page.locator('input[placeholder="Rack"]').count(), 'the Rack field has the placeholder "Rack"').toBeGreaterThan(0);
      await os.home(app);
    });

    await test.step('8. Restore the original value', async () => {
      halt(app);
      await app.setSetting(`Rack Master = ${orig}`);
      await app.reload();
      await app.sleep(6);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});

/** Dashboard, Alt+I (Item List), F2: an empty 'Create Item'. */
async function newItemForm(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
}

/** How many elements of `sel` are visible now. */
async function visibleCount(app: App, sel: string): Promise<number> {
  const l = app.page.locator(sel);
  const n = Math.min(await l.count().catch(() => 0), 10);
  let v = 0;
  for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) v++;
  return v;
}
