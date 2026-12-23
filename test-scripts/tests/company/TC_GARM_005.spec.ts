// TC_GARM_005: Garment company hides Rack Master (Rack field not on Create Item)   (P3)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/crUi.ts (Settings gear > 'Dashboard Setting' > Control Room Configure > Search, live 14-Dec-2026); row
// select#ddl1018 'Rack Master' (control_room.json, qa_baseline 20-Nov-2026); Create Item = lib screen 'item_create'
// (/item-master/item-create, marker 'Create Item'); the Rack field is the lookup #rackAutoComplete (formcontrol RackNo /
// racklinkid / modelRack, backend/knowledge/inventory.yaml item master).
// Companies: no fresh Garment company can be made here, so QA Garment is read (it may have been changed by other tests),
// opened without the baseline put-back. Comparison company: QA Chemist (sheet expected line 3).
// QUESTION: the sheet's comparison says "a Chemist company (Rack Master = Yes) has the Rack field", but TC_CHEM_005 says a
// Chemist (type 5) company seeds Rack Master = No, inventory.yaml says Rack is OFF for types 3 and 5, and the QA Chemist
// baseline shows No. The sheet's comparison is asserted as written and will fail on the current QA Chemist.
// Test data: none (Create Item is closed without saving). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as crUi from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const CSS = 'select#ddl1018';
/** Any control of the Rack field on Create Item (lookup box, or its form controls). */
const RACK_FIELD = '#rackAutoComplete, [formcontrolname="RackNo"], [formcontrolname="racklinkid"], [formcontrolname="modelRack"]';
const RACK_LABEL = 'xpath=//*[not(self::option)][normalize-space(text())="Rack" or normalize-space(text())="Rack No" or normalize-space(text())="Rack No."]';

async function readRack(app: App): Promise<string> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'Rack Master');
  await app.assertVisible(CSS, { note: "the row 'Rack Master'" });
  const v = await crUi.shown(app.page, CSS);
  await app.note(`Rack Master = ${v}`);
  await app.press('Escape', { note: 'Esc without saving' });
  await app.sleep(2);
  const asked = await app.page.getByText('Save Changes ?').first().isVisible().catch(() => false);
  if (asked) await app.click(crUi.DONT_SAVE_BTN, { insideModal: true, note: "Don't Save" });
  expect(asked, 'nothing is saved: no "Save Changes ?" alert on Esc').toBe(false);
  return v;
}

/** Steps 6-7: Create Item opened, the number of Rack controls / labels on the whole form (every section). */
async function rackOnCreateItem(app: App, shot: string): Promise<number> {
  await os.home(app);
  await app.openScreen('item_create', { note: "Master > Inventory Master > Item > '+' (Create Item)" });
  await app.waitText('Create Item');
  await app.sleep(3);
  // every section: scroll the form to its end so lazily drawn sections are on the page too
  await app.page.mouse.wheel(0, 4000);
  await app.sleep(1);
  // shown ones only (a hidden side-menu entry 'Rack' is not a field of the form)
  const n = (await app.page.locator(`${RACK_FIELD} >> visible=true`).count()) + (await app.page.locator(`${RACK_LABEL} >> visible=true`).count());
  await app.note(`Rack controls / labels on Create Item: ${n}`);
  await app.screenshot(shot);
  return n;
}

test('Garment company hides Rack Master (Rack field not on Create Item)',
  { tag: ['@TC_GARM_005', '@p3', '@company', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_005', createsData: false });

  await test.step("1. Log in and open the company named in 'Before you start'", async () => {
    await app.useCompany('QA Garment', { noBaseline: true });
  });

  await test.step("2-5. Settings (gear) > 'Dashboard Setting' > 'Control Room' Configure; search 'Rack Master' (Master Settings); read its value; press Esc without saving", async () => {
    expect(await readRack(app), 'Control Room: Rack Master = No').toBe('No');
  });

  await test.step("6-7. Open Master > Inventory Master > Item and press F2 / '+' to create an item; look through every section of the 'Create Item' form for a 'Rack' field", async () => {
    expect(await rackOnCreateItem(app, 'TC_GARM_005_garment'), 'Create Item has no Rack field').toBe(0);
  });

  await test.step('8. Press Esc and close without saving', async () => {
    await os.home(app);   // Esc, and Yes to "close?" (nothing was typed, nothing is saved)
  });

  await test.step('Comparison (expected 3): in a Chemist company (Rack Master = Yes) the Rack field is present', async () => {
    await app.useCompany('QA Chemist', { noBaseline: true });
    // QUESTION: see the header - the sheet's comparison value is asserted
    expect(await readRack(app), 'QA Chemist: Rack Master = Yes (sheet comparison)').toBe('Yes');
    expect(await rackOnCreateItem(app, 'TC_GARM_005_chemist'), 'QA Chemist: Create Item shows the Rack field').toBeGreaterThan(0);
    await os.home(app);
  });
});
