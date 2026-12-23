// FE_BT_037: Export a custom template to .mrg and import it back   (P2, Functional)
// Expected: Export downloads a .mrg file. Import shows success ('Barcode' + AlertMsg.Upload), the list refreshes, and the template (name = file name
//   before the first dot) has the same fields and label setup.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 38; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; QA_BT_Label1 exists
// Test data (sheet): QA_BT_Label1.mrg
// Sheet notes: Importing into a second QA company also covers copying designs between companies.
// Company QA GST Chemist; data: QA_BT_Label1_<ddHHmmss> made, exported, deleted, imported back (the sheet allows deleting instead of switching
//   company); deleted afterwards
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: the exported file name (template name assumed); success text not in the KB
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Export a custom template to .mrg and import it back → QA_BT_Label1 → Export: a .mrg downloads → delete QA_BT_Label1 → Import the .mrg → success (Barcode + AlertMsg.Upload), list refreshed → imported template (name = file name before the first dot) has the same fields and label setup',
  { tag: ['@FE_BT_037', '@p2', '@utilities', '@barcode', '@list-export-import'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_037', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Label1');
  try {
    await bc.ensureTemplate(app, name, ['Item Name', 'MRP', 'Barcode Image', 'Barcode Number']);
    await bc.openTemplateList(app);
    const file = await bc.exportTemplate(app, name, `${app.outDir}/export`);
    expect(file.toLowerCase(), 'a .mrg file downloads').toMatch(/\.mrg$/);
    const base = (file.split(/[\\/]/).pop() ?? '').split('.')[0];
    await bc.deleteTemplate(app, name, 'Yes');
    await bc.okAlert(app);
    await bc.openTemplateList(app);
    const s = await bc.importFile(app, file);
    await app.note(`Import: ${s}`);
    expect(s, "success ('Barcode' + AlertMsg.Upload)").toMatch(/Barcode/i);
    const list = await bc.openTemplateList(app);
    expect(bc.customNames(list), `imported as ${base}`).toContain(base);
    await bc.cardAction(app, base, 'Customise');
    await app.page.waitForURL(/barcode-template\/design/, { timeout: 30000 });
    await app.sleep(4);
    await bc.openSetting(app);
    expect(await bc.setupRead(app, 'column'), 'label setup: 2 columns').toMatch(/^2(\.0+)?$/);
    expect(await bc.setupRead(app, 'row'), 'label setup: 1 row').toMatch(/^1(\.0+)?$/);
    await bc.labelSetup(app, {});
    for (const f of ['Item Name', 'MRP', 'Barcode Image', 'Barcode Number']) expect(await bc.fieldTicked(app, f), `field ${f}`).toBe(true);
    await app.screenshot('FE_BT_037');
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Label1_'); });
  }
});
