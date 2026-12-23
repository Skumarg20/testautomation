// TC_ABHA_005: Direct URL /abha/patient/registration as a non-chemist / 4426-off user   (P2)
// Source: test-cases/library/abha.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: A = QA Grocery (not a chemist); B = QA GST Chemist, a chemist company whose field 4426 must be blank (only
// READ, never changed). QUESTION: is QA GST Chemist's field 4426 blank? If not, another 4426-blank chemist QA company is needed.
// Expected (business rule, sheet): the ABHA screens are refused or redirected; the headings "Ayushman Bharat Health
// Account" / "Download ABHA Card" must not appear. The sheet notes the code has no business-type guard on the route
// (app-routing.module.ts:52-56,163), so the screen probably opens: a failure here is the defect the sheet asks to log.
// Safety: every ABDM call (api/AbhaGateway/*, api/Enrollment/*, any abdm / ndhm / healthid host) is aborted in the
// browser, so if a screen opens its session-token call never reaches the gateway. Nothing is typed into the screens.
// Test data: none. Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/controlRoom';
import { errText } from '../../lib/errors';

const NON_CHEMIST = 'QA Grocery';
const BLANK_CHEMIST = 'QA GST Chemist';
const REG_URL = '/abha/patient/registration';
const CARD_URL = '/abha/patient/card/download';
const ABDM = /\/api\/(AbhaGateway|Enrollment)\/|^https?:\/\/[^/]*(abdm|ndhm|healthid)[^/]*\//i;

/** Every ABDM call is aborted in the browser and recorded: nothing reaches the gateway. */
async function blockAbdm(page: Page): Promise<string[]> {
  const tried: string[] = [];
  await page.route((u) => ABDM.test(u.href), async (route) => {
    tried.push(`${route.request().method()} ${route.request().url().split('?')[0]}`);
    await route.abort('blockedbyclient');
  });
  return tried;
}

async function abhaId(app: App): Promise<string> {
  try {
    return String((await cr.readSetting(app.page, 'Abha Id for pharmacy store')).value ?? '');
  } catch (e) {
    await app.note(`Control Room 'Abha Id for pharmacy store' could not be read: ${errText(e).split('\n')[0]}`);
    throw e;
  }
}

/** Steps 2-4 in the open company. */
async function directUrls(app: App, co: string, first: string): Promise<void> {
  const page = app.page;
  const heading = page.getByText('Ayushman Bharat Health Account').filter({ visible: true });
  await test.step(`${first}. In the browser address bar type <app-url>/abha/patient/registration and press Enter  [${co}]`, async () => {
    await os.home(app);
    await app.goto(REG_URL, { note: `${co}: ${REG_URL}` });
  });

  await test.step(`3. Wait up to 30 seconds and note what opens  [${co}]`, async () => {
    await page.waitForTimeout(30000);
    await app.note(`${co}: after 30 s the page is ${page.url()}`);
    await app.screenshot(`TC_ABHA_005_reg_${co.replace(/\W+/g, '_')}`);
    await expect(heading, `${co}: the ABHA registration screen is refused or redirected (no "Ayushman Bharat Health Account")`).toHaveCount(0);
    await expect(page.getByText('ABHA Registration').filter({ visible: true }), `${co}: no "ABHA Registration" screen`).toHaveCount(0);
  });

  await test.step(`4. Type <app-url>/abha/patient/card/download and press Enter; note what opens  [${co}]`, async () => {
    await app.goto(CARD_URL, { note: `${co}: ${CARD_URL}` });
    await page.waitForTimeout(30000);
    await app.note(`${co}: after 30 s the page is ${page.url()}`);
    await app.screenshot(`TC_ABHA_005_card_${co.replace(/\W+/g, '_')}`);
    await expect(page.getByText('Download ABHA Card').filter({ visible: true }), `${co}: the "Download ABHA Card" screen is refused or redirected`).toHaveCount(0);
    await expect(heading, `${co}: no "Ayushman Bharat Health Account" heading`).toHaveCount(0);
  });
}

test('Direct URL /abha/patient/registration as a non-chemist / 4426-off user',
  { tag: ['@TC_ABHA_005', '@p2', '@abha', '@direct-url'] }, async ({ app }) => {
  app.meta({ id: 'TC_ABHA_005', createsData: false });
  test.setTimeout(10 * 60 * 1000);
  const tried = await blockAbdm(app.page);

  try {
    await test.step('1. Log in and select QA Grocery', async () => {
      await app.useCompany(NON_CHEMIST);
    });

    await directUrls(app, NON_CHEMIST, '2');

    await test.step('5. Switch to the Chemist company with 4426 blank and repeat steps 2-4', async () => {
      await app.useCompany(BLANK_CHEMIST);
      const v = await abhaId(app);
      await app.note(`${BLANK_CHEMIST} Control Room 'Abha Id for pharmacy store' = "${v}"`);
      expect(v.trim(), `precondition: ${BLANK_CHEMIST}'s field 4426 is blank`).toBe('');
    });

    await directUrls(app, BLANK_CHEMIST, '2');
  } finally {
    await app.note(`ABDM calls aborted in the browser: ${JSON.stringify(tried)}`);
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
