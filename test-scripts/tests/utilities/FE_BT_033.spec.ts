// FE_BT_033: Default template chosen in one company does not change the default in another company   (P2, Integration)
// Expected: Observe: QA Grocery keeps its own default.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 34; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): User has QA Chemist and QA Grocery; note both defaults first
// Test data (sheet): -
// Sheet notes: Risk: SetDefaultTemplate writes the main database too (shared predefined rows); body of SetDefaultTemplateMainDB not read. No source
//   states the expected - observation.
// Company QA GST Chemist; data: QA GST Chemist and QA GST Grocery (sheet: QA Chemist / QA Grocery); both defaults noted and put back
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: observation case (sheet: no source states the expected); the Grocery format window needs QA_Item_GST12 there (skipped when missing)
// TODO live: risk: SetDefaultTemplateMainDB writes the shared predefined rows
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Default template in one company does not change the other company → note both defaults → QA GST Chemist: Set as Default on a predefined template → QA GST Grocery: Barcode Templates and the Print Barcode format window keep its own default → put both back',
  { tag: ['@FE_BT_033', '@p2', '@utilities', '@barcode', '@list-set-default'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_033', createsData: false });
  await app.useCompany(bc.CHEMIST);
  const GROCERY = 'QA GST Grocery';
  let chemOld: string | undefined;
  let groOld: string | undefined;
  try {
    await app.useCompany(GROCERY);
    groOld = bc.defaults(await bc.openTemplateList(app))[0];
    await app.useCompany(bc.CHEMIST);
    const list = await bc.openTemplateList(app);
    chemOld = bc.defaults(list)[0];
    const pick = list.find((t) => t.ispredefine && !t.isdefault && t.name !== groOld)?.name;
    bc.needData(Boolean(pick), 'a predefined template that is not the default');
    await bc.setDefault(app, pick!);
    expect(bc.defaults(await bc.openTemplateList(app)), `${pick} is the default in ${bc.CHEMIST}`).toEqual([pick]);
    await app.useCompany(GROCERY);
    const gro = await bc.openTemplateList(app);
    await app.screenshot('FE_BT_033_grocery');
    await app.note(`Grocery defaults before ${groOld ?? '(none)'}, now ${bc.defaults(gro).join(', ') || '(none)'}`);
    expect(bc.defaults(gro)[0], `${GROCERY} keeps its own default`).toBe(groOld);
    await bc.openPrintBarcode(app);
    await bc.criteria(app, 'Item Wise');
    await app.waitText('Select Item');
    if (await bc.inPicker(app, bc.ITEM1)) {
      await bc.tickInPicker(app, bc.ITEM1);
      await bc.pickerOk(app);
      await bc.pressPrint(app);
      const f = await bc.formats(app);
      expect(f.selected, `${GROCERY} format window keeps its default`).toBe(groOld ?? f.options[0]);
      await bc.closeWindows(app);
    } else await app.note(`${bc.ITEM1} not in ${GROCERY}: format window part not run`);
  } finally {
    await app.cleanup(async () => {
      await app.useCompany(bc.CHEMIST);
      await bc.restoreDefault(app, chemOld);
      await app.useCompany(GROCERY);
      await bc.restoreDefault(app, groOld);
    });
  }
});
