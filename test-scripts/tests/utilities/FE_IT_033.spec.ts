// FE_IT_033: Export a custom template as .mrg and import it into another QA company   (P2, Integration)
// Expected: a .mrg file downloads; the import adds the template to QA Chemist's Sale Bill list and it prints the same layout.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Companies QA GST Chemist (QA_IT_Copy_<run>, made here) and QA Chemist. Import = input#fileType (accept .mrg, read live in
// FE_ID_010/011 via id.importDesign). KB D3 (unverified): no success message may show even when imported - not asserted.
// Clean-up: the imported template in QA Chemist and the copy in QA GST Chemist are deleted.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as fs from 'node:fs';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Export and import a custom template → QA GST Chemist → QA_IT_Copy_<run> → Export → .mrg downloaded → QA Chemist → Invoice Template → Sale Bill → Import the .mrg → listed under Custom Template → sale bill → Preview with it → same layout → delete the import',
  { tag: ['@FE_IT_033', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_033', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Copy');
  await id.enterCompany(app, tpl.COMPANY);
  let file = '';
  try {
    await tpl.openTemplates(app, 'Sale Bill');
    await tpl.ensureCopy(app, 'Chemist Billing', name, 'QA TAX INVOICE');   // precondition
    // the layout printed in the source company
    await tpl.chemistBill(app, tpl.PARTY);
    const src = await id.previewWith(app, (await id.printFormats(page)).find((o) => o.toLowerCase() === name.toLowerCase())!);
    await tpl.leavePrint(app);
    // 1. Export
    await tpl.openTemplates(app, 'Sale Bill');
    const c = tpl.card(page, 'custom', name).first();
    await c.hover();
    // TODO live: the Export control of the card
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), c.locator('[title="Export"], [title="Export Template"]').first().click({ force: true })]);
    file = `${app.outDir}/${dl.suggestedFilename()}`;
    await dl.saveAs(file);
    await app.note(`Exported ${dl.suggestedFilename()}`);
    expect(dl.suggestedFilename(), 'a .mrg file downloads').toMatch(/\.mrg$/i);
    expect(fs.statSync(file).size, 'the file is not empty').toBeGreaterThan(0);
    // 2. QA Chemist > Invoice Template > Sale Bill > Import
    await id.enterCompany(app, 'QA Chemist');
    await tpl.openTemplates(app, 'Sale Bill');
    const msg = await id.importDesign(app, file);
    await app.note(`Import message: ${msg || '(none)'}`);
    // 3. Custom Template; save a bill; Preview with it
    await tpl.openTemplates(app, 'Sale Bill');
    const listed = (await tpl.names(page, 'custom')).find((n) => n.toLowerCase().startsWith(name.toLowerCase()));
    await app.screenshot('FE_IT_033_imported');
    expect(listed, "the import adds the template to QA Chemist's Sale Bill list").toBeTruthy();
    await tpl.chemistBill(app, tpl.PARTY);
    const dst = await id.previewWith(app, (await id.printFormats(page)).find((o) => o.toLowerCase() === listed!.toLowerCase())!);
    await app.screenshot('FE_IT_033_preview');
    await tpl.leavePrint(app);
    expect.soft(tpl.flat(dst), 'same layout: the edited title prints').toMatch(/QA TAX INVOICE/i);
    // TODO live: a finer 'same layout' check (headers / blocks) than the title
    await app.note(`Source preview starts: ${tpl.flat(src).slice(0, 120)} | imported: ${tpl.flat(dst).slice(0, 120)}`);
  } finally {
    // 4. Delete the imported template (QA Chemist), then the copy (QA GST Chemist)
    await tpl.dropCustom(page, 'Sale Bill', new RegExp(`^\\s*${name}`, 'i'));
    await id.enterCompany(app, tpl.COMPANY).catch(() => undefined);
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
