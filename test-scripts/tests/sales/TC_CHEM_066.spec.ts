// TC_CHEM_066: Ask patient start and save = Save: patient window opens when saving the bill   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run), which scanned the barcode 21110003 of another case's batch and used CASH Patient.
// Test data the script makes itself (fresh names each run): a supplier QA_Sup_C066_<time>, a batch item QA_It_C066_<time>
// with batch K<hhmmss> (5 pcs; the sheet's QA_BATCH_ITEM) and a new patient QA_Pat_C066_<time> with a new 10-digit mobile
// (the sheet's QA_PAT_A; made in the patient part: mobile -> 'Create Patient' -> Name -> F10).
// Data note: the doctor (the sheet's QA_DOC_A) is the first doctor of the company's Doctor list: the sheet gives no way to
// create a doctor, so the test takes one from the master and checks that same doctor is on the saved bill.
// Expected (sheet): patient / doctor are not asked at the start; the window appears only at save time; after filling it
// the bill is saved with that patient and doctor.
// Setting: 'Ask patient start and save ?' = Save (QA Chemist baseline Save; ensured, put back by the fixture).
// Party: the Cash ledger (QA Chemist opens the bill on it: 'Ask Party in Retail Billing' = Don't Ask).
// Destructive: creates an item, a supplier, a purchase bill, a patient and one cash sale bill (1 pc) in QA Chemist; the
// sale bill stays (deletion is off in the QA Chemist baseline).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CHEMIST = 'QA Chemist';
const PARTY_BOX = '[formcontrolname="ledgerName"]';
// the patient part may be a window of its own at save time: the last visible box of each kind is used
// QUESTION: the save-time patient / doctor window was not traced in code (sheet: UNVERIFIED); its boxes are assumed to be
// the same PatientName / patientMobileNo / DoctorName controls as the bill header
const PATIENT = '[formcontrolname="PatientName"] >> visible=true >> nth=-1';
const MOBILE = '[formcontrolname="patientMobileNo"] >> visible=true >> nth=-1';
const DOCTOR = '[formcontrolname="DoctorName"] >> visible=true >> nth=-1';
const MOP = 'This is the total amount you need to collect';

test('Ask patient start and save = Save: patient window opens when saving the bill',
  { tag: ['@TC_CHEM_066', '@p2', '@sales', '@patient'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_066', createsData: true });
  const t = os.freshName('x').slice(-6);
  const item = os.freshName('QA_It_C066');
  const supplier = os.freshName('QA_Sup_C066');
  const patient = os.freshName('QA_Pat_C066');
  const mobile = `9${Date.now().toString().slice(-9)}`;
  const K = `K${t}`;
  let doctor = '';

  await test.step('1. Log in and open company QA Chemist', async () => {
    await app.useCompany(CHEMIST);
    await app.ensureSetting('Ask patient start and save ? = Save');
    await td.ensureItem(app, item);
    await td.buyBatch(app, { item, batch: K, mmyy: '1228', qty: 5, supplier });
  });

  await test.step('2. Open Sale > Bill and click Create (a new sale bill opens)', async () => {
    await newBill(app);
  });

  await test.step('3. Pick the Cash ledger; the cursor moves on to the item grid', async () => {
    await cashParty(app);
    await app.press('Enter', { target: PARTY_BOX, note: 'Enter on the Cash party' });
    await app.sleep(2);
    if (await os.seen(app, 'Select Party')) { await cashParty(app); await app.sleep(2); }
    const f = await focusInfo(app);
    await app.note(`Cursor after the cash party: ${JSON.stringify(f)}`);
    expect(`${f.id} ${f.fcn} ${f.modal}`, 'patient / doctor are not asked at the start').not.toMatch(/ptmobile|patientMobileNo|ptname|PatientName|patient/i);
  });

  await test.step('4. Enter the item, batch, Qty 1', async () => {
    await itemLine(app, 0, item, K, 1);
  });

  await test.step('5. Click Save (F10 / End)', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 Save' });
    await app.sleep(3);
    if (!(await patientAsked(app))) { await app.press('F10', { note: 'F10 again (a Bill Details window may come first)' }); await app.sleep(3); }
    await app.screenshot('TC_CHEM_066_save_time');
    expect(await patientAsked(app), 'the patient / doctor window appears at save time').toBe(true);
    expect(await toasts(), 'the bill is not saved before the patient part').not.toMatch(/saved successfully/i);
    expect(await os.seen(app, MOP), 'Mode Of Payment does not come before the patient part').toBe(false);
  });

  await test.step('6. In the patient / doctor window enter the patient (QA_PAT_A) and a doctor (QA_DOC_A)', async () => {
    await newPatient(app, mobile, patient);
    doctor = (await app.readValue(DOCTOR, 'doctor', { note: 'Doctor after the patient' })).trim();
    if (!doctor) {
      await app.click(DOCTOR, { note: 'Doctor Name' });
      await app.press('Space', { target: DOCTOR, note: 'Open the doctor list' });
      // QUESTION: the doctor list title is assumed 'Doctor List' (the patient list is 'PATIENT LIST', TC_038)
      await app.waitText('Doctor List');
      await app.sleep(2);
      await app.press('Enter', { note: 'Take the first doctor of the list' });
      await app.sleep(2);
      doctor = (await app.readValue(DOCTOR, 'doctor', { note: 'Doctor' })).trim();
    }
    expect(doctor, 'a doctor is on the bill').toBeTruthy();
  });

  await test.step('7. Confirm / Save the window', async () => {
    await app.pressUntil('F10', MOP, { note: 'F10: confirm the patient window, go on to Mode Of Payment' });
    await app.assertValue(PATIENT, patient, { note: `the bill carries patient ${patient}` });
    await app.assertValue(DOCTOR, doctor, { note: `the bill carries doctor ${doctor}` });
    await app.clickText('SAVE', { insideModal: true, note: 'Mode Of Payment: SAVE' });
    await app.waitText('Sale Bill saved successfully');
    await os.saleBillList(app);
    await app.assertVisible(`xpath=//div[@role="row"]//div[@col-id="PatientName" and normalize-space()="${patient}"]`,
      { note: `the saved bill is listed with patient ${patient}` });
    await os.home(app);
  });
});

/** Where the cursor is and which windows are open. */
async function focusInfo(app: App): Promise<{ id: string; fcn: string; inGrid: boolean; modal: string }> {
  return app.page.evaluate(() => {
    const e = document.activeElement as HTMLElement | null;
    const modal = [...document.querySelectorAll('ngb-modal-window')].filter((m) => m.getClientRects().length)
      .map((m) => ((m as HTMLElement).innerText || '').replace(/\s+/g, ' ').slice(0, 80)).join(' | ');
    return { id: e?.id || '', fcn: e?.getAttribute('formcontrolname') || '', inGrid: !!e?.closest('.ag-root, ag-grid-angular'), modal };
  });
}

/** Is the patient part asked now (a window about the patient, or the cursor in a patient box)? */
async function patientAsked(app: App): Promise<boolean> {
  const f = await focusInfo(app);
  return /patient/i.test(f.modal) || /ptmobile|patientMobileNo|ptname|PatientName/i.test(`${f.id} ${f.fcn}`);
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
