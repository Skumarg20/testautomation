// TC_MFG_001: Control Room > Configure > search "BOM" > "Bill Of Material(BOM)" = Yes > Esc > Save > OK   (P2)
// Source: test-cases/library/manufacturing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet: BOM is not tied to a trade, only the Control Room switch gates the menus).
// Setting: 'Bill Of Material(BOM)' (select#ddl4559). Precondition 'No right now' is made sure with app.ensureSetting
// ('... = No'); steps 2-6 set Yes on the Control Room screen (lib/crUi, told to the App with changedInUi), step 9
// sets it back to No the same way; the fixture puts the ORIGINAL value back at the end, pass or fail.
// Menu labels: ai-projects e2e/pages/manufacturing/menu.py (Material Master, Material Issue, Material Received).
// Note: the YAML's expected says 'Material Receive'; the sheet (case_details) says 'Material Received': the sheet is asserted.
// Test data: none. Destructive: changes one setting (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ui from '../../lib/crUi';

const CO = 'QA Garment';
const MODAL = 'ngb-modal-window';
const SEARCH = 'input[placeholder="Search here.."]';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

/** Waits (at most `ms`) until the toasts read by `read` match `re`; returns every toast text seen. */
async function toastLike(app: App, read: () => Promise<string>, re: RegExp, ms = 15000): Promise<string> {
  for (let t = 0; t < ms && !app.pendingFailure; t += 250) {
    const s = await read();
    if (re.test(s)) return s;
    await app.page.waitForTimeout(250);
  }
  return read();
}

const SETTING = 'select#ddl4559';
const LABEL = 'Bill Of Material(BOM)';
const ENTRIES = ['Material Master', 'Material Issue', 'Material Received'];
const STOCK_GROUP = 'xpath=(//a[contains(@class,"dropdown-toggle")][contains(normalize-space(.),"Stock Management") or contains(@title,"Stock Management")])[1]';
const STOCK_OPEN = 'xpath=(//a[@title="Stock Transfer" or normalize-space(.)="Stock Transfer" or @title="Physical Stock" or normalize-space(.)="Physical Stock"])[1]';
const BOM_GROUP = 'xpath=(//a[normalize-space(.)="Bill of Materials" or @title="Bill of Materials"])[1]';

/** Opens Stock Management (and, with `expand`, its "Bill of Materials" group): what the menu shows. */
async function bomMenu(app: App, expand = false): Promise<{ group: boolean; subs: string[]; entries: string[] }> {
  await os.home(app);
  if (!(await app.page.locator(STOCK_OPEN).isVisible().catch(() => false))) {
    await app.click(STOCK_GROUP, { note: 'Side menu: Stock Management' });
    await app.sleep(2);
  }
  halt(app);
  const group = await app.page.locator(BOM_GROUP).isVisible().catch(() => false);
  if (group && expand) {
    await app.click(BOM_GROUP, { note: 'Expand "Bill of Materials"' });
    await app.sleep(2);
    halt(app);
  }
  const seen = await app.page.evaluate((names: string[]) => names.filter((n) => [...document.querySelectorAll('a, li, button')]
    .some((e) => (((e as HTMLElement).innerText || '').trim() === n || e.getAttribute('title') === n) && (e as HTMLElement).getClientRects().length > 0)),
  [...ENTRIES, 'Stock Transfer', 'Physical Stock']);
  return { group, subs: seen.filter((n) => !ENTRIES.includes(n)), entries: seen.filter((n) => ENTRIES.includes(n)) };
}

test("Control Room > Configure > search \"BOM\" > \"Bill Of Material(BOM)\" = Yes > Esc > Save > OK", { tag: ["@TC_MFG_001", "@p2", "@manufacturing", "@bom", "@settings"] }, async ({ app }) => {
  app.meta({ id: 'TC_MFG_001', createsData: false });

  try {
    await app.useCompany(CO);
    await app.ensureSetting(`${LABEL} = No`);   // precondition: No right now (default)

    await test.step("1. Open Stock Management in the left menu and note the sub-menus (normally only Stock Transfer and Physical Stock)", async () => {
      const m = await bomMenu(app);
      await app.note(`Stock Management sub-menus before: ${m.subs.join(', ')}${m.group ? ', Bill of Materials' : ''}`);
      expect(m.group, 'Before: Stock Management has no "Bill of Materials" sub-menu').toBe(false);
    });

    await test.step("2. Open Settings > Control Room > Configure", async () => {
      await ui.openControlRoom(app);
    });

    await test.step("3. In the search box type BOM", async () => {
      await ui.search(app, 'BOM');
      await app.assertVisible(SETTING, { note: `the row "${LABEL}"` });
    });

    await test.step("4. On the row \"Bill Of Material(BOM)\" choose Yes", async () => {
      await app.select(SETTING, 'Yes', { note: `${LABEL} = Yes` });
      await app.sleep(1);
      ui.changedInUi(app, LABEL, 'Yes');
    });

    await test.step("5-6. Press Esc to leave the list; Click Save, then OK on the confirmation", async () => {
      // live (lib/crUi): Esc > 'Save Changes ?' > Save > 'page need to refresh' > OK
      await ui.escSave(app);
    });

    await test.step("7. Reload the dashboard (F5) and open Stock Management again", async () => {
      await app.reload({ note: 'F5' });
      await app.sleep(5);
      const m = await bomMenu(app);
      expect(m.group, 'After Save: Stock Management shows "Bill of Materials"').toBe(true);
    });

    await test.step("8. Expand \"Bill of Materials\"", async () => {
      const m = await bomMenu(app, true);
      expect(m.entries, 'After Save: "Bill of Materials" has Material Master, Material Issue and Material Received').toEqual(ENTRIES);
      // expected 3: the setting reads Yes when Control Room is opened again
      await ui.openControlRoom(app);
      await ui.search(app, 'BOM');
      halt(app);
      expect(await ui.shown(app.page, SETTING), `${LABEL} reads Yes when Control Room is opened again`).toBe('Yes');
      await app.press('Escape', { note: 'Leave Control Room (nothing changed)' });
      await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
      await app.sleep(2);
    });

    await test.step("9. After the test set \"Bill Of Material(BOM)\" back to its original value and Save", async () => {
      await ui.openControlRoom(app);
      await ui.search(app, 'BOM');
      await ui.setAndSave(app, SETTING, LABEL, 'No');   // back to the value the test started from
      await app.reload({ note: 'F5' });
      await app.sleep(5);
      const m = await bomMenu(app);
      expect(m.group, 'After the restore the "Bill of Materials" sub-menu is gone again').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
