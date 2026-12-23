// TC_GRBI_126: Supermarket company: Barcode Required dropdown shows 'mrp wise' instead of 'Batch wise'   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; the old AI script (never run) saved Barcode Management = Yes.
// Test data: none. Settings: NONE saved - Barcode Management = Yes is chosen on the screen only to reach Configure; the
// Control Room is left with Don't Save (the sheet: 'Close without saving'). QA Grocery baseline: Barcode Management No.
// Data notes: company QA Grocery (Supermarket, business type 17). Barcode Management = select#ddl6014, Barcode Required =
// select#ddl474 (KB control_room.yaml).
// QUESTION: the KB crawl of 18-Nov-2026 lists Barcode Required options Master wise, Batch wise, Multiple, Parameter wise,
//   Serial wise, No (company not recorded, no 'mrp wise'); the sheet expects 'mrp wise' and no 'Batch wise' in QA Grocery.
//   The spec asserts the sheet.
// TODO live: the Configure button of the Barcode Management row, and whether Barcode Required sits in that window.
// Expected (sheet): options include 'mrp wise'; 'Batch wise' is not listed.
// Destructive: no (nothing is saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as crUi from '../../lib/crUi';

const COMPANY = 'QA Grocery';
const BM_CONFIGURE = `xpath=(//div[contains(@class,'row')][./div[normalize-space()='Barcode Management']]//button[normalize-space()='Configure'])[1]`;
const BARCODE_REQUIRED = 'xpath=(//ngb-modal-window//select[@id="ddl474"] | //select[@id="ddl474"])[last()]';

test('Supermarket company: Barcode Required dropdown shows \'mrp wise\' instead of \'Batch wise\'',
  { tag: ['@TC_GRBI_126', '@p2', '@sales', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_126', createsData: false });
  try {
    await test.step('Preconditions: company', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step('1. Open Dashboard > Settings icon > Control Room > Configure', async () => {
      await crUi.openControlRoom(app);
    });

    await test.step("2. Search 'Barcode'", async () => {
      await crUi.search(app, 'Barcode').catch((e) => app.note(`Control Room search box: ${String(e).slice(0, 120)}`));
      await app.assertVisible('select#ddl6014', { note: 'Barcode Management row' });
    });

    await test.step('3. Set Barcode Management = Yes and click Configure', async () => {
      await app.select('select#ddl6014', 'Yes', { note: 'Barcode Management = Yes on the screen only (never saved)' });
      await app.sleep(1);
      await app.click(BM_CONFIGURE, { note: 'Configure (Barcode Management)' });
      await app.sleep(2);
      await app.assertVisible(BARCODE_REQUIRED, { note: "'Barcode Required' dropdown" });
    });

    await test.step("4. Open the 'Barcode Required' dropdown and read all options", async () => {
      await app.click(BARCODE_REQUIRED, { note: 'Open Barcode Required' });
      await app.sleep(1);
      await app.screenshot('TC_GRBI_126');
      await app.press('Escape', { note: 'Close the open dropdown' });
      if (app.failed) return;
      const options = (await app.page.locator(BARCODE_REQUIRED).evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [] as string[]));
      await app.note(`Barcode Required options: ${options.join(', ')}`);
      expect(options.map((o) => o.toLowerCase()), "Options include 'mrp wise'").toContain('mrp wise');
      expect(options.map((o) => o.toLowerCase()), "'Batch wise' is not listed").not.toContain('batch wise');
    });

    await test.step('5. Close without saving', async () => {
      await app.press('Escape', { note: 'Close the Configure window' });
      await app.sleep(1.5);
      await app.press('Escape', { note: 'Leave the Control Room' });
      await app.waitText('Save Changes ?');
      await app.click(crUi.DONT_SAVE_BTN, { insideModal: true, note: "Don't Save" });
      await app.sleep(2);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await app.press('Escape', { optional: true });
      await app.sleep(1);
      await app.press('Escape', { optional: true });
      await app.sleep(1);
      await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save" });
      await app.sleep(2);
      await os.home(app);
      await app.assertSetting('Barcode Management = No', { note: 'Safety: Barcode Management was not saved' });
    });
  }
});
