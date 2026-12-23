// TC_ABHA_032: Sale bill ABHA button > selection popup   (P2; QA Chemist)
// Source: test-cases/library/abha.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Code (not live): processout.transaction.component.html:1188-1191 (button id btnAbha<tabId>, red-btn / blue-btn),
// abha-selection-component.html:5,19-59 (title "ABHA Selection", the 4 options, Close) and .ts:64. New bill as
// sales/TC_CHEM_203 (Bill Date click closes Set Transaction Preferences; Esc closes Select Party = Cash Account).
// "In red": the first option's text colour is read (computed style) and must be a red (red part above green and blue).
// "Nothing saved": POST calls whose URL has save / insert (not the app's temporary hold / autosave) are counted.
// SAFETY: no option is chosen; every ABDM / ABHA gateway request and any OTP / SMS / mail / WhatsApp send is ABORTED.
// Test data: none. Control Room field 4426 is only READ.
// Not destructive: the bill is closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as id from '../../lib/invoiceDesign';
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


const ABHA_BTN = 'xpath=//*[starts-with(@id,"btnAbha")]';
const SEL = '(//ngb-modal-window[.//*[contains(normalize-space(.),"ABHA Selection")]])[last()]';
const OPTIONS = ['Select ABHA Address', 'Patient History', 'Patient Registration', 'Download Abha Card'];
const BILL_SAVES = /(save|insert)/i;
const NOT_A_SAVE = /(temp|hold|autosave|draft|log|profiler)/i;

/** The text colour of the first element in the selection popup whose own text is `text`, as [r, g, b]. */
async function textColour(app: App, text: string): Promise<number[]> {
  return app.page.evaluate(([t, sel]) => {
    const root = document.evaluate(sel, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as Element | null;
    if (!root) return [];
    const el = [...root.querySelectorAll('*')].find((e) => ((e as HTMLElement).innerText || '').trim() === t
      && ![...e.children].some((c) => ((c as HTMLElement).innerText || '').trim() === t)) as HTMLElement | undefined;
    if (!el) return [];
    return (getComputedStyle(el).color.match(/\d+/g) || []).slice(0, 3).map(Number);
  }, [text, SEL] as [string, string]).catch(() => []);
}

test('Sale bill ABHA button > selection popup',
  { tag: ['@TC_ABHA_032', '@p2', '@abha', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_ABHA_032', createsData: false });
  const hits = await blockAbdm(app);
  const saves: string[] = [];
  app.page.on('request', (r) => {
    const u = r.url().split('?')[0];
    if (r.method() === 'POST' && BILL_SAVES.test(u) && !NOT_A_SAVE.test(u)) saves.push(u);
  });

  try {
    await test.step('1. Log in and select company QA Chemist (field 4426 filled)', async () => {
      await chemistWith4426(app);
    });

    await test.step('2. Open Sale > Bill > Create (F2)', async () => {
      await os.home(app);
      await app.openScreen('sale_bill', { note: 'Sale > Bill > Create (F2)' });
      await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
      await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close Select Party (Cash Account)' });
      await app.sleep(3);
    });

    await test.step('3. Click the red "Abha" button in the bill button bar', async () => {
      await app.assertVisible(ABHA_BTN, { note: 'the Abha button' });
      if (!app.failed) {
        const cls = (await app.page.locator(ABHA_BTN).first().getAttribute('class')) ?? '';
        expect(cls, 'the Abha button is red (no ABHA linked)').toMatch(/red-btn/);
      }
      await app.click(ABHA_BTN, { note: 'Abha' });
      await app.sleep(2);
    });

    await test.step('4. Read the popup title and its options', async () => {
      await app.assertVisible(`xpath=${SEL}`, { note: 'Popup "ABHA Selection"' });
      for (const o of OPTIONS) await app.assertVisible(`xpath=(${SEL}//*[normalize-space(text())="${o}"])[1]`, { note: `option "${o}"` });
      if (app.failed) return;
      await app.screenshot('TC_ABHA_032');
      const [r, g, b] = await textColour(app, 'Select ABHA Address');
      await app.note(`"Select ABHA Address" colour rgb(${r}, ${g}, ${b})`);
      expect(r, 'First option reads "Select ABHA Address" in red when no ABHA is linked').toBeGreaterThan(Math.max(g ?? 255, b ?? 255));
    });

    await test.step('5. Click "Close" in the popup', async () => {
      await app.click(`xpath=(${SEL}//button[contains(normalize-space(.),"Close")])[1]`, { insideModal: true, note: 'Close' });
      await app.sleep(1.5);
      await app.assertNotVisible(`xpath=${SEL}`, { note: 'Close hides the popup' });
      await app.assertVisible(ABHA_BTN, { note: 'the bill stays open' });
      if (app.failed) return;
      expect(saves, 'nothing saved').toEqual([]);
    });

    await test.step('6. Press Esc to close the bill without saving', async () => {
      await id.leaveSaleBill(app);
      if (app.failed) return;
      expect(saves, 'nothing saved').toEqual([]);
      expect(sentCalls(hits), 'no ABDM / OTP call was made').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => {
      await id.leaveSaleBill(app);
      await os.home(app);
      await app.page.context().unroute(ABDM).catch(() => undefined);
    });
  }
});
