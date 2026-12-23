// TC_CHEM_086: Create a doctor from the sale bill Doctor Name field with Spacebar   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Company: QA Chemist (Chemist trade, business type 5).
// Test data the script makes itself: doctor QA_DOC_B_<time> (sheet QA_DOC_B; "does not exist" holds for a fresh name), a
// patient QA_PAT_086_<time> (Master > Other Master > Patient, as masters/TC_CHEM_083) and an item QA_Itm086_<time> with a
// stocked batch (lib/testData ensureItem + buyBatch, from a new supplier QA_Supp_086_<time>).
// Data notes: sale bill boxes as sales/TC_CHEM_194: Party [formcontrolname="ledgerName"], Patient Mob./ID
// [formcontrolname="patientMobileNo"], Doctor Name [formcontrolname="DoctorName"]; the lists are titled PATIENT LIST /
// DOCTOR LIST and the create form 'Create Doctor' (masters/TC_CHEM_083, live 11-Dec-2026). Doctor form boxes: Name #txtName
// (TC_CHEM_083), Mobile No. #txtMobileNumber (add.doctor.component.html). TODO live: the 'Create' button of the Doctor List.
// QUESTION: the sheet's mobile 9000000007 is fixed; a second run may meet the first run's doctor with the same mobile
// (the doctor is deleted at the end to avoid that).
// Destructive: saves one cash sale bill and creates a doctor and a patient in QA Chemist; the bill and the doctor are deleted
// at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CO = 'QA Chemist';
const M = 'ngb-modal-window';
const DOC_MOBILE = '9000000007';

/** Create `name` on the master list at `url` with Create/F2 (masters/TC_CHEM_083 / sales/TC_CHEM_194 steps). */
async function createOnMaster(app: App, url: string, createTitle: string, fill: () => Promise<void>): Promise<void> {
  await app.goto(url);
  await app.sleep(4);
  await app.press('F2');
  await app.waitText(createTitle);
  await app.sleep(2);
  await fill();
  await app.press('F10', { note: 'Save' });
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: createTitle });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** The row of `name` in the master list at `url` (searched in its #SearchBox). */
async function listedOnMaster(app: App, url: string, name: string): Promise<boolean> {
  await app.goto(url);
  await app.sleep(4);
  await app.fill('#SearchBox', name, { note: `Search ${name}` });
  await app.sleep(4);
  return (await app.page.locator(`xpath=//div[@role="row"][@row-index][contains(normalize-space(.),"${name}")]`).count()) > 0;
}

/** F10 walks the bill's windows (Bill Details / Patient / Bill Discount / Mode Of Payment) until the save toast. */
async function saveSaleBill(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  for (let i = 0; i < 8 && !app.failed && !/Saved Successfully/i.test(await toasts()); i++) {
    if (await os.seen(app, 'Mode Of Payment')) {
      await app.click(`xpath=//${M}//button[normalize-space()="SAVE"]`, { insideModal: true, note: 'Mode Of Payment: SAVE' });
    } else {
      await app.press('F10', { note: 'F10 / End Save' });
    }
    await app.page.waitForTimeout(2500);
  }
  return toasts();
}

test('Create a doctor from the sale bill Doctor Name field with Spacebar',
  { tag: ['@TC_CHEM_086', '@p2', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_086', createsData: true });
  const doctor = os.freshName('QA_DOC_B');
  const patient = os.freshName('QA_PAT_086');
  const item = os.freshName('QA_Itm086');
  let billNo = '';

  try {
    await test.step('1. Log in and open company QA Chemist', async () => {
      await app.useCompany(CO);
      // test data: a patient, and an item with stock (both new)
      await createOnMaster(app, '/chemist/patient', 'Create Patient', async () => {
        await app.fill('#txtMobileNo', '{{mobile}}', { insideModal: true, note: 'Patient mobile' });
        await app.fill('#txtName', patient, { insideModal: true, note: `Patient ${patient}` });
      });
      await td.ensureItem(app, item);
      await td.buyBatch(app, { item, batch: 'QA_B_086', mmyy: '1228', qty: 10, supplier: os.freshName('QA_Supp_086') });
      if (!app.failed) expect(await listedOnMaster(app, '/chemist/doctor', doctor), `doctor ${doctor} does not exist yet`).toBe(false);
    });

    await test.step('2. Open Sale > Bill and click Create (a new sale bill opens)', async () => {
      await os.home(app);
      await app.openScreen('sale_bill', { note: 'Sale > Bill > Create' });
      await app.sleep(3);
    });

    await test.step('3. Pick the Cash ledger and a patient', async () => {
      if (!app.failed && (await os.seen(app, 'Select Party'))) await os.pickParty(app, 'Cash Account');
      await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Party: Cash Account' });
      await app.click('[formcontrolname="patientMobileNo"]', { note: 'Patient Mob./ID' });
      await app.press('Space');
      await app.waitText('PATIENT LIST');
      await app.sleep(1.5);
      await app.clickText(patient, { insideModal: true, note: `Patient ${patient}` });
      await app.press('Enter', { optional: true, ifText: 'PATIENT LIST', note: 'Enter takes the patient' });
      await app.sleep(2);
      await app.assertValue('[formcontrolname="PatientName"]', patient, { note: `Patient Name = ${patient}` });
    });

    await test.step('4. Go to the Doctor Name field and press Spacebar (the Doctor List opens)', async () => {
      await app.click('[formcontrolname="DoctorName"]', { note: 'Doctor Name' });
      await app.press('Space');
      await app.waitText('DOCTOR LIST', { note: 'Spacebar opens the Doctor List' });
      await app.sleep(1.5);
    });

    await test.step('5. Click Create in the Doctor List', async () => {
      await app.click(`xpath=(//${M}[contains(.,"DOCTOR LIST")]//button[contains(normalize-space(),"Create")])[1]`, { insideModal: true, note: 'Create (Doctor List)' });
      await app.waitText('Create Doctor');
      await app.sleep(1.5);
    });

    await test.step(`6. Name: QA_DOC_B, Mobile No.: ${DOC_MOBILE}; click Save`, async () => {
      await app.fill('#txtName', doctor, { insideModal: true, note: `Name ${doctor}` });
      await app.fill('#txtMobileNumber', DOC_MOBILE, { insideModal: true, note: `Mobile No. ${DOC_MOBILE}` });
      await app.click(`xpath=(//${M}[contains(.,"Create Doctor")]//button[contains(normalize-space(),"Save")])[1]`, { insideModal: true, note: 'Save the doctor' });
      await app.sleep(3);
      await app.press('Enter', { optional: true, ifText: 'DOCTOR LIST', note: 'Take the new doctor (when the list is still open)' });
      await app.sleep(1.5);
    });

    await test.step('7. Look at the Doctor Name field of the bill', async () => {
      await app.assertValue('[formcontrolname="DoctorName"]', doctor, { note: `${doctor} is filled into Doctor Name` });
      await app.screenshot('TC_CHEM_086_doctor');
    });

    await test.step('8. Enter an item and save the bill (F10 / End)', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell of line 1' });
      await app.press('Enter', { target: '#txt-itemLinkID-0', unlessText: 'Total no of items', note: 'Product Enter: Select Item' });
      await app.waitText('Total no of items');
      await app.sleep(1.5);
      await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
      await app.sleep(2);
      await app.press('Enter', { target: 'input#searchItems', note: `Take ${item}` });
      await app.waitText('Closing Qty.', { note: 'Item Batch window' });
      await app.press('Enter', { note: 'Take the batch' });
      await app.sleep(1.5);
      await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
      await app.fill('#txt-unitToEnteredValue-0', 1, { note: 'Qty 1' });
      await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
      await app.sleep(1.5);
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")])[1]`, { note: `Line 1 is ${item}` });
      billNo = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
      const said = await saveSaleBill(app);
      if (!app.failed) expect(said, 'the bill saves').toMatch(/Sale Bill Saved Successfully/i);
      await os.home(app);
      // the saved bill keeps doctor QA_DOC_B
      await os.openBill(app, billNo);
      await app.assertValue('[formcontrolname="DoctorName"]', doctor, { note: `bill ${billNo} is saved with doctor ${doctor}` });
      await os.home(app);
      // QA_DOC_B appears in Master > Other Master > Doctor
      if (!app.failed) expect(await listedOnMaster(app, '/chemist/doctor', doctor), `${doctor} appears in Master > Other Master > Doctor`).toBe(true);
      await app.screenshot('TC_CHEM_086');
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (billNo) await os.deleteBill(app, billNo);
      // the doctor (its mobile is fixed by the sheet): Doctor list > row > delete > Yes
      await app.goto('/chemist/doctor');
      await app.sleep(3);
      await app.fill('#SearchBox', doctor, { optional: true });
      await app.sleep(3);
      const row = `xpath=//div[@role="row"][@row-index][contains(normalize-space(.),"${doctor}")]`;
      await app.click(row, { optional: true });
      await app.click(`${row}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await os.home(app);
    });
  }
});
