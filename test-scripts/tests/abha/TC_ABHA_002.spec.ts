// TC_ABHA_002: Chemist company with 4426 blank: open sale bill, patient master, add patient   (P2)
// Source: test-cases/library/abha.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: the sheet allows "a second chemist company" whose field 4426 is blank. This script uses QA GST Chemist (the
// GST twin of the Chemist trade company, backend/framework/qa_company.py) and only READS its Control Room field 4426
// 'Abha Id for pharmacy store': the precondition fails when it is filled. The field is never cleared or restored
// (it is a free-text box lib/controlRoom cannot set back safely, see tests/sales/TC_CHEM_203).
// QUESTION: is QA GST Chemist's field 4426 blank (and is it business type 5)? If not, a second chemist QA company with
// 4426 blank is needed.
// Setting: 'Patient Master = Yes' (ensureSetting, as tests/masters/TC_CHEM_079; the fixture puts it back).
// Precondition 4 (a patient exists) is not needed by any check: only the grid headers and the Add Patient window are read.
// Screens: route /chemist/patient, F2 opens Add Patient (tests/masters/TC_CHEM_080).
// Test data: none. Every POST whose URL says 'save' is recorded to prove nothing is saved.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as id from '../../lib/invoiceDesign';
import * as cr from '../../lib/controlRoom';
import { errText } from '../../lib/errors';

const CO = 'QA GST Chemist';
const ABHA_BTN = 'xpath=//*[starts-with(@id,"btnAbha")]';
const MODAL = '(//ngb-modal-window)[last()]';
const MOBILE = `xpath=(${MODAL}//*[self::label or self::span or self::div][normalize-space(text())="Mobile No" or normalize-space(text())="Mobile No."]/following::input[1])[1]`;

async function abhaId(app: App): Promise<string> {
  try {
    return String((await cr.readSetting(app.page, 'Abha Id for pharmacy store')).value ?? '');
  } catch (e) {
    await app.note(`Control Room 'Abha Id for pharmacy store' could not be read: ${errText(e).split('\n')[0]}`);
    throw e;   // a blank value must be READ as blank, not assumed
  }
}

function watchSaves(page: Page): string[] {
  const saves: string[] = [];
  page.on('request', (r) => {
    const url = r.url();
    if (r.method() === 'POST' && /save/i.test(url) && !/temp|hold|autosave/i.test(url)) saves.push(url.split('?')[0]);
  });
  return saves;
}

async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill > Create (F2)' });
  await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close Select Party' });
  await app.sleep(3);
}

test('Chemist company with 4426 blank: open sale bill, patient master, add patient',
  { tag: ['@TC_ABHA_002', '@p2', '@abha', '@patient'] }, async ({ app }) => {
  app.meta({ id: 'TC_ABHA_002', createsData: false });
  const page = app.page;
  let saves: string[] = [];

  try {
    await test.step('1. Log in and select the Chemist company whose field 4426 is blank', async () => {
      await app.useCompany(CO);
      const v = await abhaId(app);
      await app.note(`${CO} Control Room 'Abha Id for pharmacy store' = "${v}"`);
      expect(v.trim(), `precondition: ${CO}'s field 4426 'Abha Id for pharmacy store' is blank`).toBe('');
      await app.ensureSetting('Patient Master = Yes');
      saves = watchSaves(page);
    });

    await test.step('2. Open Sale > Bill > Create (F2): a new sale bill opens', async () => {
      await newBill(app);
      await app.assertVisible('[formcontrolname="PatientName"]', { note: 'the chemist sale bill is open (Patient box)' });
    });

    await test.step('3. Look at the button bar of the bill for an "Abha" button', async () => {
      await expect(page.locator(ABHA_BTN), 'Sale bill: no "Abha" button (no element btnAbha<tabId>)').toHaveCount(0);
      await app.screenshot('TC_ABHA_002_bill');
    });

    await test.step('4. Press Esc to close the bill without saving', async () => {
      await id.leaveSaleBill(app);
      await os.home(app);
    });

    await test.step('5. Open Master > Patient (route /chemist/patient)', async () => {
      await app.goto('/chemist/patient', { note: 'Master > Patient' });
      await app.sleep(4);
      await app.assertVisible('.ag-header-cell >> nth=0', { note: 'the patient grid is shown' });
    });

    await test.step('6. Look at the column headers of the patient grid for "Abha Status"', async () => {
      const heads = (await page.locator('.ag-header-cell').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
      await app.note(`patient grid columns: ${JSON.stringify(heads)}`);
      expect(heads.length, 'the grid headers were read').toBeGreaterThan(0);
      expect(heads.filter((h) => /abha\s*status/i.test(h)), 'Patient grid: no "Abha Status" column').toEqual([]);
    });

    await test.step('7. Press F2 to open the Add Patient window', async () => {
      await app.click('xpath=(//div[@role="gridcell"] | //div[contains(@class,"ag-body")])[1]', { note: 'Click in the grid' });
      await app.press('F2', { note: 'F2: Add Patient' });
      await app.sleep(2);
      await app.assertVisible(MOBILE, { note: 'the Add Patient window is open (Mobile No.)' });
    });

    await test.step('8. Look for the rows "Govt Abha Id" and "Govt Abha Address" and for the button "Save & Check Abha Id"', async () => {
      const win = page.locator('ngb-modal-window').last();
      await app.screenshot('TC_ABHA_002_add_patient');
      await expect(win.getByText(/Govt\.?\s*Abha\s*Id/i), 'Add Patient: no "Govt Abha Id" row').toHaveCount(0);
      await expect(win.getByText(/Govt\.?\s*Abha\s*Address/i), 'Add Patient: no "Govt Abha Address" row').toHaveCount(0);
      await expect(win.getByRole('button', { name: /Save\s*&\s*Check\s*Abha/i }), 'Add Patient: no "Save & Check Abha Id" button').toHaveCount(0);
      await expect(win.getByRole('button', { name: /^\s*Save\s*$/i }).first(), 'Add Patient: only the normal Save button').toBeVisible();
    });

    await test.step('9. Press Esc to close the window without saving', async () => {
      await app.press('Escape', { note: 'Close Add Patient without saving' });
      await app.sleep(1.5);
      // a "close without saving?" question is answered Yes; a question that offers to SAVE is never answered Yes
      const ask = ((await page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
      if (await page.locator('ngb-modal-window #btnYes >> visible=true').count()) {
        expect(ask, 'the question on Esc is about leaving, not saving').not.toMatch(/do you want to save|save changes/i);
        await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: `leave without saving: "${ask.slice(0, 80)}"` });
      }
      await expect(page.locator(MOBILE), 'the Add Patient window is closed').toHaveCount(0, { timeout: 10000 });
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
  expect(saves, 'Nothing is saved (no bill, no patient: no save request was sent)').toEqual([]);
});
