// TC_CHEM_067: Patient Mobile Number Mandatory = Yes: patient without mobile is refused   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Draft case with no script before; written from the sheet.
// Test data the script makes itself (fresh names each run): a supplier QA_Sup_C067_<time>, a batch item QA_It_C067_<time>
// with batch K<hhmmss> (5 pcs; the sheet's QA_BATCH_ITEM), a new patient name QA_Pat_C067_<time> (the sheet's
// QA_PAT_NOMOB) and a new 10-digit mobile (the sheet's 9000000004, which an earlier run may already have used).
// Expected (sheet): without mobile -> the patient mobile is marked required and the bill / patient is not saved; with the
// mobile -> the bill saves.
// Setting: 'Patient Mobile Number Mandatory' (CR 4590) = Yes (default No); the fixture puts the original back after the
// test (pass or fail). The company is opened first: its setting is changed inside it.
// Party: the Cash ledger (QA Chemist opens the bill on it: 'Ask Party in Retail Billing' = Don't Ask).
// Destructive: creates an item, a supplier, a purchase bill, a patient and one cash sale bill (1 pc) in QA Chemist; the
// sale bill stays (deletion is off in the QA Chemist baseline).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CHEMIST = 'QA Chemist';
// QUESTION: this label is not in the QA Control Room crawl (548 rows); if the step says 'No Control Room setting
// labelled ...', what is the exact label of CR 4590 (PaitentMobileMandatory)?
const SETTING = 'Patient Mobile Number Mandatory';
const PARTY_BOX = '[formcontrolname="ledgerName"]';
const PATIENT = '[formcontrolname="PatientName"]';
const MOBILE = '[formcontrolname="patientMobileNo"]';
const MOP = 'This is the total amount you need to collect';

test('Patient Mobile Number Mandatory = Yes: patient without mobile is refused',
  { tag: ['@TC_CHEM_067', '@p2', '@sales', '@patient'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_067', createsData: true });
  const t = os.freshName('x').slice(-6);
  const item = os.freshName('QA_It_C067');
  const supplier = os.freshName('QA_Sup_C067');
  const patient = os.freshName('QA_Pat_C067');
  const mobile = `9${Date.now().toString().slice(-9)}`;
  const K = `K${t}`;

  await test.step("1. Change the setting: Control Room: Dashboard > Settings icon > Control Room > Configure, type the setting name in the search box, set the value, press Esc and answer 'Yes' to Save Changes", async () => {
    await app.useCompany(CHEMIST);
    await app.setSetting(`${SETTING} = Yes`);
    await app.assertSetting(`${SETTING} = Yes`);
  });

  await test.step('2. Log in and open company QA Chemist', async () => {
    await app.useCompany(CHEMIST);
    await td.ensureItem(app, item);
    await td.buyBatch(app, { item, batch: K, mmyy: '1228', qty: 5, supplier });
  });

  await test.step('3. Open Sale > Bill and click Create (a new sale bill opens)', async () => {
    await newBill(app);
  });

  await test.step('4. Pick the Cash ledger', async () => {
    await cashParty(app);
  });

  await test.step('5. In the patient part type a new patient name and leave Mobile empty', async () => {
    await app.click(PATIENT, { note: 'Patient Name' });
    await app.fill(PATIENT, patient, { note: `Patient Name ${patient}` });
    await app.press('Tab', { target: PATIENT });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true, ifText: 'PATIENT LIST', note: 'Close the patient list, if it opened' });
    await app.assertValue(MOBILE, '', { note: 'Mobile is empty' });
  });

  await test.step('6. Enter the item, Qty 1', async () => {
    await itemLine(app, 0, item, K, 1);
  });

  let said = '';
  await test.step('7. Click Save (F10 / End)', async () => {
    const toasts = os.watchToasts(app);
    for (let i = 0; i < 3; i++) {
      if (await os.seen(app, MOP)) break;
      await app.press('F10', { note: 'F10 Save' });
      await app.sleep(2.5);
    }
    // if the app went on to Mode Of Payment, the save is finished as a user would; it must still be refused
    if (await os.seen(app, MOP)) await app.clickText('SAVE', { insideModal: true, note: 'Mode Of Payment: SAVE' });
    await app.sleep(3);
    said = await toasts();
    await app.note(`After Save without mobile: ${said || '(no message)'}`);
    await app.screenshot('TC_CHEM_067_no_mobile');
    expect(said, 'without mobile the bill / patient is not saved').not.toMatch(/saved successfully/i);
    await expect(app.page.locator(`${MOBILE}:visible`).last(), 'the patient mobile is marked required').toHaveClass(/ng-invalid/);
  });

  await test.step('8. Then type the mobile and save again', async () => {
    await app.press('Escape', { optional: true, ifText: 'Patient', note: 'Close a patient window, if one opened' });
    await app.click(MOBILE, { note: 'Patient mobile' });
    await app.fill(MOBILE, mobile, { note: `Mobile ${mobile}` });
    await app.press('Tab', { target: MOBILE });
    await app.sleep(2);
    if (await os.seen(app, 'Create Patient')) {
      // a new number opens Create Patient (as Create Customer in TC_GRBI_046): the name typed in step 5 is given there
      await app.fill('#txtName', patient, { insideModal: true, note: `Patient Name ${patient}` });
      await app.press('F10', { target: '#txtName', note: 'Save the patient' });
      await app.sleep(3);
    }
    await saveBill(app);   // with the mobile the bill saves ('Sale Bill saved successfully')
    await os.home(app);
  });
});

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
