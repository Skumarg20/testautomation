// TC_ABHA_001: Chemist company with field 4426 set: open sale bill   (P2)
// Source: test-cases/library/abha.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (Chemist trade, business type 5). Its Control Room field 4426 'Abha Id for pharmacy store' is only
// READ (lib/controlRoom readSetting, as tests/sales/TC_CHEM_203 does) and must be filled; it is never changed.
// QUESTION: the code KB's settings catalog names field 4426 'IsMrWiseOutstanding'; the label used here is the sheet's
// 'Abha Id for pharmacy store' - confirm it in Control Room on the first run.
// Button: id btnAbha<tabId> (processout.transaction.component.html:1188-1191); red-btn while no ABHA is linked.
// NOT AUTOMATED - expected 2, second half ('after an ABHA address is selected it turns blue'): selecting an ABHA address
// needs a real, linked ABHA, which a test must never create or fetch. Written down as an annotation, never as a pass.
// Test data: none (the bill is opened and closed unsaved). Every POST whose URL says 'save' is recorded to prove nothing
// is saved (the app's own temp / hold / autosave calls are ignored).
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as id from '../../lib/invoiceDesign';
import * as cr from '../../lib/controlRoom';
import { errText } from '../../lib/errors';

const CO = 'QA Chemist';
const ABHA_BTN = 'xpath=//*[starts-with(@id,"btnAbha")]';

/** Control Room field 4426 'Abha Id for pharmacy store' ('' when it cannot be read). */
async function abhaId(app: App): Promise<string> {
  try {
    return String((await cr.readSetting(app.page, 'Abha Id for pharmacy store')).value ?? '');
  } catch (e) {
    await app.note(`Control Room 'Abha Id for pharmacy store' could not be read: ${errText(e).split('\n')[0]}`);
    return '';
  }
}

/** Every POST that saves something (not the app's own temp / hold / autosave calls). */
function watchSaves(page: Page): string[] {
  const saves: string[] = [];
  page.on('request', (r) => {
    const url = r.url();
    if (r.method() === 'POST' && /save/i.test(url) && !/temp|hold|autosave/i.test(url)) saves.push(url.split('?')[0]);
  });
  return saves;
}

/** Sale > Bill > Create (F2) as tests/sales/TC_CHEM_203: Select Party is closed, the bill stays empty. */
async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill > Create (F2)' });
  await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close Select Party (no party / patient picked)' });
  await app.sleep(3);
}

test('Chemist company with field 4426 set: open sale bill',
  { tag: ['@TC_ABHA_001', '@p2', '@abha', '@sale-bill'] }, async ({ app }) => {
  app.meta({ id: 'TC_ABHA_001', createsData: false });
  let saves: string[] = [];

  try {
    await test.step('1. Log in and open the Chemist company that has the ABHA id (field 4426) filled', async () => {
      await app.useCompany(CO);
      const v = await abhaId(app);
      await app.note(`${CO} Control Room 'Abha Id for pharmacy store' = "${v}"`);
      expect(v.trim(), `precondition: ${CO}'s field 4426 'Abha Id for pharmacy store' is filled`).not.toBe('');
      saves = watchSaves(app.page);
    });

    await test.step('2. Open Sale > Bill (a new sale bill opens with an empty party / patient)', async () => {
      await newBill(app);
      await app.assertVisible('[formcontrolname="PatientName"]', { note: 'the chemist sale bill is open (Patient box)' });
      expect((await app.page.locator('[formcontrolname="PatientName"]').first().inputValue()).trim(), 'no patient is picked').toBe('');
    });

    await test.step('3. Do not pick a patient and do not save the bill', async () => {
      await app.note('nothing is picked and nothing is saved');
    });

    await test.step('4. Look at the buttons of the bill for the "Abha" button', async () => {
      await app.assertVisible(ABHA_BTN, { note: 'the "Abha" button is shown (id btnAbha<tabId>)' });
      const btn = app.page.locator(ABHA_BTN).first();
      expect(await btn.getAttribute('id'), 'the button id is btnAbha<tabId>').toMatch(/^btnAbha\S*$/);
      expect((await btn.innerText()).trim(), 'the button says Abha').toMatch(/abha/i);
      const classes = await btn.evaluate((e) => [e, ...Array.from(e.querySelectorAll('*'))].map((x) => x.getAttribute('class') ?? '').join(' '));
      await app.note(`Abha button classes: ${classes}`);
      expect(classes, 'the Abha button is red (red-btn): no ABHA is linked to the bill yet').toMatch(/(^|\s)red-btn(\s|$)/);
      expect(classes, 'the Abha button is not blue (blue-btn) before an ABHA address is selected').not.toMatch(/(^|\s)blue-btn(\s|$)/);
      await app.screenshot('TC_ABHA_001_abha_button');
      test.info().annotations.push({ type: 'not automated', description: 'TC_ABHA_001 expected 2: the blue-btn state after an ABHA address is selected needs a real linked ABHA' });
    });
  } finally {
    await app.cleanup(async () => {
      await id.leaveSaleBill(app);
      await os.home(app);
    });
  }
  expect(saves, 'Nothing is saved (no save request was sent)').toEqual([]);
});
