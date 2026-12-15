// FE_BT_036: Delete is not possible for predefined templates (or has no effect on them)   (P3, Edge)
// Expected: Either Delete is not offered, or after reload the predefined template is still listed (delete updates only company rows with linkid +
//   complinkid).
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 37; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist
// Test data (sheet): a predefined template
// Sheet notes: A success message while the template stays would be misleading (bug).
// Company QA GST Chemist; data: the first predefined template
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: a success message while the template stays would be a bug (recorded)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Delete is not possible for predefined templates → Predefine Barcode → look for Delete on a predefined template → if offered: Delete → Yes → reload → still listed',
  { tag: ['@FE_BT_036', '@p3', '@utilities', '@barcode', '@list-delete'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_036', createsData: false });
  await app.useCompany(bc.CHEMIST);
  const pre = bc.predefNames(await bc.openTemplateList(app))[0];
  bc.needData(Boolean(pre), 'a predefined barcode template');
  const del = bc.card(app.page, pre).locator('xpath=.//*[normalize-space()="Delete" or @title="Delete"]');
  await bc.card(app.page, pre).hover().catch(() => undefined);
  const offered = (await del.count()) > 0 && (await del.first().isVisible().catch(() => false));
  await app.note(`Delete offered on predefined ${pre}: ${offered}`);
  if (offered) {
    const s = await bc.deleteTemplate(app, pre, 'Yes');
    await app.note(`Delete Yes on a predefined template: ${s}`);
    await bc.okAlert(app);
    const list = await bc.openTemplateList(app);
    await app.screenshot('FE_BT_036');
    expect(bc.predefNames(list), `${pre} is still listed after reload`).toContain(pre);
  }
  await bc.home(app);
});
