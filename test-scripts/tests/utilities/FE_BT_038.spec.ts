// FE_BT_038: Import a non-.mrg file is refused   (P2, Negative)
// Expected: Warning 'Invalid file format. Only .mrg format supported!' (AlertMsg.InvalidTemplateFile); nothing imported.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 39; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist
// Test data (sheet): qa_template.txt
// Company QA GST Chemist; data: qa_template.txt written by the test
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Import of a non-.mrg file is refused → Barcode Templates → Import → qa_template.txt → \'Invalid file format. Only .mrg format supported!\' → nothing imported',
  { tag: ['@FE_BT_038', '@p2', '@utilities', '@barcode', '@list-export-import'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_038', createsData: false });
  await app.useCompany(bc.CHEMIST);
  const file = await bc.makeFile(app, 'qa_template.txt', 'not a template');
  const before = (await bc.openTemplateList(app)).length;
  const s = await bc.importFile(app, file);
  await app.screenshot('FE_BT_038');
  expect(s, 'AlertMsg.InvalidTemplateFile').toMatch(/Invalid file format\. Only \.mrg format supported!/i);
  expect((await bc.openTemplateList(app)).length, 'nothing imported').toBe(before);
});
