// TC_CHEM_069: Patient picked on a bill fills the doctor last used for that patient   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data the script makes itself (fresh names each run): a supplier QA_Sup_C069_<time>, a batch item QA_It_C069_<time>
// with batch K<hhmmss> (5 pcs), a new patient QA_Pat_C069_<time> with a new 10-digit mobile (the sheet's QA_PAT_A), and
// the precondition bill: a cash bill of 1 pc for that patient with a doctor D (the sheet's QA_DOC_A).
// Data note: the sheet gives no way to create a doctor; D is taken from the company's Doctor list, choosing one that is
// NOT the doctor the app fills by itself for a new patient, so the check below proves the patient brings D back.
// Expected (sheet): doctor D is suggested in Doctor Name when the patient is picked (record whether it comes from the last
// bill or from the Patient master - see QUESTION).
// Party: the Cash ledger (QA Chemist opens the bill on it: 'Ask Party in Retail Billing' = Don't Ask).
// Destructive: creates an item, a supplier, a purchase bill, a patient and one cash sale bill (1 pc) in QA Chemist; the
// sale bill stays (deletion is off in the QA Chemist baseline). The bill of steps 2-6 is not saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CHEMIST = 'QA Chemist';
const PARTY_BOX = '[formcontrolname="ledgerName"]';
const PATIENT = '[formcontrolname="PatientName"]';
const DOCTOR = '[formcontrolname="DoctorName"]';
const MOBILE = '[formcontrolname="patientMobileNo"]';
const MOP = 'This is the total amount you need to collect';

test('Patient picked on a bill fills the doctor last used for that patient',
  { tag: ['@TC_CHEM_069', '@p3', '@sales', '@patient'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_069', createsData: true });
  const t = os.freshName('x').slice(-6);
  const item = os.freshName('QA_It_C069');
  const supplier = os.freshName('QA_Sup_C069');
  const patient = os.freshName('QA_Pat_C069');
  const mobile = `9${Date.now().toString().slice(-9)}`;
  const K = `K${t}`;
  let doctor = '';

  await test.step('1. Log in and open company QA Chemist', async () => {
    await app.useCompany(CHEMIST);
    await td.ensureItem(app, item);
    await td.buyBatch(app, { item, batch: K, mmyy: '1228', qty: 5, supplier });
  });

  await test.step('Precondition: the patient billed earlier with a doctor (a cash bill of this run)', async () => {
    await newBill(app);
    await cashParty(app);
    await newPatient(app, mobile, patient);
    const auto = (await app.readValue(DOCTOR, 'autoDoctor', { note: 'Doctor the app filled for the new patient' })).trim();
    doctor = await pickDoctorOtherThan(app, auto);
    await itemLine(app, 0, item, K, 1);
    await app.pressUntil('F10', MOP, { note: 'F10 Save' });
    await app.assertValue(DOCTOR, doctor, { note: `the bill carries doctor ${doctor}` });
    await app.clickText('SAVE', { insideModal: true, note: 'Mode Of Payment: SAVE' });
    await app.waitText('Sale Bill saved successfully');
    await os.home(app);
  });

  await test.step('2. Open Sale > Bill and click Create (a new sale bill opens)', async () => {
    await newBill(app);
  });

  await test.step('3. Pick the Cash ledger', async () => {
    await cashParty(app);
  });

  await test.step('4. In the patient field pick the patient (by Patient ID / list)', async () => {
    await app.click(PATIENT, { note: 'Patient Name' });
    await app.press('Space', { target: PATIENT, note: 'Open the patient list' });
    await app.waitText('PATIENT LIST');
    await app.sleep(2);
    await app.clickText(patient, { insideModal: true, note: `Pick ${patient}` });   // searched in the list when not shown
    await app.sleep(2);
    await app.assertValue(PATIENT, patient, { note: `Patient ${patient} on the bill` });
  });

  await test.step('5. Look at the Doctor Name field', async () => {
    await app.screenshot('TC_CHEM_069_doctor');
    // QUESTION: the sheet asks to record whether the doctor comes from the last bill or from the Patient master (the KB
    // only knows MBC-18608: Doctor Name filled from the Patient Master when picked by Patient ID); only the value is checked
    await app.assertValue(DOCTOR, doctor, { note: `Doctor ${doctor} (used on the patient's last bill) is suggested` });
  });

  await test.step('6. Press Esc and discard', async () => {
    await os.home(app);
  });
});

/** Doctor list (Space on Doctor Name): take the first doctor that is not `not`; returns its name. */
async function pickDoctorOtherThan(app: App, not: string): Promise<string> {
  await app.click(DOCTOR, { note: 'Doctor Name' });
  await app.press('Space', { target: DOCTOR, note: 'Open the doctor list' });
  // QUESTION: the doctor list title is assumed 'Doctor List' (the patient list is 'PATIENT LIST', TC_038)
  await app.waitText('Doctor List');
  await app.sleep(2);
  const names = await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    if (!m) return [] as string[];
    return [...m.querySelectorAll('.ag-center-cols-container [role=row]')]
      .map((r) => ((r.querySelector('[col-id]') as HTMLElement | null)?.innerText || '').trim()).filter(Boolean);
  });
  const pick = names.find((n) => n.toLowerCase() !== not.toLowerCase()) || '';
  await app.note(`Doctor list: ${JSON.stringify(names.slice(0, 10))}; taking ${pick || '(none)'}`);
  expect(pick, 'the Doctor list has a doctor other than the one filled by itself').toBeTruthy();
  await app.click(`xpath=(//ngb-modal-window//div[@role="gridcell"][normalize-space()="${pick}"])[1]`, { insideModal: true, note: `Doctor ${pick}` });
  await app.press('Enter', { note: `Take doctor ${pick}` });
  await app.sleep(2);
  await app.assertValue(DOCTOR, pick, { note: `Doctor ${pick} on the bill` });
  return pick;
}

// ------------------------------------------------------------------------------------------------ local steps

/** Sale > Bill > Create (Alt+N): the new bill is open. */
async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
  await app.waitText('Party Name');
  await app.sleep(3);
}

/** The Cash ledger as party: QA Chemist starts the bill on it ('Ask Party in Retail Billing' = Don't Ask); otherwise
 *  Enter on Date / Space on the Party box opens 'Select Party', where the Cash ledger is searched and taken. */
async function cashParty(app: App): Promise<string> {
  const party = async () => (await app.page.locator(`${PARTY_BOX}:visible`).first().inputValue().catch(() => '')).trim();
  if (!(await party()) && !(await os.seen(app, 'Select Party'))) {
    await app.press('Enter', { note: 'Enter on Date' });
    await app.sleep(2.5);
  }
  if (!(await party()) && !(await os.seen(app, 'Select Party'))) {
    await app.click(PARTY_BOX, { note: 'Party box' });
    await app.press('Space', { target: PARTY_BOX, note: 'Open Select Party' });
    await app.waitText('Select Party');
  }
  if (await os.seen(app, 'Select Party')) {
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'Cash', { insideModal: true, note: 'Search Cash' });
    await app.sleep(2.5);
    await app.click('xpath=(//ngb-modal-window//div[@role="gridcell"][starts-with(normalize-space(),"Cash")])[1]', { insideModal: true, note: 'The Cash ledger' });
    await app.press('Enter', { note: 'Take the Cash ledger' });
    await app.sleep(2.5);
  }
  const p = await app.readValue(PARTY_BOX, 'party', { note: 'Party' });
  expect(p, 'the party is the Cash ledger').toMatch(/cash/i);
  return p;
}

/** Line `row`: Product -> Select Item -> the item -> batch window -> the batch -> Qty, Enter. */
async function itemLine(app: App, row: number, item: string, batch: string, qty: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { note: `Product cell of row ${row + 1}` });
  await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName"][normalize-space()="${batch}"]`, { insideModal: true, note: `Batch ${batch}` });
  await app.sleep(1);
  await app.press('Enter', { note: `Take batch ${batch}` });
  await app.sleep(1.5);
  await app.assertVisible(`xpath=(//div[@row-index="${row}"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`, { note: `Line ${row + 1} is batch ${batch}` });
  const box = (await app.page.locator(`#txt-unitToEnteredValue-${row}:visible`).count()) ? `#txt-unitToEnteredValue-${row}` : `#txt-quantity-${row}`;
  await app.press('Control+a', { target: box });
  await app.fill(box, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.5);
  await app.press('Enter', { target: `#txt-salePurchaseRate-${row}`, optional: true, note: 'Keep the rate' });
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true, note: "'Update Change Rate': Don't Store (when asked)" });
}

/** Patient mobile box: a new number -> 'Create Patient' -> Name -> F10 (as the Create Customer window of TC_GRBI_046);
 *  the bill then shows the new patient. */
async function newPatient(app: App, mobile: string, name: string): Promise<void> {
  await app.click(MOBILE, { note: 'Patient mobile' });
  await app.fill(MOBILE, mobile, { note: `Mobile ${mobile}` });
  await app.press('Enter', { target: MOBILE });
  await app.waitText('Create Patient');
  await app.sleep(1.5);
  await app.fill('#txtName', name, { insideModal: true, note: `Patient Name ${name}` });
  await app.press('F10', { target: '#txtName', note: 'Save the patient' });
  await app.sleep(3);
  await app.assertValue(PATIENT, name, { note: `Patient ${name} is on the bill` });
}

/** F10 (Bill Details / Patient / Bill Discount windows first) until Mode Of Payment; SAVE; the app says it is saved. */
async function saveBill(app: App): Promise<void> {
  await app.pressUntil('F10', MOP, { note: 'F10 Save' });
  await app.clickText('SAVE', { insideModal: true, note: 'Mode Of Payment: SAVE' });
  await app.waitText('Sale Bill saved successfully');
}
