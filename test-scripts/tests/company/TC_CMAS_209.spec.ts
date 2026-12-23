// TC_CMAS_209: Branch Code is proposed from the company name and can be changed   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Form: CreateCompanyMasterComponent (code KB: company-and-platform-masters.md 3.4 / system-kb master.md#company-5):
// Company Name #txtcompname (formControl compname, min 5, max 60), BranchCode (auto-made from the name on blur,
// createBranchCode, max 10), saved by POST Company/Save. Organisation List "Create/F2" (company-switch.md).
// Selectors of the create form are from the code KB, not yet seen live.
// SAFETY: no company is saved in this case. Every Company/Save request is ABORTED for the whole test (unrouted at the
// end) and the test asserts none was sent. The name is a fresh QA_ name (the sheet's "QA Branch Check" + time).
// Test data: none kept. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';
import * as qa from '../../lib/qaCompany';

const SAVE_API = /\/company\/save\b/i;
const NAME = '#txtcompname';
const BRANCH = '[formcontrolname="BranchCode"]';
const ORG_ROW = (n: string) => `//div[@role="row"]//div[@col-id="compname"][normalize-space()="${n}"]`;

test('Branch Code is proposed from the company name and can be changed → Organisation List > Create → type Company Name, Tab → Branch Code pre-filled → change to QABC → Esc, not saved',
  { tag: ['@TC_CMAS_209', '@p3', '@company', '@company-create'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_209', createsData: false });
  const page = app.page;
  const start = await qa.current(page);
  const name = os.freshName('QA_BranchCheck');
  const saves: string[] = [];
  const guard = async (route: Route) => { saves.push(route.request().url()); await route.abort(); };
  await page.route(SAVE_API, guard);

  try {
    await test.step('1. In Organization List click \'Create\' (or F2)', async () => {
      await app.goto('/user-company');
      await app.waitText('Organisation List');
      await page.locator('[role=row] [col-id="compname"]').nth(1).waitFor({ timeout: 60000 });
      await app.click('xpath=//button[contains(normalize-space(),"Create")]', { note: 'Create/F2' });
      await page.locator(NAME).waitFor({ state: 'visible', timeout: 30000 });
    });

    await test.step('2. Type Company Name = QA Branch Check', async () => {
      await app.fill(NAME, name, { note: `Company Name ${name}` });
    });

    await test.step('3. Press Tab to leave the field', async () => {
      await app.press('Tab', { target: NAME });
      await app.sleep(1);
    });

    await test.step('4. Look at the Branch Code field under Company Details', async () => {
      const code = (await page.locator(BRANCH).first().inputValue()).trim();
      await app.note(`Branch Code proposed: "${code}"`);
      await app.screenshot('TC_CMAS_209_proposed');
      expect(code, 'Branch Code is pre-filled from the company name as soon as the name is typed').not.toBe('');
      expect(code.length, 'Branch Code is at most 10 characters').toBeLessThanOrEqual(10);
      // QUESTION: the createBranchCode rule (which letters of the name) is not documented; only "pre-filled" is asserted
    });

    await test.step('5. Click into Branch Code, clear it and type QABC', async () => {
      await expect(page.locator(BRANCH).first(), 'the Branch Code field is editable, not greyed').toBeEditable();
      await app.click(BRANCH, { note: 'Branch Code' });
      await app.fill(BRANCH, 'QABC', { note: 'Branch Code QABC' });
    });

    await test.step('6. Look at the field value', async () => {
      await app.assertValue(BRANCH, 'QABC', { note: 'Branch Code accepts the new value QABC' });
      await app.screenshot('TC_CMAS_209_changed');
    });

    await test.step('7. Press Esc and choose not to save', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      // a "close / data will be lost" question: Yes closes WITHOUT saving
      await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, optional: true, note: 'Close without saving' });
      await app.sleep(2);
      await app.goto('/user-company');
      await app.waitText('Organisation List');
      await page.locator('[role=row] [col-id="compname"]').nth(1).waitFor({ timeout: 60000 });
      const box = page.locator('#SearchBox, input[placeholder^="Search here"]').first();
      await box.click();
      await box.pressSequentially(name, { delay: 50 });
      await app.sleep(3);
      expect(await page.locator(ORG_ROW(name)).count(), `after Esc no company ${name} is in the Organization List`).toBe(0);
      expect(saves, 'no Company/Save request was sent').toEqual([]);
    });
  } finally {
    await page.unroute(SAVE_API, guard);
    await app.cleanup(async () => {
      if (start && (await qa.current(page)) !== start) await qa.switchCompany(page, start, true);
      else await app.goto('/dashboard');
      await os.home(app);
    });
  }
});
