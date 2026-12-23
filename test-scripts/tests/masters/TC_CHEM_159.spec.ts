// TC_CHEM_159: Delete a prescription from the prescription list   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Company: QA Chemist (business type 5); 'Prescription Master' = Yes is only read (app.assertSetting).
// Test data the script makes itself (fresh names, in place of TC_CHEM_083's prescription - no case depends on another):
// patient QA_PAT_B_159_<t>, doctor QA_DOC_A_159_<t>, item QA_Itm159_<t> and one prescription (Pres. Date today, Pres. for
// Days 1), made with the steps of masters/TC_CHEM_083 (run live 11-Dec-2026).
// Data notes: the list search uses the search-by drop-down #txtsearchdrp (prescription.list.component.html) set to Patient
// when it offers it, then the list's search box. CRM > Prescription Reminder is opened through the side menu search
// (route /report/crm/prescription/:type). TODO live: both.
// QUESTION: backend/knowledge/e2e_specs/crm-module.md saw no Prescription Reminder in the CRM menu of the companies it
//   crawled, and which prescriptions the reminder lists (due date window) is not documented. So that "no longer appears"
//   proves something, the test first checks the new prescription IS in the reminder before the delete; if it is not, the
//   test fails there (reminder rule to be confirmed).
// Destructive: creates a patient, a doctor, an item and a prescription; the prescription is deleted by the case itself.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CO = 'QA Chemist';
const M = 'ngb-modal-window';
const LIST_ROWS = `() => [...document.querySelectorAll('[role=row][row-index]')].filter(r => r.getClientRects().length)
  .map(r => (r.innerText || '').split(/\\s+/).filter(Boolean).join(' ')).filter(Boolean).join(' || ')`;
const HIGHLIGHTED_ROW = `() => [...document.querySelectorAll('ngb-modal-window .ag-row-selected')]
  .map(r => (r.innerText || '').split(/\\s+/).filter(Boolean).join(' ')).filter(Boolean).join(' || ')`;
const presRow = (patient: string) => `xpath=//div[@role="row"][contains(normalize-space(.),"${patient}")][not(contains(@class,"ag-header"))]`;

async function waitFor(app: App, read: string, name: string, ms: number): Promise<string> {
  let got = '';
  for (const t0 = Date.now(); !app.failed && Date.now() - t0 < ms;) {
    got = String(await app.page.evaluate(read));
    if (got.includes(name)) break;
    await app.page.waitForTimeout(500);
  }
  return got;
}

/** Create `name` on the master list at `url` (Create/F2, F10) - masters/TC_CHEM_083 ensureMaster. */
async function createOnMaster(app: App, url: string, createTitle: string, fill: () => Promise<void>): Promise<void> {
  await app.goto(url);
  await app.sleep(4);
  await app.press('F2');
  await app.waitText(createTitle);
  await app.sleep(2);
  await fill();
  await app.press('F10');
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: createTitle });
  await app.click('#btnYes', { optional: true, insideModal: true, timeoutMs: 3000 });
  await app.sleep(1.5);
}

/** PATIENT LIST / DOCTOR LIST: typing a name highlights its row; Enter only when it is the right one (TC_CHEM_083). */
async function pickFromList(app: App, name: string): Promise<void> {
  await app.click('#SearchBox', { insideModal: true });
  await app.press('Control+a');
  for (const ch of name) await app.press(ch);
  await waitFor(app, HIGHLIGHTED_ROW, name, 12000);
  await app.assertVisible(`xpath=//${M}//div[contains(@class,"ag-row-selected")][contains(normalize-space(.),"${name}")]`);
  await app.press('Enter');
  await app.page.waitForTimeout(2500);
}

/** Prescription > Create: Pres. for Days `days`, patient, doctor, one item line (Dose 1, Qty 1, Unit, *Days Yes), Save. */
async function createPrescription(app: App, days: number, patient: string, doctor: string, item: string): Promise<void> {
  await app.goto('/chemist/prescription');
  await app.waitText('Prescription List');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Prescription Master');
  await app.sleep(3);
  await app.fill('#txtPresForDay', String(days), { note: `Pres. for Days ${days} (Pres. Date today)` });
  await app.click('button#txtPatientCode');
  await app.waitText('PATIENT LIST');
  await app.sleep(1.5);
  await pickFromList(app, patient);
  await app.assertValue('#txtPatientName', patient);
  if (!app.failed && !(await app.page.getByText('DOCTOR LIST').first().isVisible().catch(() => false))) await app.click('button#txtdoctorCode');
  await app.waitText('DOCTOR LIST');
  await app.sleep(1.5);
  await pickFromList(app, doctor);
  await app.assertValue('#txtDoctorName', doctor);
  if (!app.failed) await app.page.locator('#txtisMore').focus();
  await app.press('Enter');
  await app.page.waitForTimeout(1500);
  await app.assertVisible('#txt-itemLinkID-0:focus');
  await app.press('Space');
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('#searchItems', item, { insideModal: true });
  await app.page.waitForTimeout(3000);
  await app.press('Enter');
  await app.page.waitForTimeout(2500);
  await app.assertVisible(`xpath=//div[@role="row"][@row-index="0"]//div[@col-id="itemLinkID"][contains(normalize-space(),"${item}")]`);
  await app.assertVisible('#txt-Dose-0:focus');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-Quantity-0:focus');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#drpunit-UnitLinkid-0:focus');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.select('#drp-Yesno-0', 'Yes');
  await app.page.waitForTimeout(1000);
  await app.click('#btn-Save');
  await app.sleep(3);
  await app.goto('/chemist/prescription');
  await app.waitText('Prescription List');
  await app.sleep(3);
  await app.assertVisible(presRow(patient), { note: `prescription of ${patient} is saved and listed` });
}

async function deletePrescription(app: App, patient: string): Promise<void> {
  await app.goto('/chemist/prescription');
  await app.sleep(3);
  await app.click(presRow(patient), { optional: true, timeoutMs: 4000 });
  await app.click(`${presRow(patient)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, timeoutMs: 4000 });
  await app.waitText('Are you sure you want to delete the selected Record?', { optional: true, timeoutMs: 6000 });
  await app.click('#btnYes', { optional: true, insideModal: true, timeoutMs: 3000 });
  await app.sleep(3);
}

/** CRM > Prescription Reminder (side menu search); returns the text of its rows. */
async function reminderRows(app: App): Promise<string> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Prescription Reminder', { insideModal: true, note: 'Menu search: Prescription Reminder' });
  await app.sleep(2);
  await app.click('xpath=(//p[contains(normalize-space(),"Prescription Reminder")])[1]', { insideModal: true, note: 'CRM > Prescription Reminder' });
  await app.waitText('Prescription Reminder');
  await app.sleep(4);
  const rows = String(await app.page.evaluate(LIST_ROWS));
  await app.note(`Prescription Reminder rows: ${rows || '(none)'}`);
  return rows;
}

/** Prescription List: search by patient. */
async function searchByPatient(app: App, patient: string): Promise<void> {
  await app.goto('/chemist/prescription');
  await app.waitText('Prescription List');
  await app.sleep(3);
  const opt = await app.page.locator('#txtsearchdrp').first().evaluate((e) =>
    [...(e as HTMLSelectElement).options].map((o) => o.text.trim()).find((t) => /patient/i.test(t)) || '').catch(() => '');
  if (opt) await app.select('#txtsearchdrp', opt, { note: `Search by ${opt}` });
  await app.fill('#SearchBox', patient, { note: `Search ${patient}` });
  await app.sleep(3);
}

test('Delete a prescription from the prescription list',
  { tag: ['@TC_CHEM_159', '@p3', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_159', createsData: true });
  const patient = os.freshName('QA_PAT_B_159');
  const doctor = os.freshName('QA_DOC_A_159');
  const item = os.freshName('QA_Itm159');
  let deleted = false;

  try {
    await app.useCompany(CO);
    await app.assertSetting('Prescription Master = Yes', { note: 'precondition (read only)' });
    // ---- preconditions (test data): the prescription, and it is in the Prescription Reminder
    await createOnMaster(app, '/chemist/patient', 'Create Patient', async () => {
      await app.fill('#txtMobileNo', '{{mobile}}', { insideModal: true });
      await app.fill('#txtName', patient, { insideModal: true });
    });
    await createOnMaster(app, '/chemist/doctor', 'Create Doctor', async () => {
      await app.fill('#txtName', doctor, { insideModal: true });
    });
    await td.ensureItem(app, item);
    await createPrescription(app, 1, patient, doctor, item);
    const before = await reminderRows(app);
    if (!app.failed) expect(before, `the new prescription of ${patient} is in the Prescription Reminder before the delete`).toContain(patient);

    await test.step('1-2. Open Master > Other Master > Prescription; search by patient QA_PAT_B', async () => {
      await searchByPatient(app, patient);
      await app.assertVisible(presRow(patient), { note: `the prescription of ${patient} is found` });
    });

    await test.step('3. Click Delete and confirm Yes', async () => {
      await app.click(presRow(patient), { note: `Row ${patient}` });
      await app.click(`${presRow(patient)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: 'Delete' });
      await app.waitText('Are you sure you want to delete', { note: 'confirmation' });
      await app.click('#btnYes', { insideModal: true, note: 'Yes' });
      await app.sleep(3);
      deleted = true;
    });

    await test.step('4. Search again', async () => {
      await searchByPatient(app, patient);
      await app.screenshot('TC_CHEM_159_list');
      await app.assertNotVisible(presRow(patient), { note: 'prescription removed from the Prescription List' });
    });

    await test.step('5. Open CRM > Prescription Reminder and look for it', async () => {
      const after = await reminderRows(app);
      await app.screenshot('TC_CHEM_159_reminder');
      if (!app.failed) expect(after, 'it no longer appears in the Prescription Reminder').not.toContain(patient);
    });
  } finally {
    await app.cleanup(async () => {
      await app.press('Escape', { optional: true });
      await app.click('#btnYes', { optional: true, insideModal: true, timeoutMs: 3000 });
      if (!deleted) await deletePrescription(app, patient);
      await os.home(app);
    });
  }
});
