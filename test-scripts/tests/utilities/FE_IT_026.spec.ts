// FE_IT_026: 'Default' tick inside Print Setting when saving a customised template   (P2, Edge)
// Expected (reviewer): after 'Set As Default' on the saved copy, the green tick shows only on that card and the Print window of a
// new bill preselects QA_IT_Def_<run>; the old default is set again at the end.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template". Module: utilities (Invoice Template)
// Reviewer (Template 2.xlsx, 'Not Proper'): "Expected result is not fixed; no 'Default' checkbox is seen in Template Studio
// screenshots". Correct Steps, word for word, are the test steps below. Company QA GST Chemist. Put back: the original default
// (step 6, also after a failure); the copy is deleted.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test("Set As Default on a saved copy → Full-Page → pencil (Template Studio) → Save as Template QA_IT_Def_<run> → Custom Template: Set As Default on it → green tick only on that card → save a bill: Select Format QA_IT_Def_<run> → old default again",
  { tag: ['@FE_IT_026', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_026', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Def');
  await id.enterCompany(app, tpl.COMPANY);
  await tpl.openTemplates(app, 'Sale Bill');
  const was = await tpl.defaultCard(page);
  await app.note(`Default before = ${JSON.stringify(was)}`);
  try {
    await test.step("1. Dashboard > Utilities & Tools > Invoice Template > Sale Bill > 'Full-Page'. Click the pencil (Customize) icon to open Template Studio", async () => {
      if (!(await tpl.card(page, 'predef', 'Full-Page').count())) await tpl.showMore(app);
      await tpl.customise(app, 'predef', 'Full-Page');
      await tpl.studioTab(app, 'general');
      await tpl.setTitle(app, 'QA DEFAULT');   // a change, so Save is offered
    });

    await test.step("2. Tick 'Save as Template', name it QA_IT_Def_<run>, Save", async () => {
      await tpl.saveAsTemplate(app, name);
    });

    await test.step("3. In Custom Template, click 'Set As Default' on that card", async () => {
      await tpl.openTemplates(app, 'Sale Bill');
      // 17-Dec-2026 (r16: the Set As Default click on the new card timed out, no picture): show every card, bring the new
      // one into view and record the page before the click
      await tpl.showMore(app);
      await page.locator('.card.print-thumb', { hasText: name }).first().scrollIntoViewIfNeeded().catch(() => undefined);
      await app.sleep(1);
      await app.screenshot('FE_IT_026_before_default');
      // live 17-Dec-2026 (r21 screenshot): right after 'Save as Template' the new copy already carries the green default tick
      // and has no 'Set As Default' button - the app made the saved copy the default by itself. Click only when it is not.
      const now = await tpl.defaultCard(page);
      if (now && now.area === 'custom' && now.name === name) {
        await app.note(`APP: the saved copy ${name} is ALREADY the Sale Bill default right after Save as Template (no Set As Default button)`);
      } else {
        await tpl.setAsDefault(app, 'custom', name);
      }
      await tpl.ctrlF5(app);
    });

    await test.step('4. Green tick should show only on that card', async () => {
      await tpl.openTemplates(app, 'Sale Bill');
      await tpl.showMore(app);
      const ticked = await page.locator('.card.print-thumb').filter({ has: page.locator('.checkmark') }).locator('.card-footer').allInnerTexts();
      await app.screenshot('FE_IT_026_list');
      expect(ticked.map((s) => s.trim()), `the green tick is only on ${name}`).toEqual([name]);
    });

    await test.step('5. Save a bill: Select Format should be QA_IT_Def_<run>', async () => {
      await tpl.chemistBill(app, tpl.PARTY);
      const printed = await tpl.selectedFormat(page);
      await app.screenshot('FE_IT_026_print');
      await tpl.leavePrint(app);
      expect(printed, `Select Format preselects ${name}`).toBe(name);
    });
  } finally {
    await test.step('6. Set the old default again', async () => {
      await tpl.putBackDefault(page, 'Sale Bill', was, []);
      await tpl.dropCustom(page, 'Sale Bill', name);
    });
  }
});
