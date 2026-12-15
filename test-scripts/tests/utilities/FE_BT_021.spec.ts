// FE_BT_021: Template name that already exists is flagged when leaving the name field   (P2, Negative)
// Expected: On focus-out: warning '<name>' + AlertMsg.Alreadyexists and focus returns to the name field.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 22; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; QA_BT_Label1 exists
// Test data (sheet): QA_BT_Label1
// Sheet notes: Risk: saveBarcode (:1706-1787) does not repeat the duplicate check; record whether a second QA_BT_Label1 gets saved (possible bug).
// Company QA GST Chemist; data: QA_BT_Label1_<ddHHmmss> made first; every QA_BT_Label1_* copy deleted afterwards
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: possible bug (sheet note): saveBarcode does not repeat the check - the count after Save is recorded, not asserted
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Existing template name is flagged on leaving the name field → template QA_BT_Label1 exists → Create (F2) → type QA_BT_Label1 → Tab out → \'<name> already exists\' and focus back on the name → Save anyway → number of QA_BT_Label1 in the list recorded',
  { tag: ['@FE_BT_021', '@p2', '@utilities', '@barcode', '@design-duplicate-name'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_021', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Label1');
  try {
    await bc.ensureTemplate(app, name, ['Item Name', 'Barcode Image']);
    await bc.newDesign(app);
    await bc.labelSetup(app, bc.LABEL_2X1);
    await bc.tickField(app, 'Item Name');
    const s = await bc.setName(app, name);
    await app.screenshot('FE_BT_021_dup');
    expect(s, '<name> + already exists').toContain(name);
    expect(s, 'already exists warning').toMatch(/already\s*exist/i);
    await bc.okAlert(app);
    const focused = await app.page.evaluate(() => document.activeElement?.getAttribute('formcontrolname') ?? '');
    expect(focused, 'focus returns to the name field').toBe('name');
    // 3. Save anyway; check the list
    await app.page.locator(bc.NAME_BOX).first().fill(name);
    const s2 = await bc.saveDesign(app);
    await bc.okAlert(app);
    const copies = (await bc.openTemplateList(app)).filter((t) => t.name === name).length;
    await app.note(`Save anyway: "${s2}"; templates named ${name} now: ${copies} (more than 1 = duplicate saved, possible bug)`);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Label1_'); });
  }
});
