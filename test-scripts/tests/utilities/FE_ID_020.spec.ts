// FE_ID_020: Save with a name that already exists for Sale Bill   (P2, Negative; CONFLICT)
// Expected (sheet, from code/KB): no duplicate check runs (validateBeforeSave always returns true), so the save goes
//           through and two designs show the same name; the 'Name already exist' message never appears.
// CONFLICT (Summary sheet): the original case TD-07 expected the duplicate to be refused. This spec asserts the sheet's
//   Expected Result; a pass here means the dead duplicate check is confirmed - raise it as a bug, it is not a feature.
//   TODO live: lead to decide whether a refusal ('Name already exist') should be reported as the pass instead.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist; custom designs QA_ID_Dup_A and QA_ID_Dup_B (made when missing). Clean-up: the B card (now named
// qa_id_dup_a) is deleted so the next run starts clean.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

test('Duplicate name for Sale Bill → Invoice Template → Sale Bill → pencil on QA_ID_Dup_B → change Title → name qa_id_dup_a → Save → saved, no Name already exist message → two cards named QA_ID_Dup_A',
  { tag: ['@FE_ID_020', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_020', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  await id.openSaleBillTemplates(app);
  // set-up: leftovers of earlier runs (a second 'qa_id_dup_a') are removed; then A and B exist once each
  for (let i = 0; i < 3 && (await id.customNames(page)).filter((n) => /^qa_id_dup_a$/i.test(n)).length > 1; i++) {
    await ids.trashCard(app, 'qa_id_dup_a', 'Yes');
  }
  await ids.ensureCustom(app, 'QA_ID_Dup_A');
  await ids.ensureCustom(app, 'QA_ID_Dup_B');

  // 1-2. Pencil on QA_ID_Dup_B; change a setting; name qa_id_dup_a; Save
  await ids.editCustom(app, 'QA_ID_Dup_B');
  await ids.setTitle(app, `QA Dup ${Date.now() % 10000}`);
  const since = await ids.now(app);
  await id.saveTemplateAs(app, 'qa_id_dup_a');
  await app.sleep(5);
  const said = await ids.messagesSince(app, since);
  await app.note(`Save with an existing name: the app said "${said || '(nothing)'}"`);
  await app.screenshot('FE_ID_020_save');
  expect(said, "the 'Name already exist' message never appears").not.toMatch(/already exist/i);
  await app.waitText('Template Saved Successfully');

  // 3. Custom cards: two designs show the same name
  await page.locator(ids.TITLE).waitFor({ state: 'hidden', timeout: 30000 });
  await app.sleep(3);
  const names = await id.customNames(page);
  await app.note(`Custom cards: [${names.join(', ')}]`);
  expect(names.filter((n) => /^qa_id_dup_a$/i.test(n)).length, 'two designs show the same name').toBe(2);
  expect(names, 'QA_ID_Dup_B was renamed').not.toContain('QA_ID_Dup_B');

  // clean-up: one of the two same-named cards (the renamed B) is deleted
  await ids.trashCard(app, 'qa_id_dup_a', 'Yes');
});
