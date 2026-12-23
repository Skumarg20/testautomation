// TC_CHEM_080: Create a patient linked to a ledger with Manage Outstanding on   (P2; QA Chemist)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Screen: route /chemist/patient; F2 on the list opens the add-patient window; Mobile No., Name, Save -> 'Record Saved
// Successfully' (ai-projects e2e/pages/abha/patient_master.py, notifications_export/patient_form.py). The add form's
// Gender / Age / Ledger / Manage Outstanding boxes have no known ids: they are found by their label text (UNVERIFIED).
// Test data the script makes itself: ledger QA_PARTY_<ddHHmmss> (Sundry Debtors, Station Others; the sheet's QA_PARTY)
// and patient QA_PAT_B_<ddHHmmss> with a fresh mobile 9<run time> (the sheet's 9000000003 would clash on a second run: the
// app looks patients up by mobile). Both stay in the company (no patient delete is known).
// Setting: Control Room 'Patient Master' = Yes (ensureSetting).
// Destructive: creates one ledger and one patient.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const MODAL = '(//ngb-modal-window)[last()]';
/** The input / select after the label `text` in the add-patient window. */
const byLabel = (text: string, tag = 'input') =>
  `xpath=(${MODAL}//*[self::label or self::span or self::div][normalize-space(text())="${text}" or normalize-space(text())="${text}." or normalize-space(text())="${text} *"]/following::${tag}[1])[1]`;
const MOBILE = byLabel('Mobile No');
const NAME = byLabel('Name');
const AGE = byLabel('Age');
const LEDGER = byLabel('Ledger');
const MANAGE_OS = `xpath=(${MODAL}//*[normalize-space(text())="Manage Outstanding"]/following::input[@type="checkbox"][1] | ${MODAL}//*[normalize-space(text())="Manage Outstanding"]/preceding::input[@type="checkbox"][1])[1]`;
const LIST_SEARCH = 'xpath=(//input[starts-with(@placeholder,"Search")][not(ancestor::ngb-modal-window)][not(@id="controlRoomSearchField")])[1]';
const patRow = (name: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${name}"]]`;

async function patientList(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/chemist/patient', { note: 'Master > Other Master > Patient' });
  await app.sleep(4);
}

/** Text of the column headed `header` in the row of `name`. */
async function cell(app: App, name: string, header: RegExp): Promise<string> {
  return app.page.evaluate(([n, src]) => {
    const re = new RegExp(src, 'i');
    const head = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((x) => re.test(((x as HTMLElement).innerText || '').trim()));
    if (!head) return '(no such column)';
    const row = [...document.querySelectorAll('[role=row][row-index]')].find((r) => [...r.querySelectorAll('[col-id]')]
      .some((c) => ((c as HTMLElement).innerText || '').trim() === n));
    const c = [...document.querySelectorAll(`[role=row][row-index="${row?.getAttribute('row-index')}"] [col-id="${head.getAttribute('col-id')}"]`)].pop() as HTMLElement | undefined;
    return c ? (c.innerText || '').trim() : '';
  }, [name, header.source] as [string, string]).catch(() => '');
}

test('Create a patient linked to a ledger with Manage Outstanding on',
  { tag: ['@TC_CHEM_080', '@p2', '@masters', '@patient'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_080', createsData: true });
  const party = os.freshName('QA_PARTY');
  const patient = os.freshName('QA_PAT_B');
  const mobile = `9${String(Date.now()).slice(-9)}`;

  try {
    await test.step(`Precondition: ledger ${party} exists (made here); patient ${patient} does not`, async () => {
      await app.useCompany('QA Chemist');
      await app.ensureSetting('Patient Master = Yes');
      await os.home(app);
      await app.press('Alt+l', { note: 'Ledger list (Alt+L)' });
      await app.waitText('Ledger Master');
      await app.sleep(3);
      await app.press('F2', { note: 'Create Party' });
      await app.waitText('Create Party');
      await app.sleep(2);
      await app.fill('#txtlegername', party, { note: `Name ${party}` });
      await app.click('#ddlstation');
      await app.fill('#ddlstation', 'Oth');
      await app.sleep(2);
      await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
      await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile: a 10-digit test number' });
      await app.press('F10', { note: 'Save' });
      await app.waitText('Record Saved Successfully');
      await app.sleep(2);
      await os.home(app);
    });

    await test.step('1. Open Master > Other Master > Patient', async () => {
      await patientList(app);
    });

    await test.step('2. Click in the grid and press F2 (the add-patient window opens)', async () => {
      await app.click('xpath=(//div[@role="gridcell"] | //div[contains(@class,"ag-body")])[1]', { note: 'Click in the grid' });
      await app.press('F2', { note: 'F2: add patient' });
      await app.sleep(2);
      await app.assertVisible(MOBILE, { note: 'the add-patient window is open (Mobile No.)' });
    });

    await test.step('3-6. Mobile No.: 9000000003; Name: QA_PAT_B; Gender: Male; Age: 40', async () => {
      await app.fill(MOBILE, mobile, { insideModal: true, note: `Mobile No. ${mobile} (fresh; sheet 9000000003)` });
      await app.press('Tab', { target: MOBILE });
      await app.sleep(1.5);
      await app.fill(NAME, patient, { insideModal: true, note: `Name ${patient}` });
      const genderSel = byLabel('Gender', 'select');
      const isSelect = !app.failed && await app.page.locator(genderSel).first().isVisible().catch(() => false);
      if (isSelect) await app.select(genderSel, 'Male', { insideModal: true, note: 'Gender Male' });
      else await app.click(`xpath=(${MODAL}//*[normalize-space(text())="Gender"]/following::*[self::label or self::span or self::option or self::button][normalize-space()="Male"])[1]`, { insideModal: true, note: 'Gender Male' });
      await app.fill(AGE, '40', { insideModal: true, note: 'Age 40' });
    });

    await test.step('7. Ledger: pick QA_PARTY', async () => {
      await app.click(LEDGER, { insideModal: true });
      await app.fill(LEDGER, party, { insideModal: true, note: `Ledger ${party}` });
      await app.sleep(2);
      await app.click(`xpath=(//*[self::li or self::button or @role="option" or @role="gridcell" or contains(@class,"ng-option")][normalize-space()="${party}"])[last()]`, { note: `pick ${party}` });
      await app.sleep(1);
    });

    await test.step('8. Turn Manage Outstanding on', async () => {
      const on = !app.failed && await app.page.locator(MANAGE_OS).first().isChecked().catch(() => false);
      if (!on) await app.click(MANAGE_OS, { insideModal: true, note: 'Manage Outstanding on' });
      const now = !app.failed && await app.page.locator(MANAGE_OS).first().isChecked().catch(() => false);
      if (!app.failed) expect(now, 'Manage Outstanding is on').toBe(true);
    });

    await test.step('9. Click Save', async () => {
      await app.click(`xpath=${MODAL}//button[contains(normalize-space(.),"Save")]`, { insideModal: true, note: 'Save' });
      await app.waitText('Record Saved Successfully', { note: "'Record Saved Successfully'" });
      await app.sleep(2);
    });

    await test.step('10. Search QA_PAT_B and open it', async () => {
      await patientList(app);
      await app.fill(LIST_SEARCH, patient, { note: `Search ${patient}` });
      await app.sleep(3);
      const n = await app.page.locator(`xpath=${patRow(patient)}`).count();
      const mob = await cell(app, patient, /^Mobile/);
      const gender = await cell(app, patient, /^Gender/);
      const age = await cell(app, patient, /^Age/);
      await app.note(`row: mobile ${mob}, gender ${gender}, age ${age}`);
      await app.screenshot('TC_CHEM_080_list');
      if (!app.failed) {
        expect(n, `${patient} is listed`).toBe(1);
        expect(mob, `Mobile ${mobile}`).toBe(mobile);
        expect(gender, 'Gender Male').toMatch(/^\s*male\s*$/i);
        expect(os.num(age), 'Age 40').toBe(40);
      }
      await app.dblclick(`xpath=${patRow(patient)}//div[@col-id][normalize-space()="${patient}"]`, { note: `open ${patient}` });
      await app.sleep(2);
      await app.click(`xpath=(${patRow(patient)}//*[starts-with(@id,"Grideditbtn") or contains(translate(@title,"EDIT","edit"),"edit")])[1]`,
        { optional: true, unlessText: 'Manage Outstanding', note: 'Edit (when the double click did not open it)' });
      await app.sleep(2);
      const ledger = (await app.readValue(LEDGER, 'ledger')).trim();
      const os_on = !app.failed && await app.page.locator(MANAGE_OS).first().isChecked().catch(() => false);
      await app.screenshot('TC_CHEM_080_reopen');
      if (!app.failed) {
        expect(ledger, `reopening shows Ledger ${party}`).toBe(party);
        expect(os_on, 'reopening shows Manage Outstanding on').toBe(true);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await app.press('Escape', { optional: true });
      await app.sleep(1);
      await app.click('#btnYes', { optional: true, insideModal: true });
      await os.home(app);
    });
  }
});
