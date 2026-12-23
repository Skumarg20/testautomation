// TC_ABHA_021: Open /abha/patient/card/download   (P2; QA Chemist)
// Source: test-cases/library/abha.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screen (code, not live): AbhaPatientCardDownloadComponent (abha-patient-card-download.html/.ts): form controls type (radios),
// mobileNo, aadhaarNo1-3, abhaNo1-4, abhaAddress, captcha; ngOnInit makes a 4-character captcha (generatenumber) and asks the
// ABDM side for a session token (getToken -> api/AbhaGateway/GetSessionToken).
// SAFETY: every request to the ABDM / ABHA gateway (api/Enrollment/*, api/AbhaGateway/*, abdm/ndhm hosts) and every
// OTP / SMS / mail / WhatsApp send is ABORTED by the script (never reaches the gateway); the session-token call on open is
// aborted too. Nothing is typed and no OTP is asked for here.
// UNVERIFIED (no live run): the captcha text and its refresh icon are found near the captcha box (an element whose text is
// 4 captcha characters; an element whose class reads refresh/sync/redo/rotate/reload).
// Test data: none. Control Room field 4426 'Abha Id for pharmacy store' is only READ (never changed).
// Not destructive: nothing is saved or changed.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/controlRoom';
import { errText } from '../../lib/errors';

// ---- local helpers (lib has no ABHA helper) ----
const CO = 'QA Chemist';
const CARD_URL = '/abha/patient/card/download';
/** ABDM / ABHA gateway calls and any OTP / SMS / mail / WhatsApp send: aborted and counted. */
const ABDM = /\/api\/(enrollment|abhagateway)\/|abdm|ndhm|healthid|(send|generate|resend|request)[-_]?(otp|sms|e?mail|whatsapp)|whatsapp/i;
const fc = (n: string) => `[formcontrolname="${n}"]`;
const UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOW = 'abcdefghijklmnopqrstuvwxyz';
const btn = (text: string) => `xpath=(//button[translate(normalize-space(.),"${LOW}","${UP}")="${text.toUpperCase()}"])[1]`;
const btnWith = (text: string) => `xpath=(//button[contains(translate(normalize-space(.),"${LOW}","${UP}"),"${text.toUpperCase()}")])[1]`;

async function blockAbdm(app: App): Promise<string[]> {
  const hits: string[] = [];
  await app.page.context().route(ABDM, async (route) => {
    hits.push(`${route.request().method()} ${route.request().url().split('?')[0]}`);
    await route.abort('blockedbyclient');
  });
  return hits;
}
/** Requests other than the session-token call made when the screen opens (OTP / card / enrolment calls). */
const sentCalls = (hits: string[]) => hits.filter((h) => !/getsessiontoken/i.test(h));

/** Step 1: QA Chemist, and its field 4426 'Abha Id for pharmacy store' is filled (read only, never changed). */
async function chemistWith4426(app: App): Promise<void> {
  await app.useCompany(CO);
  let value = '';
  try {
    value = String((await cr.readSetting(app.page, 'Abha Id for pharmacy store')).value ?? '');
  } catch (e) {
    await app.note(`Control Room 'Abha Id for pharmacy store' could not be read: ${errText(e).split('\n')[0]}`);
  }
  expect(value.trim(), "precondition: QA Chemist's field 4426 'Abha Id for pharmacy store' is filled").not.toBe('');
}

/** The radios of the 'type' group with their label text and checked state. */
async function radios(app: App): Promise<{ label: string; checked: boolean }[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('input[type=radio][formcontrolname="type"]')].map((r) => {
    const i = r as HTMLInputElement;
    const lab = i.closest('label') ?? (i.id ? document.querySelector(`label[for="${i.id}"]`) : null);
    let t = lab ? (lab as HTMLElement).innerText || '' : '';
    if (!t.trim()) {
      let n = i.nextSibling;
      while (n && !(n.textContent || '').trim()) n = n.nextSibling;
      t = n ? n.textContent || '' : '';
    }
    return { label: t.replace(/\s+/g, ' ').trim(), checked: i.checked };
  }));
}

async function pickRadio(app: App, label: string): Promise<void> {
  if (app.failed) return;
  const i = (await radios(app)).findIndex((r) => r.label === label);
  expect(i, `the radio '${label}' is on the screen`).toBeGreaterThanOrEqual(0);
  await app.click(`xpath=(//input[@type="radio"][@formcontrolname="type"])[${i + 1}]`, { note: `radio ${label}` });
  await app.sleep(1);
}

/** The captcha characters shown next to the captcha box, and whether a refresh icon is there. */
async function captchaInfo(app: App): Promise<{ text: string; refresh: boolean }> {
  return app.page.evaluate(() => {
    const box = document.querySelector('[formcontrolname="captcha"]');
    let text = '';
    let refresh = false;
    let scope: Element | null = box ? box.parentElement : null;
    for (let up = 0; up < 4 && scope; up++, scope = scope.parentElement) {
      for (const e of [...scope.querySelectorAll('*')]) {
        if (e === box) continue;
        if (!text && e.children.length === 0) {
          const t = (((e as HTMLElement).innerText || (e as HTMLInputElement).value || '') + '').replace(/\s+/g, '');
          if (/^[0-9a-z]{4}$/.test(t)) text = t;
        }
        const cls = `${e.getAttribute('class') || ''} ${e.getAttribute('title') || ''}`;
        if (/refresh|sync|redo|rotate|reload/i.test(cls)) refresh = true;
      }
      if (text) break;
    }
    return { text, refresh };
  });
}

test('Open /abha/patient/card/download',
  { tag: ['@TC_ABHA_021', '@p2', '@abha', '@abha-card'] }, async ({ app }) => {
  app.meta({ id: 'TC_ABHA_021', createsData: false });
  const hits = await blockAbdm(app);

  try {
    await test.step('1. Log in and select company QA Chemist (field 4426 filled)', async () => {
      await chemistWith4426(app);
    });

    await test.step('2. In the browser address bar open <app-url>/abha/patient/card/download (or Sale > Bill > Abha > Download Abha Card)', async () => {
      await os.home(app);
      await app.goto(CARD_URL, { note: 'Download ABHA Card screen' });
      await app.sleep(3);
    });

    await test.step('3. Read the heading', async () => {
      await app.assertText('Download ABHA Card', { note: 'Heading "Download ABHA Card"' });
    });

    await test.step('4. Look at the radio options and which one is selected', async () => {
      if (app.failed) return;
      const r = await radios(app);
      await app.note(`radios: ${JSON.stringify(r)}`);
      expect(r.map((x) => x.label), 'Four radios: Mobile, Aadhaar, ABHA No., ABHA Address').toEqual(['Mobile', 'Aadhaar', 'ABHA No.', 'ABHA Address']);
      expect(r.filter((x) => x.checked).map((x) => x.label), 'Mobile is selected by default').toEqual(['Mobile']);
      await app.assertVisible(fc('mobileNo'), { note: 'the mobile box is shown' });
    });

    await test.step('5. Look for the Captcha field', async () => {
      await app.assertText('Captcha', { note: '"Captcha*" label' });
      await app.assertVisible(fc('captcha'), { note: 'the Captcha box' });
      if (app.failed) return;
      const c = await captchaInfo(app);
      await app.note(`captcha shown: "${c.text}", refresh icon: ${c.refresh}`);
      expect(c.text, 'the captcha shows 4 characters').toMatch(/^[0-9a-z]{4}$/);
      expect(c.refresh, 'a refresh icon is next to the captcha').toBe(true);
      await app.assertVisible(btn('Send OTP'), { note: 'Button "Send OTP" (Mobile mode)' });
      await app.assertVisible(btnWith('Close'), { note: 'Button "Esc Close"' });
      await app.screenshot('TC_ABHA_021');
      await pickRadio(app, 'Aadhaar');
      await app.assertVisible(btn('Send OTP'), { note: 'Button "Send OTP" (Aadhaar mode)' });
      expect(sentCalls(hits), 'no OTP / card request was sent').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => {
      await app.press('Escape', { optional: true });
      await os.home(app);
      await app.page.context().unroute(ABDM).catch(() => undefined);
    });
  }
});
