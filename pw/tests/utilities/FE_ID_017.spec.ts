// FE_ID_017: Edit a custom design: change a field and rename it; the list shows the new name and the edit
// Source: Downloads/invoice_design_2_reviewed.xlsx (reviewer: "No change - same as Steps")
// Module: utilities (Invoice Designer / Invoice Template)   Priority: p2   Type: Functional
// Preconditions: custom design QA_ID_FullPage_Copy (FE_ID_016)
// Test data: new name QA_ID_FullPage_Copy2; hide the HSN/SAC column
// Expected: Save succeeds; the same custom card now has the name QA_ID_FullPage_Copy2 and no HSN/SAC column; no second copy
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const OLD = 'QA_ID_FullPage_Copy';
const NEW = 'QA_ID_FullPage_Copy2';
const same = (n: string) => expect.stringMatching(new RegExp(`^${n}$`, 'i'));

test('Edit a custom design → Invoice Template → Sale Bill → pencil on QA_ID_FullPage_Copy → Item Table: untick HSN/SAC → name QA_ID_FullPage_Copy2 → Save → same card renamed, HSN/SAC hidden, no second copy',
  { tag: ['@FE_ID_017', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_017', createsData: true });
  const page = app.page;
  await id.enterCompany(app);

  // 1. Invoice Template > Sale Bill
  await id.openSaleBillTemplates(app);
  const before = await id.customNames(page);
  expect(before, `precondition: custom design ${OLD} exists (FE_ID_016)`).toEqual(expect.arrayContaining([same(OLD)]));

  // 2. Pencil on QA_ID_FullPage_Copy
  await id.customCard(page, OLD).locator('a[title="Customise"]').click();
  await id.waitEditor(app);

  // 3. Item Table tab: untick HSN/SAC
  await page.locator('ngb-modal-window a[href="#itemtable"]').click();
  await app.sleep(1.5);
  const hsn = page.locator('ngb-modal-window [id="cus_hsn-control"]');
  await expect(hsn, 'HSN/SAC is ticked before the edit').toBeChecked();
  await page.locator('ngb-modal-window a[href="#itemtable"]').click();
  await app.sleep(1.5);
  await hsn.click({ force: true });
  await app.sleep(1);
  await expect(hsn).not.toBeChecked();
  await app.sleep(1.5);
  await expect(page.locator('ngb-modal-window #innerHTMLParent'), 'the editor preview has no HSN column').not.toContainText(/HSN/i);

  // 4. Name QA_ID_FullPage_Copy2; Save
  await id.saveTemplateAs(app, NEW);
  await app.waitText('Template Saved Successfully');
  await expect(page.locator('ngb-modal-window input[name="myTitle"]')).toBeHidden({ timeout: 20000 });
  await app.sleep(4);

  // 5. Custom cards
  const after = await id.customNames(page);
  expect(after, 'the card shows the new name').toEqual(expect.arrayContaining([same(NEW)]));
  expect(after, 'the old name is gone (same card, renamed)').not.toEqual(expect.arrayContaining([same(OLD)]));
  expect(after.length, 'no second copy is created').toBe(before.length);
  await id.customCard(page, NEW).locator('a[title="Customise"]').click();
  await id.waitEditor(app);
  await page.locator('ngb-modal-window a[href="#itemtable"]').click();
  await expect(hsn, 'HSN/SAC stays hidden in the saved design').not.toBeChecked();
  await app.screenshot('FE_ID_017');
  await id.closeEditor(app);
});
