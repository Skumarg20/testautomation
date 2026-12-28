// TC_CHEM_186: Open API salt update saves narcotic / scheduleH / scheduleH1 / maximumRate / prohibited   (P3)
// Source: D:\Merged_Test_Cases.xlsx (Tester Priyanka, remark "Cases not correct") + test-cases/trades/trade_chemist_pharma.yaml.
// Steps (sheet): POST /masters/v1/salt/create name QA_SALT_API with the default body; note data.uniqueId; POST
// /masters/v1/salt/update with that uniqueId, scheduleH '1', maximumRate 50, other fields unchanged; response statusCode
// 200, message 'Success'; in the app Master > Inventory Master > Salt, search QA_SALT_API and open it.
// Expected (sheet): update returns statusCode 200, message 'Success' and the same uniqueId; QA_SALT_API is in the Salt
// List with Schedule H = Yes and Maximum Rate = 50.
// Open API (OpenAPIDocument_1.0, 2.1-2.2 and 3.9; code-kb MargBooks.OpenAPIMasters SaltController.Update, AccountController
// gettoken, RequestHeaderMiddleWare): every call carries the headers MBKey and partnerId of the company's Open API
// credentials (from the Open API web portal, 'Credential' section) and the token of POST masters/v1/Account/gettoken.
// No QA login has these credentials (localStorage MBkey / partnterId are empty on every saved session, 25-Dec-2026), so
// the case needs them from the environment, never from a file in the repo:
//   QA_OPENAPI_URL (the Open API host), QA_OPENAPI_MBKEY, QA_OPENAPI_PARTNERID.
// Without them the test stops as BLOCKED (EnvironmentNotReady) before any call.
// UNVERIFIED (never run): the token header form (sent as 'Authorization: Bearer <AccessToken>' with 'SessionId'), and
// the Salt screen's Maximum Rate (TC_CHEM_132 found no Maximum Rate box on Create Salt): Maximum Rate is read from the
// app's own salt list answer when no box shows it.
// Screens: Salt List via app.openScreen('salt'), search #SearchBox, row Edit Grideditbtn*, Modify Salt #txtSaltName /
// #drpSchedule (Yes/No) as the passed TC_CHEM_132; Delete Griddeletetbtn* + "Are you sure..." #btnYes for the clean-up.
// Company: QA Chemist (the run login maps it to its own Chemist company). Destructive: creates and deletes one salt.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import { EnvironmentNotReady } from '../../lib/errors';

const SALT = 'QA_SALT_API';
const ROW = `xpath=//div[@role="row"][.//div[@col-id="name"][normalize-space()="${SALT}"]]`;
const DEFAULTS = {
  continued: '', dosage: '', dosage2: '', drugInteractions: '', indication: '', narcotic: '0', remark: '',
  scheduleH: '0', scheduleH1: '0', maximumRate: 0, prohibited: '0', specialPrecautions: '', sideEffects: '', tbItemType: '1',
};

type ApiAnswer = { status: number; body: Record<string, unknown> };
const pick = (o: Record<string, unknown> | undefined, ...keys: string[]): unknown => {
  for (const k of keys) if (o && o[k] !== undefined) return o[k];
  return undefined;
};

/** The Open API credentials from the environment, or BLOCKED. */
function credentials(): { url: string; mbKey: string; partnerId: string } {
  const url = String(process.env.QA_OPENAPI_URL ?? '').replace(/\/+$/, '');
  const mbKey = String(process.env.QA_OPENAPI_MBKEY ?? '');
  const partnerId = String(process.env.QA_OPENAPI_PARTNERID ?? '');
  if (!url || !mbKey || !partnerId) {
    throw new EnvironmentNotReady('Open API access for the QA Chemist company is not set up: QA_OPENAPI_URL, QA_OPENAPI_MBKEY and '
      + 'QA_OPENAPI_PARTNERID (Open API web portal > Credential) are needed; the QA logins carry no MBKey / partnerId');
  }
  return { url, mbKey, partnerId };
}

async function post(app: App, url: string, headers: Record<string, string>, body: unknown): Promise<ApiAnswer> {
  const res = await app.page.request.post(url, { headers: { 'Content-Type': 'application/json', ...headers }, data: body, timeout: 60000 });
  let parsed: Record<string, unknown> = {};
  try { parsed = (await res.json()) as Record<string, unknown>; } catch { parsed = { raw: (await res.text()).slice(0, 300) }; }
  return { status: res.status(), body: parsed };
}

async function deleteSaltInApp(app: App): Promise<void> {
  await app.openScreen('salt');
  await app.sleep(2);
  await app.fill('#SearchBox', SALT, { note: `Search ${SALT}` });
  await app.sleep(3);
  if (!(await app.page.locator(ROW).count())) return;
  await app.click(ROW, { note: `Row ${SALT}` });
  await app.click(`${ROW}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${SALT}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}

test('Open API Salt Update Saves Schedule H And Maximum Rate → QA Chemist → POST salt/create QA_SALT_API Default Body → Note uniqueId → POST salt/update scheduleH 1, maximumRate 50 → statusCode 200, Success, Same uniqueId → Salt List → QA_SALT_API Schedule H Yes, Maximum Rate 50',
  { tag: ['@TC_CHEM_186', '@p3', '@masters', '@api', '@salt'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_186', createsData: true });
  const api = credentials();
  let headers: Record<string, string> = { MBKey: api.mbKey, partnerId: api.partnerId };
  let uniqueId: unknown;
  let made = false;
  try {
    await test.step('0. Open the company; Open API token (POST masters/v1/Account/gettoken with MBKey / partnerId)', async () => {
      await app.useCompany('QA Chemist', { preconds: ['Salt Master = Yes'] });
      await app.ensureSetting('Salt Master = Yes', { optionalEnv: true });
      await deleteSaltInApp(app);   // a salt of an earlier run would make the create a duplicate
      const tok = await post(app, `${api.url}/masters/v1/Account/gettoken`, headers, {});
      const data = pick(tok.body, 'Data', 'data') as Record<string, unknown> | undefined;
      const access = String(pick(data, 'AccessToken', 'accessToken') ?? '');
      const session = String(pick(data, 'SessionId', 'sessionId') ?? '');
      await app.note(`gettoken: HTTP ${tok.status}, token ${access ? 'received' : 'MISSING'}, message ${String(pick(tok.body, 'Message', 'message') ?? '')}`);
      expect(access, 'gettoken returns an AccessToken').not.toBe('');
      headers = { ...headers, Authorization: `Bearer ${access}`, SessionId: session };
    });

    await test.step(`1-2. POST masters/v1/salt/create name ${SALT} with the default body; note data.uniqueId`, async () => {
      const r = await post(app, `${api.url}/masters/v1/salt/create`, headers, { name: SALT, ...DEFAULTS });
      uniqueId = pick(pick(r.body, 'data', 'Data') as Record<string, unknown>, 'uniqueId', 'UniqueId');
      await app.note(`create: HTTP ${r.status}, statusCode ${String(pick(r.body, 'statusCode', 'StatusCode'))}, uniqueId ${String(uniqueId)}`);
      expect(Number(pick(r.body, 'statusCode', 'StatusCode')), 'create: statusCode 200').toBe(200);
      expect(Number(uniqueId), 'create: data.uniqueId is a number').toBeGreaterThan(0);
      made = true;
    });

    await test.step('3-4. POST masters/v1/salt/update with that uniqueId, scheduleH 1, maximumRate 50: statusCode 200, Success, same uniqueId', async () => {
      const r = await post(app, `${api.url}/masters/v1/salt/update`, headers, { uniqueId, name: SALT, ...DEFAULTS, scheduleH: '1', maximumRate: 50 });
      const back = pick(pick(r.body, 'data', 'Data') as Record<string, unknown>, 'uniqueId', 'UniqueId');
      await app.note(`update: HTTP ${r.status}, ${JSON.stringify(r.body).slice(0, 300)}`);
      expect(Number(pick(r.body, 'statusCode', 'StatusCode')), 'update: statusCode 200').toBe(200);
      expect(String(pick(r.body, 'message', 'Message')), "update: message 'Success'").toBe('Success');
      expect(String(back), 'update: the same uniqueId').toBe(String(uniqueId));
    });

    await test.step(`5-6. Master > Inventory Master > Salt: ${SALT} is listed; opened, Schedule H = Yes and Maximum Rate = 50`, async () => {
      let listAnswer: Record<string, unknown>[] = [];
      const grab = app.page.waitForResponse((res) => /salt/i.test(res.url()) && /list/i.test(res.url()), { timeout: 30000 })
        .then(async (res) => { const b = (await res.json().catch(() => ({}))) as Record<string, unknown>; listAnswer = (pick(b, 'data', 'Data') as Record<string, unknown>[]) || []; })
        .catch(() => undefined);
      await app.openScreen('salt');
      await app.waitText('Salt List');
      await grab;
      await app.sleep(2);
      await app.fill('#SearchBox', SALT, { note: `Search ${SALT}` });
      await app.sleep(3);
      await app.assertVisible(ROW, { note: `${SALT} is in the Salt List` });
      await app.click(ROW);
      await app.click(`${ROW}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${SALT}` });
      await app.waitText('Modify Salt');
      await app.sleep(2);
      await app.assertValue('#txtSaltName', SALT);
      await app.assertValue('#drpSchedule', 'Yes', { note: 'Schedule H = Yes' });
      await app.screenshot('TC_CHEM_186');
      if (app.failed) return;
      const rateBox = app.page.locator('xpath=//label[contains(normalize-space(),"Maximum Rate") or contains(normalize-space(),"Max Rate")]/following::input[1]').first();
      let maxRate: string;
      if (await rateBox.isVisible().catch(() => false)) {
        maxRate = (await rateBox.inputValue()).trim();
      } else {
        const row = (Array.isArray(listAnswer) ? listAnswer : []).find((s) => String(pick(s, 'name', 'Name')) === SALT);
        maxRate = String(pick(row, 'maximumRate', 'MaximumRate', 'maximumrate') ?? '');
        await app.note(`Maximum Rate is not on the Modify Salt form: read from the app's salt list answer: '${maxRate}'`);
      }
      expect(Number(maxRate), 'Maximum Rate = 50').toBe(50);
    });
  } finally {
    await app.cleanup(async () => {
      await app.click('#btn-Close', { optional: true, insideModal: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(1);
      if (made) await deleteSaltInApp(app);
      await app.press('Alt+h');
      await app.sleep(2);
    });
  }
});
