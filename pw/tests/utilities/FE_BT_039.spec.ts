// FE_BT_039: A file named x.mrg.txt passes the client check; the server answer is handled   (P3, Edge)
// Expected: Client accepts the file (check uses includes(".mrg")); observe the server answer: status 2 shows AlertMsg.TemplateFileOnly, other
//   failures an error; no broken template appears in the list.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 40; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist
// Test data (sheet): qa_bad.mrg.txt (plain text)
// Sheet notes: template-and-template-designs.md 4.4 flags the includes() check as a code fact.
// Company QA GST Chemist; data: qa_bad.mrg.txt (plain text) written by the test
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: which message comes is an observation (recorded)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('A file named x.mrg.txt passes the client check; the server answer is handled → Import qa_bad.mrg.txt → the client sends it → the server answer is shown (TemplateFileOnly or an error) → no broken template qa_bad in the list',
  { tag: ['@FE_BT_039', '@p3', '@utilities', '@barcode', '@list-export-import'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_039', createsData: false });
  await app.useCompany(bc.CHEMIST);
  const file = await bc.makeFile(app, 'qa_bad.mrg.txt', 'plain text, not a template');
  await bc.openTemplateList(app);
  const sent = app.page.waitForRequest((r) => /importreporttemplate/i.test(r.url()), { timeout: 15000 }).then(() => true, () => false);
  const s = await bc.importFile(app, file);
  expect(await sent, 'the client accepts the file (includes ".mrg") and sends it').toBe(true);
  await app.note(`Server answer shown: ${s || '(nothing)'}`);
  await app.screenshot('FE_BT_039');
  expect(s, 'the server answer is shown (AlertMsg.TemplateFileOnly or an error)').not.toBe('');
  expect(bc.customNames(await bc.openTemplateList(app)), 'no broken template appears').not.toContain('qa_bad');
});
