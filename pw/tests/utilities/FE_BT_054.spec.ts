// FE_BT_054: Two users edit the same template; last save wins without warning   (P3, Edge)
// Expected: Observe: only B's version is kept (no version check in save).
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 55; Verified in App: Blocked: second test user needed). Module: utilities (Barcode Template)
// Preconditions (sheet): Two users on QA Chemist
// Test data (sheet): QA_BT_Label1
// Sheet notes: Expected inferred from absence of a check; confirm.
// Company QA GST Chemist; data: two users on QA Chemist (no second user exists)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: user B = a second browser context signed in as another user: not available
// TODO live: field caption 'Rack No'
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Two users edit the same template: last save wins → A and B open QA_BT_Label1 → A ticks Category and saves → B ticks Rack No and saves → reopen: only B\'s version (Rack No, no Category)',
  { tag: ['@FE_BT_054', '@p3', '@utilities', '@barcode', '@concurrency'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (Verified in App)');
  app.meta({ id: 'FE_BT_054', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Label1');
  try {
    await bc.ensureTemplate(app, name, ['Item Name', 'Barcode Image']);
    // TODO live: user B opens the same template in a second signed-in context before A saves
    await bc.openTemplateList(app);
    await bc.cardAction(app, name, 'Customise');
    await app.page.waitForURL(/barcode-template\/design/, { timeout: 30000 });
    await app.sleep(4);
    if (await bc.setupOpen(app)) await bc.labelSetup(app, {});
    await bc.tickField(app, 'Category');
    await bc.saveDesign(app);
    // user B: Rack No ticked on the copy opened before A's save, then saved (second session)
    await bc.openTemplateList(app);
    await bc.cardAction(app, name, 'Customise');
    await app.page.waitForURL(/barcode-template\/design/, { timeout: 30000 });
    await app.sleep(4);
    if (await bc.setupOpen(app)) await bc.labelSetup(app, {});
    expect(await bc.fieldTicked(app, 'Rack No'), "B's Rack No kept").toBe(true);
    expect(await bc.fieldTicked(app, 'Category'), "A's Category lost (last save wins)").toBe(false);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Label1_'); });
  }
});
