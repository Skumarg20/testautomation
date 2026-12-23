// TC_CMAS_212: GSTIN whose state code does not match the company state   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Form and message: CreateCompanyMasterComponent invalidStateCode (createcompanymaster.component.ts:3158-3195): alert
// "Not a valid GSTIN <GSTIN>. Required 15 character GST No. GSTIN should contain State Code/PAN/Entity No./Z/Checksum!"
// (or the short "Not a valid GSTIN"), focus back to txtGSTNo, PAN cleared. Fields: #txtcompname, State #ddlstate
// (type-ahead), GSTIN #txtGSTNo, PAN (formControl pan). Selectors from the code KB, not yet seen live.
// The sheet allows "Create ... without saving" or editing QA Automobile: the CREATE form is used, so no existing
// company (and no GSTIN / state of one) is ever changed. Every Company/Save request is ABORTED for the whole test and
// must be none. Company name: a fresh QA_ name.
// Test data: none kept. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';
import * as qa from '../../lib/qaCompany';
import { appMessages } from '../../lib/safety';

const SAVE_API = /\/company\/save\b/i;
const NAME = '#txtcompname';
const STATE = '#ddlstate';
const GST = '#txtGSTNo';
const PAN = 'xpath=(//input[@formcontrolname="pan" or @id="txtPAN" or @id="txtPanNo"])[1]';
const GSTIN = '27AAAAA0000A1Z5';

test('GSTIN whose state code does not match the company state → Create: State Delhi (07), GSTIN 27AAAAA0000A1Z5, Tab → "Not a valid GSTIN ..." , focus back to GSTIN, PAN cleared → Save: not saved → Esc',
  { tag: ['@TC_CMAS_212', '@p2', '@company', '@company-create', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_212', createsData: false });
  const page = app.page;
  const start = await qa.current(page);
  const name = os.freshName('QA_GstState');
  const saves: string[] = [];
  const guard = async (route: Route) => { saves.push(route.request().url()); await route.abort(); };
  await page.route(SAVE_API, guard);
  let t0 = 0;

  try {
    await test.step('1. Open Organization List > Create (or select QA Automobile and press F3 to edit)', async () => {
      await app.goto('/user-company');
      await app.waitText('Organisation List');
      await page.locator('[role=row] [col-id="compname"]').nth(1).waitFor({ timeout: 60000 });
      await app.click('xpath=//button[contains(normalize-space(),"Create")]', { note: 'Create/F2 (the create form, never an existing company)' });
      await page.locator(NAME).waitFor({ state: 'visible', timeout: 30000 });
      await app.fill(NAME, name, { note: `Company Name ${name}` });
    });

    await test.step('2. Set State = Delhi (state code 07)', async () => {
      await app.fill(STATE, 'Delhi', { note: 'State Delhi' });
      await app.sleep(1.5);
      await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Delhi"]', { note: 'pick Delhi' });
      await app.assertValue(STATE, 'Delhi');
    });

    await test.step('3. In GSTIN type a 15-character test GSTIN that starts with 27 (Maharashtra code), e.g. 27AAAAA0000A1Z5', async () => {
      if (!(await page.locator(GST).isVisible().catch(() => false))) {
        // the GSTIN box is behind the "Have GSTIN?" switch
        await app.click('xpath=(//*[contains(normalize-space(.),"Have GSTIN")]/following::input[@type="checkbox"][1])[1]', { note: 'Have GSTIN? on' });
      }
      t0 = Date.now();
      await app.fill(GST, GSTIN, { note: `GSTIN ${GSTIN}` });
    });

    await test.step('4. Press Tab to leave the GSTIN field', async () => {
      await app.press('Tab', { target: GST });
      await app.sleep(2.5);
    });

    await test.step('5. Read the message', async () => {
      const said = (await appMessages(page, Date.now() - t0 + 1000, 10)).join(' | ');
      const shown = (await page.locator('ngb-modal-window:visible, .swal2-popup:visible, [role=alertdialog]:visible').allInnerTexts()).join(' | ');
      await app.note(`message: ${said} || ${shown}`);
      await app.screenshot('TC_CMAS_212_message');
      expect(`${said} ${shown}`, `alert 'Not a valid GSTIN ${GSTIN}...' (or the short 'Not a valid GSTIN')`).toMatch(/Not a valid GSTIN/i);
      await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, optional: true, note: 'OK' });
      await app.sleep(1);
      const focus = await page.evaluate(() => document.activeElement?.id ?? '');
      expect(focus, 'focus returns to the GSTIN field (txtGSTNo)').toBe('txtGSTNo');
      expect(await page.locator(PAN).count(), 'the PAN field is on the form').toBeGreaterThan(0);
      expect((await page.locator(PAN).inputValue()).trim(), 'PAN is cleared').toBe('');
    });

    await test.step("6. Click 'Save' / 'Update'", async () => {
      await app.click('xpath=//button[normalize-space()="Save" or starts-with(normalize-space(),"Save")]', { note: 'Save' });
      await app.sleep(3);
      await app.screenshot('TC_CMAS_212_save');
      await expect(page.getByText('Company Created Successfully'), 'no "Company Created Successfully"').toHaveCount(0);
      expect(saves, 'the company is not saved (no Company/Save request was sent)').toEqual([]);
      await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, optional: true, note: 'OK' });
    });

    await test.step('7. Press Esc and leave without saving', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, optional: true, note: 'Close without saving' });
      await app.sleep(2);
      expect(saves, 'nothing saved').toEqual([]);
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
