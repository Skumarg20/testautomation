// TC_CMAS_210: Company create without mandatory fields is refused   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Form: CreateCompanyMasterComponent (code KB: company-and-platform-masters.md 3.4): compname (#txtcompname) required
// min 5; modelState (#ddlstate) required; bustype required, min(1) ("Please select business type!"); invalid controls
// carry Angular's ng-invalid class; Save -> Company/CheckDuplicateData -> POST Company/Save. jira MBC-18127 / MBC-18097:
// the cursor must not move past an empty mandatory field. Selectors from the code KB, not yet seen live.
// SAFETY: no company is saved in this case. Every Company/Save request is ABORTED for the whole test (unrouted at the
// end) and the test asserts none was sent, so a missing check cannot create a company.
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';
import * as qa from '../../lib/qaCompany';
import { appMessages } from '../../lib/safety';

const SAVE_API = /\/company\/save\b/i;
const NAME = '#txtcompname';
const STATE = '#ddlstate';
const BUS = '[formcontrolname="bustype"]';

test('Company create without mandatory fields is refused → Organisation List > Create → Company Name, State, Business Type empty → cursor stays, Save refused, starred fields flagged → Esc, nothing saved',
  { tag: ['@TC_CMAS_210', '@p2', '@company', '@company-create'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_210', createsData: false });
  const page = app.page;
  const start = await qa.current(page);
  const saves: string[] = [];
  const guard = async (route: Route) => { saves.push(route.request().url()); await route.abort(); };
  await page.route(SAVE_API, guard);
  const invalid = async (sel: string) => /\bng-invalid\b/.test((await page.locator(sel).first().getAttribute('class')) || '');

  try {
    await test.step('1. In Organization List click \'Create\' (or F2)', async () => {
      await app.goto('/user-company');
      await app.waitText('Organisation List');
      await page.locator('[role=row] [col-id="compname"]').nth(1).waitFor({ timeout: 60000 });
      await app.click('xpath=//button[contains(normalize-space(),"Create")]', { note: 'Create/F2' });
      await page.locator(NAME).waitFor({ state: 'visible', timeout: 30000 });
    });

    await test.step('2. Leave Company Name empty', async () => {
      await app.click(NAME, { note: 'Company Name' });
      await app.assertValue(NAME, '');
    });

    await test.step('3. Try to press Tab / Enter to move to the next field and see where the cursor stays', async () => {
      await app.press('Tab', { target: NAME });
      await app.sleep(1);
      const tabFocus = await page.evaluate(() => document.activeElement?.id ?? '');
      await app.press('Enter');
      await app.sleep(1);
      const enterFocus = await page.evaluate(() => document.activeElement?.id ?? '');
      await app.note(`focus after Tab: #${tabFocus}; after Enter: #${enterFocus}`);
      expect(tabFocus, 'the cursor does not move past the empty Company Name (Tab)').toBe('txtcompname');
      expect(enterFocus, 'the cursor does not move past the empty Company Name (Enter)').toBe('txtcompname');
    });

    await test.step('4. Leave State and Business Type empty', async () => {
      expect((await page.locator(STATE).first().inputValue()).trim(), 'State is empty').toBe('');
      const bus = page.locator(BUS).first();
      const busValue = (await bus.evaluate((e) => (e as HTMLSelectElement).value ?? '')) || '';
      expect(busValue, 'Business Type is not chosen').toMatch(/^(|0|null|undefined|0: (0|null|undefined))$/);
    });

    await test.step("5. Click 'Save'", async () => {
      await app.click('xpath=//button[normalize-space()="Save" or starts-with(normalize-space(),"Save")]', { note: 'Save' });
      await app.sleep(3);
      const said = (await appMessages(page, 10000, 5)).join(' | ');
      await app.note(`messages after Save: ${said || '(none)'}`);
      expect(said, "save is refused: no 'Company Created Successfully'").not.toMatch(/Company Created Successfully/i);
      await expect(page.getByText('Company Created Successfully'), "no 'Company Created Successfully' popup").toHaveCount(0);
      expect(saves, 'no Company/Save request was sent').toEqual([]);
    });

    await test.step('6. Look at the starred (*) fields', async () => {
      await app.screenshot('TC_CMAS_210_flags');
      for (const [label, sel] of [['Company Name', NAME], ['State', STATE], ['Business Type', BUS]]) {
        expect(await invalid(sel), `${label} (marked *) is flagged as required`).toBe(true);
      }
      // QUESTION: the exact error text for the empty fields is not documented; the required flag (ng-invalid) is asserted
    });

    await test.step('7. Press Esc and leave without saving', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, optional: true, note: 'Close without saving' });
      await app.sleep(2);
      expect(saves, 'no new company: no Company/Save request was sent at all').toEqual([]);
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
