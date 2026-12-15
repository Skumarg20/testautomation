// FE_ID_034: 'Save as Template' tick on save: does the design become the default?   (P2, Functional; CONFLICT, observation)
// Expected: not determinable from sources - record whether QA_ID_Flag_01 became the default.
// CONFLICT (Summary sheet): code sends 'isDefault' while the model property is 'isdefault'; whether the tick reaches the
//   DAL depends on case-insensitive JSON binding (unverified). Expected result left open: this spec RECORDS the outcome
//   (card default mark + the format pre-selected for a new sale bill) and asserts only that the two agree.
//   TODO live: lead to decide the expected result after the run.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist. Preconditions: Invoice Format = Invoice Template (Manage Invoice Layout > Sale > Bill = Invoice
// Template / QA_ID_Flag_01, put back); custom design QA_ID_Flag_01, not default (made when missing). Step 3: the default
// card noted first is set back.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const NAME = 'QA_ID_Flag_01';

test("'Save as Template' tick → Invoice Template → Sale Bill → note default → pencil on QA_ID_Flag_01 → change a setting → tick Save as Template → Save → which card is default recorded → new sale bill → format used recorded → restore the default",
  { tag: ['@FE_ID_034', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_034', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  let original = '';
  try {
    await id.openSaleBillTemplates(app);
    original = await ids.defaultCard(page);
    await ids.ensureCustom(app, NAME);
    await id.useBillLayout(app, 'template', NAME);
    await id.openSaleBillTemplates(app);
    expect(await ids.defaultCard(page), 'precondition: QA_ID_Flag_01 is not the default').not.toBe(NAME);

    // 1. Pencil; change a setting; tick 'Save as Template'; Save
    await ids.editCustom(app, NAME);
    await ids.setTitle(app, `QA Flag ${String(Date.now()).slice(-4)}`);
    const tick = page.locator(ids.SAVE_AS_TEMPLATE);
    if (!(await tick.isChecked().catch(() => false))) {
      await page.locator('ngb-modal-window').getByText('Save as Template', { exact: true }).click().catch(async () => { await tick.check({ force: true }); });
    }
    await expect(tick, "'Save as Template' is ticked").toBeChecked();
    await ids.saveButton(page).click({ timeout: 90000 });
    await app.waitText('Template Saved Successfully');
    await page.locator(ids.TITLE).waitFor({ state: 'hidden', timeout: 30000 });

    // 2. Which card is the default; a new sale bill: the format used
    await app.goto('/dashboard');
    await id.openSaleBillTemplates(app);
    const defNow = await ids.defaultCard(page);
    await app.screenshot('FE_ID_034_cards');
    await id.saveSaleBill(app, ids.PARTY);
    const used = await ids.selectedFormat(page);
    await app.screenshot('FE_ID_034_print');
    await id.closePrint(app);
    await id.leaveSaleBill(app);
    await app.note(`OBSERVATION: after Save with 'Save as Template' ticked the default card is "${defNow}" (QA_ID_Flag_01 became default: ${defNow === NAME}); the new sale bill pre-selects "${used}"`);
    expect(used === NAME, 'the card default mark and the format a new bill uses agree').toBe(defNow === NAME);
  } finally {
    // 3. Restore the original default
    if (original && original !== NAME) await ids.restoreDefaultCard(page, original);
    await id.putBackBillLayout(app);
  }
});
