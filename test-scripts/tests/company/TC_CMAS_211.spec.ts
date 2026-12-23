// TC_CMAS_211: GSTIN on company create is optional   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Form: CreateCompanyMasterComponent (code KB: system-kb master.md#company-5, company-and-platform-masters.md 3.4):
// Company Name #txtcompname, "Have GSTIN?" switch / GSTIN (gstnumber, #txtGSTNo), State #ddlstate (type-ahead),
// pin (Pin Code), bustype (Business Type). Selectors from the code KB, not yet seen live.
// Step 6 "Save only if a company slot may be used; otherwise Esc": NO slot is used by these scripts (owner's rule: no
// company is created unless the script deletes it itself), so the form is left with Esc and expectation 3 ("If saved")
// does not apply. Every Company/Save request is ABORTED for the whole test and must be none.
// Company name: a fresh QA_ name (the sheet's "QA No GSTIN" + time).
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
const PIN = '[formcontrolname="pin"]';
const BUS = '[formcontrolname="bustype"]';
const GST_LABEL = 'xpath=(//label[contains(normalize-space(.),"GSTIN")])[1]';

test('GSTIN on company create is optional → Create: label "GSTIN (Optional)" / "Have GSTIN?" not starred → name, State Delhi, Pin 110034, Billing [General], GSTIN empty → Tab to the end: no GSTIN message → Esc (no slot used)',
  { tag: ['@TC_CMAS_211', '@p3', '@company', '@company-create', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_211', createsData: false });
  const page = app.page;
  const start = await qa.current(page);
  const name = os.freshName('QA_NoGSTIN');
  const saves: string[] = [];
  const guard = async (route: Route) => { saves.push(route.request().url()); await route.abort(); };
  await page.route(SAVE_API, guard);

  try {
    await test.step("1. Click 'Create' (or F2)", async () => {
      await app.goto('/user-company');
      await app.waitText('Organisation List');
      await page.locator('[role=row] [col-id="compname"]').nth(1).waitFor({ timeout: 60000 });
      await app.click('xpath=//button[contains(normalize-space(),"Create")]', { note: 'Create/F2' });
      await page.locator(NAME).waitFor({ state: 'visible', timeout: 30000 });
    });

    await test.step("2. Look at the GSTIN / 'Have GSTIN?' field and its label", async () => {
      const label = ((await page.locator(GST_LABEL).innerText()) || '').replace(/\s+/g, ' ').trim();
      await app.note(`GSTIN label: "${label}"`);
      await app.screenshot('TC_CMAS_211_label');
      expect(label, "the field is labelled 'GSTIN (Optional)' / 'Have GSTIN?'").toMatch(/GSTIN \(Optional\)|Have GSTIN\?/);
      expect(label, 'the GSTIN label is not starred').not.toContain('*');
    });

    await test.step('3. Fill Company Name = QA No GSTIN, State = Delhi, Pin Code = 110034, Business Type = Billing [General]', async () => {
      await app.fill(NAME, name, { note: `Company Name ${name}` });
      await app.fill(STATE, 'Delhi', { note: 'State Delhi' });
      await app.sleep(1.5);
      await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Delhi"]', { note: 'pick Delhi' });
      await app.assertValue(STATE, 'Delhi');
      await app.fill(PIN, '110034', { note: 'Pin Code 110034' });
      await app.select(BUS, 'Billing [General]', { note: 'Business Type Billing [General]' });
    });

    await test.step('4. Leave GSTIN empty', async () => {
      const gst = page.locator('#txtGSTNo');
      if (await gst.isVisible().catch(() => false)) expect((await gst.inputValue()).trim(), 'GSTIN is empty').toBe('');
      // when the GSTIN box is shown only after "Have GSTIN?" is switched on, it stays off (no GSTIN)
    });

    await test.step('5. Press Tab through the form to the end and check no GSTIN message appears', async () => {
      const t0 = Date.now();
      await app.click(NAME);
      for (let i = 0; i < 25; i++) await app.press('Tab');
      await app.sleep(2);
      const said = (await appMessages(page, Date.now() - t0 + 1000, 10)).join(' | ');
      await app.note(`messages while tabbing: ${said || '(none)'}`);
      await app.screenshot('TC_CMAS_211_tabbed');
      expect(said, "no 'GSTIN required' message when it is left empty").not.toMatch(/GSTIN.{0,30}(required|mandatory|enter)|(enter|required).{0,30}GSTIN/i);
      await expect(page.getByText(/GSTIN.{0,20}(is )?required/i), "no 'GSTIN required' text on the form").toHaveCount(0);
    });

    await test.step("6. Click 'Save' only if a company slot may be used; otherwise press Esc", async () => {
      await app.press('Escape', { note: 'Esc (no company slot is used by the scripts)' });
      await app.sleep(1.5);
      await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, optional: true, note: 'Close without saving' });
      await app.sleep(2);
      expect(saves, 'nothing saved: no Company/Save request').toEqual([]);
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
