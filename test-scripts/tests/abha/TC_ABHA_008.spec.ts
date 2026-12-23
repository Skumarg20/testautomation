// TC_ABHA_008: Registration: type letters / 5th digit in an Aadhaar box   (P2)
// Source: test-cases/library/abha.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (Chemist trade, business type 5). Its Control Room field 4426 'Abha Id for pharmacy store' is only
// READ (lib/controlRoom readSetting) and must be filled; it is never changed.
// Screen: <app-url>/abha/patient/registration (the sheet's URL; the code KB also lists /chemist/patient/registration).
// Form controls adharNo1-3, CpdMno, otp, captcha (abha-patient-registration.component); consent popup checkBox1-7, Name.
// Safety: every ABDM call (api/AbhaGateway/*, api/Enrollment/*, any abdm / ndhm / healthid host) is aborted in the browser
// and recorded, so no Aadhaar OTP can be requested and nothing reaches the gateway (the screen's session-token call on load
// is aborted too). Only the sheet's obviously fake values are typed (Aadhaar 0000 0000 0000, name QATest).
// The eye icon has no known id: it is the first icon (class *eye*, <i>, <svg> or <img>) after the third Aadhaar box
// (component.html:46-58). TODO live: confirm it. Box values are read with inputValue (works while masked too).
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

test('Registration: type letters / 5th digit in an Aadhaar box',
  { tag: ['@TC_ABHA_008', '@p2', '@abha', '@abha-registration'] }, async ({ app }) => {
  app.meta({ id: 'TC_ABHA_008', createsData: false });
  const page = app.page;
  const tried = await blockAbdm(page);

  try {
    await test.step('1. Log in and select company QA Chemist (field 4426 filled)', async () => {
      await chemistWithAbhaId(app);
    });

    await test.step('2. In the browser address bar open <app-url>/abha/patient/registration (or Sale > Bill > Abha > Patient Registration)', async () => {
      await openRegistration(app);
    });

    const box1 = page.locator(AADHAAR(1)).first();
    await test.step('3. Click in the first Aadhaar box and type "ab"', async () => {
      await box1.click();
      await box1.pressSequentially('ab', { delay: 80 });
    });

    await test.step('4. Click the eye icon to see the value; note the box content', async () => {
      await app.click(EYE, { note: 'eye icon (show Aadhaar)' });
      await app.sleep(0.5);
      const v = await box1.inputValue();
      await app.note(`first box after typing "ab": "${v}"`);
      expect(v, 'Letters are not accepted: the box stays empty after typing "ab"').toBe('');
    });

    await test.step('5. Type 0000 in the first box', async () => {
      await box1.click();
      await box1.pressSequentially('0000', { delay: 80 });
      expect(await box1.inputValue(), 'the first box holds 0000').toBe('0000');
    });

    await test.step('6. Note which box has the cursor now', async () => {
      const at = await focused(page);
      await app.note(`cursor in: "${at}"`);
      expect(at, 'After the 4th digit the cursor jumps automatically to the second box').toBe('adharNo2');
    });

    await test.step('7. Click back in the first box and try to type a 5th digit "1"', async () => {
      await box1.click();
      await box1.press('End');
      await box1.pressSequentially('1', { delay: 80 });
      expect(await box1.inputValue(), 'Each box takes at most 4 digits: the 5th digit is not added').toBe('0000');
      for (const n of [1, 2, 3]) expect(await page.locator(AADHAAR(n)).first().getAttribute('maxlength'), `box ${n}: maxlength 4`).toBe('4');
      await app.screenshot('TC_ABHA_008');
    });
  } finally {
    await app.note(`ABDM calls aborted in the browser: ${JSON.stringify(tried)}`);
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
