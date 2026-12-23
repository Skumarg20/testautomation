// TC_GRBI_210: Counter Sale = Yes enables Alt+A; Counter Sale is No by default for Supermarket and Billing   (P1; sales, trade Supermarket / Billing)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Overwrites the old AI script (never run); its selectors were reused only where a live spec proves them.
// Expected (sheet): Default Counter Sale = No for business types 3 and 17 | With No, Alt+A does not open Counter Sale | With Yes, Alt+A opens the Counter Sale window
// Test data the script makes itself: nothing (reads Counter Sale in QA Billing General and QA Grocery; sets it Yes in QA Grocery only).
// Data notes:
//   Live TC_CSAL_114 (18-Nov-2026, QA Grocery): Counter Sale is No there and Alt+A does nothing; set to Yes, Alt+A opens
//   'Counter Sale [Multi Customers]'. The fixture puts Counter Sale back after the test.
//   The sheet reads the default in a NEW company; the QA companies are read as they are (they were never changed on
//   purpose). QUESTION: if a QA company was changed earlier, step 1 reports its current value, not the factory default.
// Destructive: yes - creates data / changes settings, only in the QA company; cleaned up / put back as noted.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test("Counter Sale = Yes enables Alt+A; Counter Sale is No by default for Supermarket and Billing", { tag: ["@TC_GRBI_210", "@p1", "@sales", "@counter-sale"] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_210', createsData: true });

  await test.step("1. Open Settings > Control Room > Configure, search 'Counter Sale' and note the value", async () => {
    // Default Counter Sale = No for business types 3 (QA Billing General) and 17 (QA Grocery)
    await app.useCompany('QA Billing General');
    await app.assertSetting('Counter Sale = No', { note: 'Billing [General] (type 3): Counter Sale = No' });
    await app.useCompany('QA Grocery');
    await app.assertSetting('Counter Sale = No', { note: 'Supermarket (type 17): Counter Sale = No' });
  });

  await test.step("2. Close Control Room and press Alt+A", async () => {
    await os.home(app);
    await app.press('Alt+A', { note: 'Alt+A with Counter Sale = No' });
    await app.sleep(5);
  });

  await test.step("3. Note whether Counter Sale opens", async () => {
    // With No, Alt+A does not open Counter Sale
    await app.assertNotVisible('xpath=//*[contains(normalize-space(text()),"Counter Sale [Multi Customers]")]', { note: 'Counter Sale did not open' });
    await app.screenshot('TC_GRBI_210_no');
  });

  await test.step("4. Settings (gear icon) > Control Room > Configure > search 'Counter Sale' > set 'Counter Sale' = Yes > Esc > Save > OK, then refresh the page", async () => {
    await app.setSetting('Counter Sale = Yes');
    await app.reload();
    await os.home(app);
  });

  await test.step("5. Press Alt+A", async () => {
    await app.press('Alt+A', { note: 'Alt+A with Counter Sale = Yes' });
    // With Yes, Alt+A opens the Counter Sale window
    await app.waitText('Counter Sale [Multi Customers]');
    await app.assertVisible('xpath=//*[contains(normalize-space(text()),"Counter Sale [Multi Customers]")]', { note: 'Counter Sale is open' });
    await app.screenshot('TC_GRBI_210_yes');
  });

  await os.home(app);   // Counter Sale is put back by the fixture
});
