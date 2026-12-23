// FE_IT_017: Saving a template with an empty name is refused   (P2, Negative)
// Expected: message 'Template Name Required'; nothing saved.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template". Module: utilities (Invoice Template)
// Reviewer (Template 2.xlsx, 'Not Proper'): 'Does not say what to change; tab name and Save as Template step are missing'. Correct
// Steps, word for word, are the test steps below. Company QA GST Chemist; template 'Chemist Billing' (any template). Code:
// design-one.component.ts:1490-1538 (name != ''), AlertMsg.InvaildTpName 'Template Name Required'.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Empty template name is refused → Invoice Template → Sale Bill → Chemist Billing → pencil (Template Studio) → General: change Title Text → tick Save as Template, name blank → Save → Template Name Required → nothing saved',
  { tag: ['@FE_IT_017', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_017', createsData: false });
  const page = app.page;
  let before: string[] = [];
  await id.enterCompany(app, tpl.COMPANY);

  await test.step('1. Dashboard > Utilities & Tools > Invoice Template > Sale Bill > any template. Click the pencil (Customize) icon to open Template Studio', async () => {
    await tpl.openTemplates(app, 'Sale Bill');
    before = await tpl.names(page, 'custom');
    if (!(await tpl.card(page, 'predef', 'Chemist Billing').count())) await tpl.showMore(app);
    await tpl.customise(app, 'predef', 'Chemist Billing');
  });

  await test.step('2. In the General tab, change Title Text', async () => {
    await tpl.studioTab(app, 'general');
    await tpl.setTitle(app, 'QA EMPTY NAME');
    await expect(page.locator(tpl.TITLE), 'Title Text changed').toHaveValue('QA EMPTY NAME');
  });

  await test.step("3. Tick 'Save as Template' and keep the name blank", async () => {
    await tpl.tickSaveAsTemplate(app);
    const box = page.locator(tpl.NAME_BOX);
    await box.fill('');
    await box.press('Tab');
    await app.sleep(1);
    await expect(box, 'name is blank').toHaveValue('');
  });

  await test.step("4. Click Save: 'Template Name Required' should appear and nothing is saved", async () => {
    // 17-Dec-2026 (r4): the toast comes a moment after the click; assertText looked once at once. Watch the messages
    // from before the click and wait up to 15 s for it.
    const said = tpl.watchMessages(app);
    await page.locator('ngb-modal-window .save-temp button', { hasText: 'Save' }).click({ timeout: 30000 });
    let msgs = '';
    for (let t = 0; t < 30 && !/Template Name Required/i.test(msgs); t++) { await app.sleep(0.5); msgs = await said(); }
    await app.note(`Messages after Save with a blank name: ${msgs || '(none)'}`);
    expect(msgs, "message 'Template Name Required'").toMatch(/Template Name Required/i);
    await app.screenshot('FE_IT_017');
    await expect(page.locator(tpl.TITLE), 'the editor stays open').toBeVisible();
    await id.closeEditor(app);
    await tpl.openTemplates(app, 'Sale Bill');
    expect(await tpl.names(page, 'custom'), 'nothing saved: Custom Template list unchanged').toEqual(before);
  });
});
