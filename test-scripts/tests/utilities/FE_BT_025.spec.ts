// FE_BT_025: Logo: only PNG/JPG/JPEG accepted; a saved logo survives reopen   (P2, Negative)
// Expected: PDF is refused; PNG is placed on the label; after save and reopen the logo is still shown. If the logo is still a blob at save time the
//   warning 'Logo could not be saved. Please upload it again.' is shown instead of saving.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 26; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; designer open
// Test data (sheet): qa_logo.png (small), qa_logo.pdf
// Sheet notes: Refusal message text for a wrong file type not in KB.
// Company QA GST Chemist; data: qa_logo.pdf / qa_logo.png written by the test; template QA_BT_Logo_<ddHHmmss> (deleted afterwards)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: logo upload = the designer file input (openFileBrowser / uploadImage); refusal text for a wrong type not in the KB
// TODO live: 'Logo' field caption in Choose Feilds
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Logo: only PNG/JPG/JPEG accepted and a saved logo survives reopen → Create (F2) → Import logo qa_logo.pdf (refused) → qa_logo.png (placed) → name QA_BT_Logo → Save → reopen shows the logo (or the warning \'Logo could not be saved. Please upload it again.\' instead of saving)',
  { tag: ['@FE_BT_025', '@p2', '@utilities', '@barcode', '@design-logo'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_025', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Logo');
  try {
    const pdfFile = await bc.makeFile(app, 'qa_logo.pdf', bc.PDF_MIN);
    const pngFile = await bc.makeFile(app, 'qa_logo.png', bc.PNG_1PX);
    await bc.openTemplateList(app);
    await bc.newDesign(app);
    await bc.labelSetup(app, bc.LABEL_2X1);
    await bc.tickField(app, 'Logo');
    const imgs = async () => (await bc.designerHtml(app)).match(/<img/gi)?.length ?? 0;
    const n0 = await imgs();
    const file = app.page.locator('input[type="file"]').first();
    const t0 = await bc.mark(app);
    await file.setInputFiles(pdfFile);
    await app.sleep(2);
    await app.note(`PDF logo: ${await bc.said(app, t0)}`);
    expect(await imgs(), 'the PDF is refused (no image placed)').toBe(n0);
    await bc.okAlert(app);
    await file.setInputFiles(pngFile);
    await app.sleep(3);
    expect(await imgs(), 'the PNG is placed on the label').toBeGreaterThan(n0);
    await bc.setName(app, name);
    const s = await bc.saveDesign(app);
    await app.screenshot('FE_BT_025_save');
    if (/Logo could not be saved/i.test(s)) {
      await app.note('Save refused: "Logo could not be saved. Please upload it again." (blob still in the template) - allowed by the case');
      expect(bc.inDesigner(app), 'not saved').toBe(true);
      return;
    }
    expect(bc.onList(app), 'saved').toBe(true);
    await bc.openTemplateList(app);
    await bc.cardAction(app, name, 'Customise');
    await app.page.waitForURL(/barcode-template\/design/, { timeout: 30000 });
    await app.sleep(4);
    if (await bc.setupOpen(app)) await bc.labelSetup(app, {});
    await app.screenshot('FE_BT_025_reopen');
    expect(await imgs(), 'the logo is still shown after reopen').toBeGreaterThan(0);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Logo_'); });
  }
});
