// FE_IT_026: 'Default' tick inside Print Setting when saving a customised template   (P2, Edge)
// Expected: RECORD THE RESULT. Code doc: the editor sends 'isDefault' (capital D) while the model/DAL read 'isdefault', so the
//           template may be saved without becoming default (doc defect D2, inferred - confirm in app).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; copy QA_IT_Def_<run> of 'Full-Page' saved with the default tick. In code the tick labelled
// 'Save as Template' (#savetemplate) IS the isDefault flag (templateStudio.component.html:966-973).
// Put back: the original default; the copy is deleted.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test("Default tick on save (record) → Customise Full-Page → tick the default box ('Save as Template') → name QA_IT_Def_<run> → Save → Ctrl+F5 → which card is default → sale bill: Select Format → restore",
  { tag: ['@FE_IT_026', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_026', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Def');
  await id.enterCompany(app, tpl.COMPANY);
  await tpl.openTemplates(app, 'Sale Bill');
  const was = await tpl.defaultCard(page);
  await app.note(`Default before = ${JSON.stringify(was)}`);
  try {
    // 1. Customise 'Full-Page', tick the default box, name, Save
    await tpl.showMore(app);
    await tpl.customise(app, 'predef', 'Full-Page');
    await tpl.setTitle(app, 'QA DEFAULT TICK');
    const tick = page.locator('ngb-modal-window #savetemplate');
    if (!(await tick.isChecked().catch(() => false))) {
      await page.locator('ngb-modal-window').getByText('Save as Template', { exact: true }).click().catch(async () => { await tick.check({ force: true }); });
    }
    await expect(tick, 'the default box is ticked').toBeChecked();
    await tpl.saveAs(app, name);
    // 2. Ctrl+F5; which card is default
    await tpl.ctrlF5(app);
    await tpl.openTemplates(app, 'Sale Bill');
    const now = await tpl.defaultCard(page);
    await app.screenshot('FE_IT_026_list');
    // 3. Save a bill; Select Format
    await tpl.chemistBill(app, tpl.PARTY);
    const printed = await tpl.selectedFormat(page);
    await tpl.leavePrint(app);
    const became = now?.name?.toLowerCase() === name.toLowerCase();
    await app.note(`RESULT FE_IT_026: default card after save = ${JSON.stringify(now)}; Print window preselects '${printed}'; ${became ? 'the tick made it default' : 'the tick did NOT make it default (doc defect D2)'}`);
    test.info().annotations.push({ type: 'record', description: `default ${JSON.stringify(now)}, print '${printed}'` });
    expect(printed, 'a format is preselected').not.toBe('');
  } finally {
    // 4. Restore
    await tpl.putBackDefault(page, 'Sale Bill', was, ['Full-Page']);
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
