// FE_IT_018: Saving a template under a name that already exists for Sale Bill   (P2, Negative)
// Expected: RECORD THE RESULT (Conflict). Code: validateBeforeSave always returns true, so the duplicate name is accepted and
//           two templates with the same name are listed. The existing case (TC_UTIL_116) expected a refusal.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Conflict). Module: utilities (Invoice Template)
// Company QA GST Chemist. Precondition QA_IT_Renamed_<run> (made here from 'Chemist Billing'); duplicate made from 'Full-Page'.
// Clean-up: every card with that name is deleted (step 3 'Delete the extra copy').
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Duplicate template name (record) → QA_IT_Renamed_<run> exists → Show More → Full-Page → Customise → change title → name QA_IT_Renamed_<run> → Save → Custom Template list: how many with that name → delete the extra copy',
  { tag: ['@FE_IT_018', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_018', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Renamed');
  await id.enterCompany(app, tpl.COMPANY);
  try {
    await tpl.openTemplates(app, 'Sale Bill');
    await tpl.ensureCopy(app, 'Chemist Billing', name, 'QA BILL');   // precondition
    // 1. Customise 'Full-Page', change the title, same name, Save
    await tpl.showMore(app);
    await tpl.customise(app, 'predef', 'Full-Page');
    await tpl.setTitle(app, 'QA DUPLICATE');
    const said = tpl.watchMessages(app);
    await id.saveTemplateAs(app, name);
    await app.sleep(6);
    const msgs = await said();
    const editorOpen = await page.locator(tpl.TITLE).isVisible().catch(() => false);
    if (editorOpen) await id.closeEditor(app);
    // 2. Custom Template list
    await tpl.openTemplates(app, 'Sale Bill');
    const same = (await tpl.names(page, 'custom')).filter((n) => n.toLowerCase() === name.toLowerCase()).length;
    await app.screenshot('FE_IT_018_list');
    const verdict = same >= 2 ? 'duplicate ACCEPTED: two templates with the same name (code behaviour, dead check)'
      : 'duplicate REFUSED (TC_UTIL_116 behaviour)';
    await app.note(`RESULT FE_IT_018: ${same} card(s) named ${name}; messages: ${msgs || '(none)'}; editor still open: ${editorOpen}: ${verdict}`);
    test.info().annotations.push({ type: 'conflict', description: `${same} card(s) named ${name}; ${verdict}` });
    expect(same, 'the first template is still listed').toBeGreaterThanOrEqual(1);
  } finally {
    // 3. Delete the extra copy (and this run's template)
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
