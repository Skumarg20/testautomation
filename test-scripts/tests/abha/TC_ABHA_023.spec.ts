// TC_ABHA_023: Download, ABHA No. mode: Send OTP with a part empty   (P2; QA Chemist)
// Source: test-cases/library/abha.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Code (not live): abha-patient-card-download.ts:305-321,537 (sendOtpNew abhaNo case: "Please Enter Full ABHA Number" and
// focus on the first empty part); .html:110-128 (parts abhaNo1-4). The parts' sizes (2 / 4 / 4 / 4) are read from their
// maxlength (UNVERIFIED: the boxes may limit the digits another way).
// The sheet's note "(On the Resend path the text is "Please Enter ABHA Number")" is not a step of this case: the Resend button
// shows only after an OTP was sent, which this script never does. It is not checked here.
// SAFETY: every request to the ABDM / ABHA gateway (api/Enrollment/*, api/AbhaGateway/*, abdm/ndhm hosts) and every
// OTP / SMS / mail / WhatsApp send is ABORTED by the script; the sheet's "watch the Network tab" is the script's own
// request recorder. Only the sheet's obviously fake value 00 is typed.
// Test data: none. Control Room field 4426 is only READ.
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

/** Wait up to `ms` for the app's messages (read by `read`, armed with os.watchToasts) to match `re`; returns them. */
async function said(app: App, read: () => Promise<string>, re: RegExp, ms = 8000): Promise<string> {
  let t = '';
  for (const end = Date.now() + ms; Date.now() < end;) {
    t = await read();
    if (re.test(t)) break;
    await app.page.waitForTimeout(400);
  }
  return t;
}

/** Type the captcha the screen shows (read after the radio is chosen: a radio change makes a new one). */
async function typeCaptcha(app: App): Promise<string> {
  if (app.failed) return '';
  const c = (await captchaInfo(app)).text;
  expect(c, 'the captcha shows 4 characters').toMatch(/^[0-9a-z]{4}$/);
  await app.fill(fc('captcha'), c, { note: `Captcha ${c}` });
  return c;
}

test('Download, ABHA No. mode: Send OTP with a part empty',
  { tag: ['@TC_ABHA_023', '@p2', '@abha', '@abha-card'] }, async ({ app }) => {
  app.meta({ id: 'TC_ABHA_023', createsData: false });
  const hits = await blockAbdm(app);
  let read: () => Promise<string> = async () => '';

  try {
    await test.step('1. Log in and select company QA Chemist (field 4426 filled)', async () => {
      await chemistWith4426(app);
    });

    await test.step('2. Open browser DevTools (F12) > Network tab and keep it open to watch for calls', async () => {
      // the script records every ABDM / OTP call itself (blockAbdm above): nothing to open
      expect(hits, 'no ABDM / OTP call before the screen opens').toEqual([]);
    });

    await test.step('3. In the browser address bar open <app-url>/abha/patient/card/download (or Sale > Bill > Abha > Download Abha Card)', async () => {
      await os.home(app);
      await app.goto(CARD_URL, { note: 'Download ABHA Card screen' });
      await app.sleep(3);
      await app.assertText('Download ABHA Card');
    });

    await test.step('4. Select the "ABHA No." radio', async () => {
      await pickRadio(app, 'ABHA No.');
      if (app.failed) return;
      expect((await radios(app)).filter((r) => r.checked).map((r) => r.label), 'ABHA No. is selected').toEqual(['ABHA No.']);
    });

    await test.step('5. Look at the ABHA number parts (2 / 4 / 4 / 4 digits)', async () => {
      for (const n of [1, 2, 3, 4]) await app.assertVisible(fc(`abhaNo${n}`), { note: `ABHA number part ${n}` });
      if (app.failed) return;
      const sizes: string[] = [];
      for (const n of [1, 2, 3, 4]) sizes.push(String(await app.page.locator(fc(`abhaNo${n}`)).first().getAttribute('maxlength')));
      await app.note(`ABHA number part sizes (maxlength): ${sizes.join(' / ')}`);
      expect(sizes, 'the ABHA number parts take 2 / 4 / 4 / 4 digits').toEqual(['2', '4', '4', '4']);
    });

    await test.step('6. Type 00 in the first part only, leave the others empty', async () => {
      await app.fill(fc('abhaNo1'), '00', { note: 'part 1: 00 (fake)' });
      for (const n of [2, 3, 4]) await app.assertValue(fc(`abhaNo${n}`), '', { note: `part ${n} is empty` });
    });

    await test.step('7. Type the captcha shown', async () => {
      await typeCaptcha(app);
    });

    await test.step('8. Click "Send Otp on ABHA linked Mobile" (ABHA No. mode has no plain "Send OTP")', async () => {
      read = os.watchToasts(app);
      await app.click(btn('Send Otp on ABHA linked Mobile'), { note: 'Send Otp on ABHA linked Mobile' });
    });

    await test.step('9. Read the warning and note the cursor', async () => {
      if (app.failed) return;
      const t = await said(app, read, /Please Enter Full ABHA Number/i);
      await app.note(`message: ${t}`);
      await app.screenshot('TC_ABHA_023');
      expect(t, 'Warning "Please Enter Full ABHA Number"').toMatch(/Please Enter Full ABHA Number/i);
      await expect(app.page.locator(fc('abhaNo2')).first(), 'Cursor in the first empty part (part 2)').toBeFocused({ timeout: 5000 });
      expect(sentCalls(hits), 'No OTP request sent').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => {
      await app.press('Escape', { optional: true });
      await os.home(app);
      await app.page.context().unroute(ABDM).catch(() => undefined);
    });
  }
});
