// FE_BT_053: User whose role has no rights to the Barcode Template menu cannot open it by route   (P3, Permission)
// Expected: Menu entry hidden; route shows 'Oops! You are not authorized.' (KB rule marked unverified).
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 54; Verified in App: Blocked: second test user needed). Module: utilities (Barcode Template)
// Preconditions (sheet): Second MargBooks user with a restricted role
// Test data (sheet): -
// Company QA GST Chemist; data: a second MargBooks user with a restricted role (none exists)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: needs the second user: sign-in switch not written (app.relogin uses the configured login)
import { test } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Role without Barcode Template rights cannot open it by route → sign in as the restricted user → no Utilities & Tools > Barcode Template entry → /barcode-template/list shows \'Oops! You are not authorized.\'',
  { tag: ['@FE_BT_053', '@p3', '@utilities', '@barcode', '@permission-role'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (Verified in App)');
  app.meta({ id: 'FE_BT_053', createsData: false });
  await app.useCompany(bc.CHEMIST);
  // TODO live: sign in as the restricted user (second login) - not available
  await app.relogin();
  await bc.home(app);
  await app.assertNotVisible('xpath=//a[normalize-space()="Barcode Template" or @title="Barcode Template"]', { note: 'menu entry hidden' });
  await app.goto('/barcode-template/list');
  await app.waitText('Oops! You are not authorized.');
});
