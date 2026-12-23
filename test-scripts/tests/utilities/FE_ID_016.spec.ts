// FE_ID_016: Customise a predefined Sale Bill design and save it as a named custom copy; the predefined design stays unchanged
// Source: Downloads/invoice_design_2_reviewed.xlsx (reviewer: "No change - same as Steps")
// Module: utilities (Invoice Designer / Invoice Template)   Priority: p1   Type: Functional
// Preconditions: Invoice Template screen available; a predefined Sale Bill design (QA GST Chemist shows 'Chemist Billing')
// Test data: Title text 'QA Tax Invoice'; name QA_ID_FullPage_Copy
// Expected: 'Template Saved Successfully'; the editor closes and the list refreshes; QA_ID_FullPage_Copy is under Custom Template
//           with the new title; the predefined design keeps its original title
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const NAME = 'QA_ID_FullPage_Copy';
const TITLE = 'QA Tax Invoice';

test('Customise a predefined Sale Bill design → Invoice Template → Sale Bill → pencil on the predefined card → Title Text QA Tax Invoice → name QA_ID_FullPage_Copy → Save → Template Saved Successfully → custom card listed → predefined title unchanged',
  { tag: ['@FE_ID_016', '@p1', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_016', createsData: true });
  const page = app.page;
  await id.enterCompany(app);

  // 1. Utilities & Tools > Invoice Template ('Template Customize') > Sale Bill
  await id.openSaleBillTemplates(app);
  // set-up: junk custom copies named 'Chemist Billing' left by earlier runs (not the default one) are deleted
  const junk = await id.deleteCustomCards(app, 'Chemist Billing');
  if (junk) await app.note(`set-up: deleted ${junk} junk custom 'Chemist Billing' card(s)`);
  // set-up: copies of this case's earlier runs are deleted (test data of FE_ID_016/017 only)
  for (const old of [NAME, `${NAME}2`]) {
    const n = await id.deleteCustomCards(app, old);
    if (n) await app.note(`set-up: deleted ${n} earlier '${old}' card(s)`);
  }
  const before = await id.customNames(page);
  expect(before, `precondition: no custom design named ${NAME} or ${NAME}2 yet (left by an earlier run - delete it first)`).not.toEqual(expect.arrayContaining([expect.stringMatching(new RegExp(`^${NAME}2?$`, 'i'))]));

  // 2. Pencil (Customise) on a predefined design card
  const predefined = page.locator(id.PREDEF_AREA).locator('.card.print-thumb').first();
  const predefinedName = (await predefined.locator('.card-footer').innerText()).trim();
  await predefined.locator('a[title="Customise"]').click();
  await id.waitEditor(app);
  const title = page.locator('ngb-modal-window input[name="myTitle"]');
  const originalTitle = await title.inputValue();

  // 3. Title Text = 'QA Tax Invoice'
  await title.click();
  await title.press('Control+a');
  await title.pressSequentially(TITLE, { delay: 60 });
  await title.press('Tab');
  await expect(page.locator('ngb-modal-window #myTitle'), 'the editor preview shows the new title').toHaveText(new RegExp(TITLE, 'i'));

  // 4. Name QA_ID_FullPage_Copy, Save
  await id.saveTemplateAs(app, NAME);
  await app.waitText('Template Saved Successfully');
  await app.screenshot('FE_ID_016_saved');
  await expect(title, 'the editor closes after Save').toBeHidden({ timeout: 20000 });
  await app.sleep(4);

  // 5. Custom Template cards; then the predefined card again
  expect(await id.customNames(page), 'the custom copy is listed').toEqual(expect.arrayContaining([expect.stringMatching(new RegExp(`^${NAME}$`, 'i'))]));
  await id.customCard(page, NAME).locator('a[title="Customise"]').click();
  await id.waitEditor(app);
  // the editor stores the title in capitals ('QA TAX INVOICE', also in the preview): the words are compared, capitals noted
  await expect(title, 'the custom copy has the new title').toHaveValue(new RegExp(`^${TITLE}$`, 'i'));
  await app.note(`Title stored as "${await title.inputValue()}" (typed "${TITLE}")`);
  await id.closeEditor(app);
  await expect(title).toBeHidden({ timeout: 20000 });

  await page.locator(id.PREDEF_AREA).locator('.card.print-thumb').filter({ hasText: predefinedName }).first().locator('a[title="Customise"]').click();
  await id.waitEditor(app);
  await expect(title, 'the predefined design keeps its original title').toHaveValue(originalTitle);
  await app.screenshot('FE_ID_016');
  await id.closeEditor(app);
});
