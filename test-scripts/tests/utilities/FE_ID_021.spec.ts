// FE_ID_021: Save without any change warns 'No changes to save'   (P3, Negative)
// Expected: Save is disabled until a change is made; if triggered, the warning 'No changes to save' appears and nothing
//           is posted.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist; custom design QA_ID_Name_01 (made when missing). 'Nothing is posted' = no
// PrintTemplate/SaveUpdateprint request while Save is tried.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

test('Save with no change → Invoice Template → Sale Bill → pencil on a custom design → no change → Save is disabled (or warns No changes to save) → no save request',
  { tag: ['@FE_ID_021', '@p3', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_021', createsData: false });
  const page = app.page;
  await id.enterCompany(app);

  // 1. Invoice Template > Sale Bill; pencil on a custom design
  await id.openSaleBillTemplates(app);
  await ids.ensureCustom(app, 'QA_ID_Name_01');
  await ids.editCustom(app, 'QA_ID_Name_01');

  // 2. Without changing anything try Save
  const posts: string[] = [];
  const onReq = (r: import('@playwright/test').Request) => { if (/SaveUpdateprint/i.test(r.url())) posts.push(r.url()); };
  page.on('request', onReq);
  const save = ids.saveButton(page);
  const disabled = await save.isDisabled().catch(() => false);
  await app.note(`Save with no change: button ${disabled ? 'disabled' : 'enabled'}`);
  if (!disabled) {
    await save.click();
    await app.waitText('No changes to save');
  } else {
    // forced click on the disabled button: still nothing may be posted
    await save.click({ force: true, timeout: 5000 }).catch(() => undefined);
  }
  await app.sleep(3);
  page.off('request', onReq);
  await app.screenshot('FE_ID_021');
  expect(posts.length, 'nothing is posted').toBe(0);
  expect(disabled || (await page.locator(ids.TITLE).isVisible()), 'Save is disabled, or the warning came and the editor stays open').toBe(true);
  await id.closeEditor(app);
});
