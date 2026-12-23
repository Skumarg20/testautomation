// FE_BT_022: A custom template cannot take the name of a predefined template   (P3, Edge)
// Expected: Warning '<name> already exists' (the duplicate check first searches the main database of predefined templates).
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 23; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; note a predefined template name shown under Predefine Barcode
// Test data (sheet): that predefined name
// Company QA GST Chemist; data: the first predefined template of the list
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('A custom template cannot take a predefined template\'s name → note a Predefine Barcode name → Create (F2) → type that exact name → Tab out → \'<name> already exists\'',
  { tag: ['@FE_BT_022', '@p3', '@utilities', '@barcode', '@design-duplicate-name'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_022', createsData: false });
  await app.useCompany(bc.CHEMIST);
  const pre = bc.predefNames(await bc.openTemplateList(app))[0];
  bc.needData(Boolean(pre), 'a predefined barcode template');
  await bc.newDesign(app);
  await bc.labelSetup(app, bc.LABEL_2X1);
  const s = await bc.setName(app, pre);
  await app.screenshot('FE_BT_022');
  expect(s, `'${pre} already exists'`).toContain(pre);
  expect(s).toMatch(/already\s*exist/i);
  await bc.okAlert(app);
  await bc.home(app);
});
