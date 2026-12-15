// FE_ID_023: Delete a custom design: No keeps it, Yes removes it with 'Record deleted successfully.'   (P2, Functional)
// Expected: confirmation 'Are you sure you want to delete the selected Record?'; No keeps the card; Yes removes the card
//           and shows 'Record deleted successfully.' (soft delete isdelete = 1). Delete is offered on custom designs only.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist; custom design QA_ID_Del_HTML, not default (made from the first predefined card when missing).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const NAME = 'QA_ID_Del_HTML';

test('Delete a custom design → Invoice Template → Sale Bill → trash on QA_ID_Del_HTML → Are you sure you want to delete the selected Record? → No → card kept → trash → Yes → Record deleted successfully. → card gone; predefined cards have no trash',
  { tag: ['@FE_ID_023', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_023', createsData: true });
  const page = app.page;
  await id.enterCompany(app);

  // 1. Invoice Template > Sale Bill (precondition design)
  await id.openSaleBillTemplates(app);
  await ids.ensureCustom(app, NAME);

  // 2. Trash > No: the card stays
  await ids.trashCard(app, NAME, 'No');
  expect(await id.customNames(page), 'No keeps the card').toContain(NAME);

  // 3. Trash > Yes: 'Record deleted successfully.' and the card is gone
  const said = await ids.trashCard(app, NAME, 'Yes');
  await app.screenshot('FE_ID_023');
  expect(said, "the app says 'Record deleted successfully.'").toMatch(/Record deleted successfully/i);
  expect(await id.customNames(page), 'Yes removes the card').not.toContain(NAME);

  // Delete is offered on custom designs only
  const preTrash = await page.locator(id.PREDEF_AREA).locator('.card.print-thumb button[title="Delete"]').count();
  expect(preTrash, 'predefined cards have no Delete').toBe(0);
});
