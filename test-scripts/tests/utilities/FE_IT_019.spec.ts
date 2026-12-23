// FE_IT_019: Name at max length / special characters   (P3, Edge)
// Expected (reviewer): the full name shows correctly in Custom Template and Select Format, or a clear length limit message appears.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template". Module: utilities (Invoice Template)
// Reviewer (Template 2.xlsx, 'Not Proper'): 'Expected result is not fixed; maximum name length is not given'. Correct Steps, word for
// word, are the test steps below (the length limit itself is to be confirmed with the developer: either outcome passes, anything
// else - a cut / changed name with no message - fails). Company QA GST Chemist; name 'QA_IT_&/#"<>_' + 100 characters (a run stamp
// inside). Clean-up: the card is deleted.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const LIMIT_MSG = /length|maximum|max\.?\s*\d|characters?|too long|limit/i;

test('Long name with special characters → pencil (Template Studio) → change Title Text, tick Save as Template → name QA_IT_&/#"<>_ + 100 characters → Save → full name in Custom Template and Select Format, or a clear length limit message',
  { tag: ['@FE_IT_019', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_019', createsData: true });
  const page = app.page;
  const stamp = tpl.runName('R').slice(2);              // ddHHmmss
  const name = `QA_IT_&/#"<>_${stamp}${'X'.repeat(100 - stamp.length)}`;
  const mine = new RegExp(`^\\s*QA_IT_&/#"<>_${stamp}`, 'i');
  let msgs = '';
  await id.enterCompany(app, tpl.COMPANY);
  try {
    await test.step('1. Dashboard > Utilities & Tools > Invoice Template > Sale Bill > any template. Click the pencil (Customize) icon to open Template Studio', async () => {
      await tpl.openTemplates(app, 'Sale Bill');
      if (!(await tpl.card(page, 'predef', 'Chemist Billing').count())) await tpl.showMore(app);
      await tpl.customise(app, 'predef', 'Chemist Billing');
    });

    await test.step("2. Change Title Text and tick 'Save as Template'", async () => {
      await tpl.studioTab(app, 'general');
      await tpl.setTitle(app, 'QA LONG NAME');
      await tpl.tickSaveAsTemplate(app);
    });

    await test.step('3. Enter the name \'QA_IT_&/#"<>_\' + 100 characters and Save', async () => {
      const said = tpl.watchMessages(app);
      await id.saveTemplateAs(app, name);
      // 17-Dec-2026 (r4): a fixed 6 s was too short - the save renders the preview to an image first (saveAs waits for
      // 'Template Saved Successfully' and the editor to close); closing the editor early can cut the save off.
      // Wait up to 60 s for the editor to close or for a message.
      for (let t = 0; t < 120; t++) {
        msgs = await said();
        if (msgs || !(await page.locator(tpl.TITLE).isVisible().catch(() => false))) break;
        await app.sleep(0.5);
      }
      await app.sleep(2);
      msgs = await said();
      await app.note(`Save of a ${name.length}-character name: messages ${msgs || '(none)'}`);
      if (await page.locator(tpl.TITLE).isVisible().catch(() => false)) await id.closeEditor(app);
    });

    await test.step('4. Expected: the full name shows correctly in Custom Template and Select Format, or a clear length limit message appears', async () => {
      await tpl.openTemplates(app, 'Sale Bill');
      const cardName = (await tpl.names(page, 'custom')).find((n) => mine.test(n)) ?? '';
      await app.screenshot('FE_IT_019_card');
      let printName = '';
      if (cardName) {
        await tpl.chemistBill(app, tpl.PARTY);
        printName = (await id.printFormats(page)).find((n) => mine.test(n)) ?? '';
        await tpl.leavePrint(app);
      }
      await app.note(`RESULT FE_IT_019: typed ${name.length} chars; card ${cardName.length} chars "${cardName}"; Select Format ${printName.length} chars "${printName}"; messages: ${msgs || '(none)'}`);
      const limitMessage = !cardName && LIMIT_MSG.test(msgs);
      if (!limitMessage) {
        expect(cardName, 'the full name shows correctly in Custom Template (or a clear length limit message appears)').toBe(name);
        expect(printName, 'the full name shows correctly in Select Format').toBe(name);
      } else {
        await app.note(`Length limit message shown: ${msgs}`);
      }
    });
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', mine);
  }
});
