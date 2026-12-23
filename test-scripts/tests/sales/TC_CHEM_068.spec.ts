// TC_CHEM_068: New patient typed on the sale bill is created in the Patient master   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data the script makes itself (fresh names each run): a supplier QA_Sup_C068_<time>, a batch item QA_It_C068_<time>
// with batch K<hhmmss> (5 pcs; the sheet's QA_BATCH_ITEM), and the new patient QA_Pat_C068_<time> with a new 10-digit
// mobile (the sheet's QA_PAT_NEW / 9000000001: fixed values exist after the first run, so they are made fresh).
// Expected (sheet): the patient is listed in the Patient master with its Mobile No.; only one row for it (no duplicate).
// Settings: 'Patient Master' = Yes and 'Customer & Patient Master' = Yes (QA Chemist baseline Yes / No); the fixture puts
// the originals back after the test (pass or fail).
// Screens: the patient is typed on the bill as mobile -> 'Create Patient' -> Name -> F10 (Create Customer of
// TC_GRBI_046); Master > Other Master > Patient is the route /chemist/patient (sheet refs, patientmaster.component.ts).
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
const SEARCH = 'input[placeholder^="Search" i]:not(#controlRoomSearchField) >> visible=true';

test('New patient typed on the sale bill is created in the Patient master',
  { tag: ['@TC_CHEM_068', '@p2', '@sales', '@patient'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_068', createsData: true });
  const t = os.freshName('x').slice(-6);
  const item = os.freshName('QA_It_C068');
  const supplier = os.freshName('QA_Sup_C068');
  const patient = os.freshName('QA_Pat_C068');
  const mobile = `9${Date.now().toString().slice(-9)}`;
  const K = `K${t}`;

  await test.step('1. Log in and open company QA Chemist', async () => {
    await app.useCompany(CHEMIST);
    await app.setSetting('Patient Master = Yes');
    await app.setSetting('Customer & Patient Master = Yes');
    await td.ensureItem(app, item);
    await td.buyBatch(app, { item, batch: K, mmyy: '1228', qty: 5, supplier });
  });

  await test.step('2. Open Sale > Bill and click Create (a new sale bill opens)', async () => {
    await newBill(app);
  });

  await test.step('3. Pick the Cash ledger', async () => {
    await cashParty(app);
  });

  await test.step(`4. In patient mobile type ${mobile} and in Patient Name type ${patient}`, async () => {
    await newPatient(app, mobile, patient);
    await app.assertValue(MOBILE, mobile, { note: `Mobile ${mobile} on the bill` });
  });

  await test.step('5. Enter the item, Qty 1', async () => {
    await itemLine(app, 0, item, K, 1);
  });

  await test.step('6. Click Save (F10 / End)', async () => {
    await saveBill(app);
    await os.home(app);
  });

  await test.step('7. Open Master > Other Master > Patient', async () => {
    await app.goto('/chemist/patient');
    await app.sleep(4);
    await app.assertVisible(SEARCH, { note: 'The Patient list is open' });
  });

  await test.step(`8. Search ${patient}`, async () => {
    await app.fill(SEARCH, patient, { note: `Search ${patient}` });
    await app.sleep(3);
    const rows = await rowsWith(app, patient);
    await app.screenshot('TC_CHEM_068_patient_master');
    expect(rows.length, `only one row for ${patient} (no duplicate)`).toBe(1);
    expect(rows[0], `${patient} is listed with Mobile No. ${mobile}`).toContain(mobile);
    await os.home(app);
  });
});

/** Texts of the list rows (outside popups) whose text has `name`. */
async function rowsWith(app: App, name: string): Promise<string[]> {
  const rows = await app.page.evaluate((n) => {
    const by: Record<string, string[]> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header')) return;
      const k = r.getAttribute('row-index') || '';
      (by[k] = by[k] || []).push(((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim());
    });
    return Object.values(by).map((p) => p.join(' ')).filter((x) => x.split(' ').includes(n) || x.includes(n));
  }, name);
  await app.note(`Rows with ${name}: ${JSON.stringify(rows)}`);
  return rows;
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
