// TC_CHEM_061: Chemist cash bill: save without patient name blocked when Patient & Doctor Name = Yes (must)   (P1)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run), which scanned the barcode 21110003 of another case's batch.
// Test data the script makes itself (fresh names each run): a supplier QA_Sup_C061_<time>, a normal (non-narcotic) batch
// item QA_It_C061_<time> with batch K<hhmmss> (5 pcs; the sheet's QA_BATCH_ITEM), and for the last expected result a new
// patient QA_Pat_C061_<time> with a new 10-digit mobile (made on the bill: mobile -> 'Create Patient' -> Name -> F10).
// Expected (sheet): the bill is NOT saved; Patient Name is marked required (red border / required message) and focus
// goes to it; after typing a patient name and saving again, the bill saves.
// Setting: 'Patient & Doctor Name Y-must N-not necessary' = Yes (QA Chemist baseline Yes; ensured, put back by the fixture).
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
const PATIENT = '[formcontrolname="PatientName"]';
const MOBILE = '[formcontrolname="patientMobileNo"]';
const MOP = 'This is the total amount you need to collect';

test('Chemist cash bill: save without patient name blocked when Patient & Doctor Name = Yes (must)',
  { tag: ['@TC_CHEM_061', '@p1', '@sales', '@patient'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_061', createsData: true });
  const t = os.freshName('x').slice(-6);
  const item = os.freshName('QA_It_C061');
  const supplier = os.freshName('QA_Sup_C061');
  const patient = os.freshName('QA_Pat_C061');
  const mobile = `9${Date.now().toString().slice(-9)}`;
  const K = `K${t}`;

  await test.step('1. Log in and open company QA Chemist', async () => {
    await app.useCompany(CHEMIST);
    await app.ensureSetting('Patient & Doctor Name Y-must N-not necessary = Yes');
    await td.ensureItem(app, item);   // a normal (non-narcotic) item with stock, made by this run
    await td.buyBatch(app, { item, batch: K, mmyy: '1228', qty: 5, supplier });
  });

  await test.step('2. Open Sale > Bill and click Create (a new sale bill opens)', async () => {
    await newBill(app);
  });

  await test.step('3. In Party pick the Cash ledger', async () => {
    await cashParty(app);
  });

  await test.step('4. Leave Patient Name (and Doctor Name) empty', async () => {
    await app.assertValue(PATIENT, '', { note: 'Patient Name is empty' });
  });

  await test.step('5. In the item grid enter the item, pick a batch, Qty 1, press Enter', async () => {
    await itemLine(app, 0, item, K, 1);
  });

  let said = '';
  await test.step('6. Click Save (F10 / End)', async () => {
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
  });

  await test.step('7. Look at the Patient Name field and any message', async () => {
    await app.note(`After Save: ${said || '(no message)'}`);
    await app.screenshot('TC_CHEM_061_blocked');
    expect(said, 'the bill is NOT saved').not.toMatch(/saved successfully/i);
    const box = app.page.locator(`${PATIENT}:visible`).last();
    await expect(box, 'Patient Name is marked required').toHaveClass(/ng-invalid/);
    await expect(box, 'focus goes to Patient Name').toBeFocused();
    // expected 3: after typing a patient name and saving again, the bill saves
    await app.press('Escape', { optional: true, ifText: 'Patient', note: 'Close a patient window, if one opened' });
    await newPatient(app, mobile, patient);
    await saveBill(app);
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
