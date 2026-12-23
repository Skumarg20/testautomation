// TC_GRBI_121: POS? configuration shows Pick item / batch / rate from barcode = Yes by default   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; the old AI script (never run) did not guard the unsaved POS? change.
// Test data: none. Settings: NONE saved. POS? = Yes is chosen on the screen only to reach Configure, and the Control Room
// is left with Don't Save (the sheet: 'POS settings never changed'; POS? is one-way, so a save would be permanent).
// The last step reads POS? back from the saved settings and fails loudly if it is not No.
// Data notes: company QA Grocery (the sheet: 'QA Grocery or QA Billing General'). Row values from the KB
// (control_room.yaml): Pick item / batch / rate from barcode = select#ddl4094 / ddl4095 / ddl4096, QA baseline Yes.
// TODO live: the POS? Configuration window was never opened by a passed test (the Configure button of the POS? row).
// Expected (sheet): rows Pick item from barcode = Yes, Pick batch from barcode = Yes, Pick rate from barcode = Yes,
// Default Qty, Default Ledger, Default Store, Billing type, Default message, Default Screen, Billing Unit; Billing Unit
// carries the note to enable multi unit in Sale to edit it.
// Destructive: no (nothing is saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as crUi from '../../lib/crUi';

const COMPANY = 'QA Grocery';
const POS_CONFIGURE = `xpath=(//div[contains(@class,'row')][./div[normalize-space()='POS?']]//button[normalize-space()='Configure'])[1]`;
const WIN = 'xpath=(//ngb-modal-window)[last()]';

test('POS? configuration shows Pick item / batch / rate from barcode = Yes by default',
  { tag: ['@TC_GRBI_121', '@p3', '@sales', '@pos'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_121', createsData: false });
  let text = '';
  try {
    await test.step('Preconditions: company', async () => {
      await app.useCompany(COMPANY);
      await app.assertSetting('POS? = No', { note: 'POS settings never changed' });
    });

    await test.step('1. Open Dashboard > Settings icon > Control Room > Configure', async () => {
      await crUi.openControlRoom(app);
    });

    await test.step("2. Search 'POS?'", async () => {
      await crUi.search(app, 'POS?').catch((e) => app.note(`Control Room search box: ${String(e).slice(0, 120)}`));
      await app.assertVisible('select#ddl4093', { note: 'POS? row' });
    });

    await test.step('3. Set POS? = Yes and click Configure', async () => {
      await app.select('select#ddl4093', 'Yes', { note: 'POS? = Yes on the screen only (never saved)' });
      await app.sleep(1);
      await app.click(POS_CONFIGURE, { note: 'Configure (POS?)' });
      await app.waitText('Pick item from barcode', { note: 'POS? Configuration window' });
      await app.sleep(1.5);
    });

    await test.step('4. Read each row of the POS? Configuration window', async () => {
      await app.screenshot('TC_GRBI_121');
      await app.assertValue('select#ddl4094', 'Yes', { note: 'Pick item from barcode = Yes' });
      await app.assertValue('select#ddl4095', 'Yes', { note: 'Pick batch from barcode = Yes' });
      await app.assertValue('select#ddl4096', 'Yes', { note: 'Pick rate from barcode = Yes' });
      if (app.failed) return;
      text = (await app.page.locator(WIN).innerText({ timeout: 5000 }).catch(() => '')).replace(/\s+/g, ' ');
      await app.note(`POS? Configuration: ${text.slice(0, 600)}`);
      for (const row of ['Pick item from barcode', 'Pick batch from barcode', 'Pick rate from barcode', 'Default Qty',
        'Default Ledger', 'Default Store', 'Billing type', 'Default message', 'Default Screen', 'Billing Unit']) {
        expect.soft(text.toLowerCase(), `Row '${row}'`).toContain(row.toLowerCase());
      }
      expect(text, 'Billing Unit carries the note to enable multi unit in Sale to edit it').toMatch(/Billing Unit[\s\S]*multi\s*unit/i);
    });

    await test.step('5. Close with Esc / X without saving', async () => {
      await app.press('Escape', { note: 'Close the POS? Configuration window' });
      await app.sleep(1.5);
      await app.press('Escape', { note: 'Leave the Control Room' });
      await app.waitText('Save Changes ?');
      await app.click(crUi.DONT_SAVE_BTN, { insideModal: true, note: "Don't Save (POS? stays No)" });
      await app.sleep(2);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      // a failure inside the Control Room must still leave it WITHOUT saving
      await app.press('Escape', { optional: true });
      await app.sleep(1);
      await app.press('Escape', { optional: true });
      await app.sleep(1);
      await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save" });
      await app.sleep(2);
      await os.home(app);
      await app.assertSetting('POS? = No', { note: 'Safety: POS? was not saved' });
    });
  }
});
