// TC_CMAS_121: Multi Store = No hides the Store master menu   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any QA test company works').
// Setting: Control Room 'Multi Store' (select #ddl6006, Yes in every QA baseline) is set to No and back to Yes by the steps;
// the fixture puts it back as well. It is not one of the one-way settings of lib/controlRoom (careportal:296712: Multi
// Store is enabled / disabled from Control Room).
// Menu check: side-menu search 'Store' and the entry 'Master / Inventory Master / Store' (masters/TC_CMAS_124 way, passed);
// the same search must SHOW the entry with Yes (step 6), so the hidden check of step 3 is not a check that cannot fail.
// QUESTION: the sheet's 'bills use Main Store' (step 4) cannot be proven from any known element: the sale bill has no known
// store box (with Multi Store on, MargBooks asks the store in a 'Select Store' window while billing, lib/app.ts
// UNASKED_POPUPS). Step 4 only proves the bill opens with Multi Store = No; which store it uses needs a live look.
// Test data: none; the sale bill is left without saving. Changes Control Room (put back).
import { test } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const STORE_ENTRY = 'xpath=//p[normalize-space()="Master / Inventory Master / Store"]';

async function home(app: App): Promise<void> {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Side-menu search typed, results listed (masters/TC_CMAS_124 way). */
async function menuSearch(app: App, text: string): Promise<void> {
  await home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', text, { insideModal: true });
  await app.sleep(3);
}

test("Multi Store = No hides the Store master menu → Multi Store = No → no 'Master / Inventory Master / Store', the sale bill opens → Multi Store = Yes → refresh → the Store entry is shown",
  { tag: ['@TC_CMAS_121', '@p3', '@masters', '@store', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_121', createsData: false });

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(os.COMPANY);
    });

    await test.step("2. Settings > Control Room > Configure, search 'Multi Store', set No, Esc, Save, Ok", async () => {
      await app.setSetting('Multi Store = No');
      await app.assertSetting('Multi Store = No');
      await app.reload();
      await app.sleep(3);
    });

    await test.step("3. Open Master > Inventory Master and look for 'Store'", async () => {
      await menuSearch(app, 'Store');
      await app.assertNotVisible(STORE_ENTRY, { note: 'No: the Store menu entry is hidden' });
      await app.press('Escape', { note: 'Close the menu search' });
      await app.sleep(1);
    });

    await test.step('4. Open Sale > Bill and look for a store field; close without saving', async () => {
      await os.newSaleBill(app);
      await app.press('Escape', { note: 'Close the party list (nothing is billed)' });
      await app.sleep(2);
      await app.assertVisible('[formcontrolname="ledgerName"]', { note: 'the sale bill opens with Multi Store = No' });
      // QUESTION: 'bills use Main Store' - no known element shows the bill's store (see the note at the top)
      await home(app);
    });

    await test.step('5. Set Multi Store = Yes and save', async () => {
      await app.setSetting('Multi Store = Yes');
      await app.assertSetting('Multi Store = Yes');
    });

    await test.step('6. Refresh and open Master > Inventory Master', async () => {
      await app.reload();
      await app.sleep(3);
      await menuSearch(app, 'Store');
      await app.assertVisible(STORE_ENTRY, { note: 'Yes: Master > Inventory Master > Store is shown' });
      await app.click(STORE_ENTRY, { insideModal: true, note: 'Open it' });
      await app.waitText('Main Store', { note: 'the Store list opens (Main Store is there by default)' });
      await home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await home(app);
      await app.setSetting('Multi Store = Yes');   // back to the QA baseline at once (the fixture would do it too)
    });
  }
});
