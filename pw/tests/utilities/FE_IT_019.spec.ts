// FE_IT_019: Name at max length / special characters   (P3, Edge)
// Expected: the client checks only that the name is not empty, so the save is sent; record whether the server stores the
//           full name and shows it unchanged in both places (Custom Template card, Print window Select Format).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; name 'QA_IT_&/#"<>_' + 100 characters (a run stamp inside, so runs do not collide).
// Length limit not in any source: the stored name is recorded; 'unchanged' is checked softly. Clean-up: the card is deleted.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Long name with special characters → Customise Chemist Billing → change title → name QA_IT_&/#"<>_ + 100 characters → Save → card name and Select Format name recorded (stored unchanged?)',
  { tag: ['@FE_IT_019', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_019', createsData: true });
  const page = app.page;
  const stamp = tpl.runName('R').slice(2);              // ddHHmmss
  const name = `QA_IT_&/#"<>_${stamp}${'X'.repeat(100 - stamp.length)}`;
  const mine = new RegExp(`^\\s*QA_IT_&/#"<>_${stamp}`, 'i');
  await id.enterCompany(app, tpl.COMPANY);
  try {
    await tpl.openTemplates(app, 'Sale Bill');
    // 1. A change, the name, Save
    await tpl.customise(app, 'predef', 'Chemist Billing');
    await tpl.setTitle(app, 'QA LONG NAME');
    const said = tpl.watchMessages(app);
    await id.saveTemplateAs(app, name);
    await app.sleep(6);
    await app.note(`Save of a ${name.length}-character name: messages ${await said() || '(none)'}`);
    if (await page.locator(tpl.TITLE).isVisible().catch(() => false)) await id.closeEditor(app);
    // 2. Custom Template card and Print window Select Format
    await tpl.openTemplates(app, 'Sale Bill');
    const cardName = (await tpl.names(page, 'custom')).find((n) => mine.test(n)) ?? '';
    await app.screenshot('FE_IT_019_card');
    expect(cardName, 'the save was sent and the template is listed').not.toBe('');
    await tpl.chemistBill(app, tpl.PARTY);
    const printName = (await id.printFormats(page)).find((n) => mine.test(n)) ?? '';
    await app.note(`RESULT FE_IT_019: typed ${name.length} chars; card shows ${cardName.length} chars "${cardName}"; Select Format shows ${printName.length} chars "${printName}"`);
    expect.soft(cardName, 'card name stored unchanged').toBe(name);
    expect.soft(printName, 'Select Format name unchanged').toBe(name);
    await tpl.leavePrint(app);
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', mine);
  }
});
