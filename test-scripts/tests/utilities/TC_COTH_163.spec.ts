// TC_COTH_163: Salt Search, Map Company and Change My Info popups open from Drug Helpline   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Live (passed 18-Nov-2026, TC_CHEM_106): header 'Drug Helpline' opens 'PharmaNxt - Free Drug Helpline (Beta Version !)'
// (route /pharmanxt/pharmanxt-item-list). Buttons 'Change My Info' (openChangeInfoPopup), 'Salt Search'
// (openSaltSearchPopup), 'Map Company' (openCompanyMap) - backend/knowledge/extra/masters_b.yaml. A popup = a new visible
// ngb-modal-window; closed = the window count is back to what it was.
// "No data is changed": every text box / select of 'Change My Info' is read before and after; no PharmaNxt save call
// (RegistrationV3 / Util/SaveDataForModule) is sent.
// Company: QA GST Chemist (registered with PharmaNxt, live; the sheet's 'QA Chemist').
// Test data: none. Not destructive (every popup is left with Esc, nothing saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const button = (t: string) => `xpath=(//*[self::button or self::a or self::span][normalize-space()="${t}"])[1]`;
const MODALS = 'ngb-modal-window:visible';

/** Click `name`, check a popup opens, return its fields' values, Esc, check it closed. */
async function openAndEsc(app: App, name: string): Promise<string[]> {
  const n = await app.page.locator(MODALS).count();
  await app.click(button(name), { note: name });
  await app.sleep(3);
  expect(await app.page.locator(MODALS).count(), `'${name}' opens a popup`).toBeGreaterThan(n);
  await app.screenshot(`TC_COTH_163_${name.replace(/\W+/g, '_')}`);
  const values = await app.page.locator(MODALS).last().evaluate((m) => ([...m.querySelectorAll('input, select, textarea')] as HTMLInputElement[])
    .filter((e) => e.type !== 'hidden').map((e) => `${e.getAttribute('formcontrolname') || e.id || e.name}=${e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value}`));
  await app.press('Escape', { note: `Esc closes '${name}'` });
  await app.sleep(2);
  await app.click('xpath=(//ngb-modal-window//button[normalize-space()="No" or @id="btnNo"])[last()]', { optional: true, insideModal: true, note: "Don't save (when asked)" });
  expect(await app.page.locator(MODALS).count(), `'${name}' closes with Esc`).toBe(n);
  return values;
}

test('Salt Search, Map Company and Change My Info popups open from Drug Helpline',
  { tag: ['@TC_COTH_163', '@p3', '@utilities', '@drug_helpline'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_163', createsData: false });
  let info: string[] = [];

  await test.step('1. Open Drug Helpline (/pharmanxt/pharmanxt-item-list)', async () => {
    await app.useCompany('QA GST Chemist');
    await os.home(app);
    await app.watchRequests('RegistrationV3');
    await app.watchRequests('SaveDataForModule');
    await app.clickText('Drug Helpline', { note: 'Header: Drug Helpline' });
    await app.waitText('PharmaNxt - Free Drug Helpline');
    await app.sleep(2);
    expect(app.page.url(), 'the item list route').toMatch(/pharmanxt/i);
  });

  await test.step("2. Click 'Salt Search'; look at the popup; press Esc", async () => {
    await openAndEsc(app, 'Salt Search');
  });

  await test.step("3. Click 'Map Company'; look at the popup; press Esc", async () => {
    if (app.failed) return;
    await openAndEsc(app, 'Map Company');
  });

  await test.step("4. Click 'Change My Info'; look at the popup; press Esc without saving", async () => {
    if (app.failed) return;
    info = await openAndEsc(app, 'Change My Info');
    await app.note(`Change My Info: ${JSON.stringify(info)}`);
    expect(info.length, 'Change My Info shows the company info fields').toBeGreaterThan(0);
  });

  await test.step("5. Reopen 'Change My Info' and check the data is unchanged", async () => {
    if (app.failed) return;
    const again = await openAndEsc(app, 'Change My Info');
    expect(again, 'no data is changed: the same values as before').toEqual(info);
    await app.assertRequests('RegistrationV3 == 0', { note: 'no PharmaNxt registration / info save call' });
    await app.assertRequests('SaveDataForModule == 0', { note: 'no utility data save call' });
  });

  await os.home(app);
});
