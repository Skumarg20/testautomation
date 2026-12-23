// TC_ABHA_011: Consent popup: untick any checkbox, confirm   (P2)
// Source: test-cases/library/abha.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (Chemist trade, business type 5). Its Control Room field 4426 'Abha Id for pharmacy store' is only
// READ (lib/controlRoom readSetting) and must be filled; it is never changed.
// Screen: <app-url>/abha/patient/registration (the sheet's URL; the code KB also lists /chemist/patient/registration).
// Form controls adharNo1-3, CpdMno, otp, captcha (abha-patient-registration.component); consent popup checkBox1-7, Name.
// Safety: every ABDM call (api/AbhaGateway/*, api/Enrollment/*, any abdm / ndhm / healthid host) is aborted in the browser
// and recorded, so no Aadhaar OTP can be requested and nothing reaches the gateway (the screen's session-token call on load
// is aborted too). Only the sheet's obviously fake values are typed (Aadhaar 0000 0000 0000, name QATest).
// Step 2 (DevTools > Network) is done by the script: every ABDM call is recorded (and aborted). The first declaration
// is the one unticked. Message: AbhaEnum (global.ts:21279).
// Test data: none (nothing is saved). Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/controlRoom';
import { errText } from '../../lib/errors';
import { getToasts, pageNow } from '../../lib/safety';

const CO = 'QA Chemist';
const REG_URL = '/abha/patient/registration';
const AADHAAR = (n: number) => `[formcontrolname="adharNo${n}"]`;
const OTP_FIELDS = '[formcontrolname="CpdMno"], [formcontrolname="otp"], [formcontrolname="captcha"]';
const ABDM = /\/api\/(AbhaGateway|Enrollment)\/|^https?:\/\/[^/]*(abdm|ndhm|healthid)[^/]*\//i;
const OTP_CALL = /m1\/request\/otp/i;
/** The eye icon (show / hide Aadhaar): no known id - the first icon after the third Aadhaar box. TODO live. */
const EYE = 'xpath=(//input[@formcontrolname="adharNo3"]/following::*[contains(@class,"eye") or local-name()="i" or local-name()="svg" or local-name()="img"])[1]';

/** Every ABDM call (session token, OTP, enrolment) is aborted in the browser and recorded: nothing reaches the gateway. */
async function blockAbdm(page: Page): Promise<string[]> {
  const tried: string[] = [];
  await page.route((u) => ABDM.test(u.href), async (route) => {
    tried.push(`${route.request().method()} ${route.request().url().split('?')[0]}`);
    await route.abort('blockedbyclient');
  });
  return tried;
}

/** Step 1: QA Chemist open, its Control Room field 4426 'Abha Id for pharmacy store' read (never changed) and filled. */
async function chemistWithAbhaId(app: App): Promise<void> {
  await app.useCompany(CO);
  let v = '';
  try {
    v = String((await cr.readSetting(app.page, 'Abha Id for pharmacy store')).value ?? '');
  } catch (e) {
    await app.note(`Control Room 'Abha Id for pharmacy store' could not be read: ${errText(e).split('\n')[0]}`);
  }
  await app.note(`${CO} Control Room 'Abha Id for pharmacy store' = "${v}"`);
  expect(v.trim(), `precondition: ${CO}'s field 4426 'Abha Id for pharmacy store' is filled`).not.toBe('');
}

/** <app-url>/abha/patient/registration: the ABHA Registration screen is open with its Aadhaar boxes. */
async function openRegistration(app: App): Promise<void> {
  await os.home(app);
  await app.goto(REG_URL, { note: 'ABHA Registration' });
  await app.waitText('ABHA Registration');
  await app.sleep(2);
  await app.assertVisible(AADHAAR(1), { note: 'the first Aadhaar box is shown' });
}

/** Messages (toasts) the app showed since page time `since`. */
async function toastsSince(page: Page, since: number): Promise<string> {
  return (await getToasts(page)).filter((t) => t.at >= since).map((t) => String(t.t ?? '')).join(' | ');
}

/** formcontrolname of the element that has the cursor. */
const focused = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute('formcontrolname') ?? '');

/** Types the fake Aadhaar 0000 0000 0000 key by key (the boxes react on keyup) and checks the three boxes hold it. */
async function typeFakeAadhaar(app: App): Promise<void> {
  for (const n of [1, 2, 3]) {
    const box = app.page.locator(AADHAAR(n)).first();
    await box.click();
    await box.pressSequentially('0000', { delay: 80 });
  }
  for (const n of [1, 2, 3]) expect(await app.page.locator(AADHAAR(n)).first().inputValue(), `Aadhaar box ${n} holds 0000`).toBe('0000');
}

const submitBtn = (page: Page) => page.getByRole('button', { name: /^\s*Submit\s*$/i }).filter({ visible: true }).first();
const consent = (page: Page) => page.locator('ngb-modal-window').filter({ hasText: 'I hereby declare that' });

test('Consent popup: untick any checkbox, confirm',
  { tag: ['@TC_ABHA_011', '@p2', '@abha', '@abha-consent'] }, async ({ app }) => {
  app.meta({ id: 'TC_ABHA_011', createsData: false });
  const page = app.page;
  const tried = await blockAbdm(page);

  try {
    await test.step('1. Log in and select company QA Chemist (field 4426 filled)', async () => {
      await chemistWithAbhaId(app);
    });

    await test.step('2. Open browser DevTools (F12) > Network tab and keep it open to watch for calls', async () => {
      await app.note('the script records (and aborts) every ABDM call from here on');
      expect(tried.filter((u) => OTP_CALL.test(u)), 'no OTP request yet').toEqual([]);
    });

    await test.step('3. In the browser address bar open <app-url>/abha/patient/registration (or Sale > Bill > Abha > Patient Registration)', async () => {
      await openRegistration(app);
    });

    await test.step('4. Type 0000 0000 0000 in the Aadhaar boxes and click "Submit"', async () => {
      await typeFakeAadhaar(app);
      await submitBtn(page).click();
      await expect(consent(page), 'the consent popup opens').toBeVisible({ timeout: 15000 });
    });

    await test.step('5. In the consent popup untick any one checkbox', async () => {
      const first = consent(page).locator('[formcontrolname^="checkBox"]').first();
      await first.setChecked(false, { force: true });
      await expect(first, 'the first declaration is unticked').not.toBeChecked();
    });

    await test.step('6. Type QATest in the name box', async () => {
      const name = consent(page).locator('[formcontrolname="Name"]').first();
      await name.click();
      await name.pressSequentially('QATest', { delay: 60 });
      await expect(name, 'the name box holds QATest').toHaveValue('QATest');
    });

    let since = 0;
    await test.step('7. Click "I Agree"', async () => {
      since = await pageNow(page);
      await consent(page).getByRole('button', { name: /I Agree/i }).first().click();
      await app.sleep(1.5);
    });

    await test.step('8. Read the warning toast and look at the Network tab', async () => {
      await expect.poll(() => toastsSince(page, since), { message: 'Warning "Please read and tick all the terms and conditions"', timeout: 10000 })
        .toMatch(/Please read and tick all the terms and conditions/i);
      await app.screenshot('TC_ABHA_011');
      await expect(consent(page), 'The consent popup stays open').toBeVisible();
      expect(tried.filter((u) => OTP_CALL.test(u)), 'No request to api/Enrollment/m1/request/otp is sent').toEqual([]);
    });
  } finally {
    await app.note(`ABDM calls aborted in the browser: ${JSON.stringify(tried)}`);
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
