// FE_IT_015: Edit a custom template's field and rename it; the list and the Print window show the new name   (P2, Functional)
// Expected: saved as an edit of the same template (ActionType 'e'); only QA_IT_Renamed_<run> is listed (no second copy) and it
//           is offered in Select Format.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template". Module: utilities (Invoice Template)
// Reviewer (Template 2.xlsx, 'Not Proper'): 'Does not say where to change the title and name; Save as Template step is missing'.
// Correct Steps, word for word, are the test steps below.
// Company QA GST Chemist. Precondition QA_IT_Copy_<run> (made here from 'Chemist Billing'). Clean-up: both names deleted.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Edit and rename a custom template → Custom Template → QA_IT_Copy_<run> → pencil (Template Studio) → General: Title Text QA BILL → name QA_IT_Renamed_<run> → Save → only the new name listed → save a bill → new name in Select Format',
  { tag: ['@FE_IT_015', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_015', createsData: true });
  const page = app.page;
  const copy = tpl.runName('QA_IT_Copy');
  const renamed = copy.replace('QA_IT_Copy', 'QA_IT_Renamed');
  let countBefore = 0;
  await id.enterCompany(app, tpl.COMPANY);
  try {
    await test.step('1. Dashboard > Utilities & Tools > Invoice Template > Sale Bill > Custom Template > QA_IT_Copy_<run>. Click the pencil (Customize) icon to open Template Studio', async () => {
      await tpl.openTemplates(app, 'Sale Bill');
      await tpl.ensureCopy(app, 'Chemist Billing', copy, 'QA TAX INVOICE');   // precondition (test data)
      countBefore = (await tpl.names(page, 'custom')).length;
      await tpl.customise(app, 'custom', copy);
    });

    await test.step("2. In the General tab, set Title Text = 'QA BILL'", async () => {
      await tpl.studioTab(app, 'general');
      await tpl.setTitle(app, 'QA BILL');
      await expect(page.locator(tpl.TITLE), 'Title Text').toHaveValue('QA BILL');
    });

    await test.step('3. Change the name to QA_IT_Renamed_<run> and Save', async () => {
      await tpl.saveAs(app, renamed);
    });

    await test.step('4. Custom Template should show only the new name, with no duplicate copy', async () => {
      const list = await tpl.names(page, 'custom');
      await app.note(`Custom Template: [${list.join(', ')}]`);
      await app.screenshot('FE_IT_015_list');
      expect(list.filter((n) => n.toLowerCase() === renamed.toLowerCase()).length, `${renamed} listed once`).toBe(1);
      expect(list.map((n) => n.toLowerCase()), 'the old name is gone (edit, not a second copy)').not.toContain(copy.toLowerCase());
      expect(list.length, 'no second copy').toBe(countBefore);
    });

    await test.step("5. Save a bill and check the new name in 'Select Format'", async () => {
      await tpl.chemistBill(app, tpl.PARTY);
      const offered = (await id.printFormats(page)).map((s) => s.toLowerCase());
      await tpl.leavePrint(app);
      expect(offered, `${renamed} offered`).toContain(renamed.toLowerCase());
      expect(offered, `${copy} no longer offered`).not.toContain(copy.toLowerCase());
    });
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', renamed);
    await tpl.dropCustom(page, 'Sale Bill', copy);
  }
});
