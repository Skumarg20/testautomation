// TC_CHEM_194: Retail pharmacy sale bill keyboard flow: Spacebar patient / doctor lists, F2 create, F10 save, Mode of Payment   (P1)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) typed the item name key by key, set Mode Of Payment with an unknown
// label and saved without typing the received amount.
// Test data the script makes itself (only when missing, kept as QA data): patient QA_PAT_A (Master > Patient,
// /chemist/patient) and doctor QA_DOC_A (/chemist/doctor) - the steps of masters/TC_CHEM_083, run live 11-Dec-2026;
// item QA_OK_ITEM with a stocked batch QA_B_OK194 (lib/testData ensureItem + buyBatch from QA_Supplier).
// Settings: Control Room 'Mode of Payment required in Sale' = Yes (put back after the test by the fixture).
// Data notes: 'Patient Mob./ID' = [formcontrolname="patientMobileNo"]; the Doctor box is [formcontrolname="DoctorName"]
// (the Doctor Mob./ID box was never recorded). TODO live: Doctor Mob./ID selector.
// Destructive: saves one cash sale bill in QA Chemist (the sheet keeps it: it checks it in the Sale > Bill list).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as td from '../../lib/testData';
import * as it from '../../lib/invoiceTemplateSteps';

const CO = 'QA Chemist';
const PATIENT = 'QA_PAT_A';
const DOCTOR = 'QA_DOC_A';
const ITEM = 'QA_OK_ITEM';

/** Master list at `url` (Patient / Doctor): create `name` with Create/F2 when it is not listed (masters/TC_CHEM_083). */
async function ensureMaster(app: App, url: string, name: string, createTitle: string, fill: () => Promise<void>): Promise<void> {
  if (app.failed) return;
  await app.goto(url);
  await app.sleep(4);
  await app.fill('#SearchBox', name, { note: `Search ${name}` });
  await app.sleep(4);
  if (await app.page.locator(`xpath=//div[@role="row"][@row-index][contains(normalize-space(.),"${name}")]`).count()) {
    await app.note(`TEST DATA: ${name} is there`);
    return;
  }
  await app.note(`TEST DATA: ${name} is missing: creating it`);
  await app.press('F2');
  await app.waitText(createTitle);
  await app.sleep(2);
  await fill();
  await app.press('F10', { note: `Save ${name}` });
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: createTitle });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Item with stock in a valid batch: created and bought (20 pcs, expiry 12/2028) when missing or out of stock. */
async function ensureStockItem(app: App, item: string, batch: string): Promise<void> {
  const created = await td.ensureItem(app, item);
  const stock = created ? 0 : await td.itemStock(app, item);
  if (created || (stock !== null && stock <= 0)) await td.buyBatch(app, { item, batch, mmyy: '1228', qty: 20, supplier: 'QA_Supplier' });
}

test('Retail pharmacy sale bill keyboard flow → QA Chemist → F2 new bill (Cash Account preselected) → Patient Mob./ID Spacebar: Patient List, F2 create form, Esc, QA_PAT_A → Doctor Spacebar: Doctor List, F2, Esc, QA_DOC_A → QA_OK_ITEM batch, Unit-1 = 1 → F10: Mode of Payment → received = bill amount → Save → bill saved and listed',
  { tag: ['@TC_CHEM_194', '@p1', '@sales', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_194', createsData: true });
  let billNo = '';
  let amount = 0;

  await app.useCompany(CO);
  await app.ensureSetting('Mode of Payment required in Sale = Yes');
  // precondition data (created only when missing)
  await ensureMaster(app, '/chemist/patient', PATIENT, 'Create Patient', async () => {
    await app.fill('#txtMobileNo', '{{mobile}}', { insideModal: true, note: 'Patient mobile' });
    await app.fill('#txtName', PATIENT, { insideModal: true, note: `Patient ${PATIENT}` });
  });
  await ensureMaster(app, '/chemist/doctor', DOCTOR, 'Create Doctor', async () => {
    await app.fill('#txtName', DOCTOR, { insideModal: true, note: `Doctor ${DOCTOR}` });
  });
  await ensureStockItem(app, ITEM, 'QA_B_OK194');

  await test.step('1. Open Sale > Bill and press F2', async () => {
    await os.home(app);
    await app.openScreen('sale_bill', { note: 'Sale > Bill > Create (F2)' });
    await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
  });

  await test.step('2. Check Party Name already shows Cash Account; press Enter', async () => {
    await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Cash Account is preselected' });
    await app.press('Enter');
    await app.sleep(2);
  });

  await test.step("3. In 'Patient Mob./ID' press Spacebar: the Patient List opens", async () => {
    await app.click('[formcontrolname="patientMobileNo"]', { note: 'Patient Mob./ID' });
    await app.press('Space');
    await app.waitText('PATIENT LIST', { note: 'Spacebar opens the Patient List' });
    await app.sleep(1.5);
  });

  await test.step('4. In the Patient List press F2: the create-patient form opens; press Esc to go back to the list', async () => {
    await app.press('F2');
    await app.waitText('Create Patient', { note: 'F2 in the Patient List opens the create form' });
    await app.sleep(1.5);
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Are you sure', note: 'Close the empty form: Yes (when asked)' });
    await app.sleep(1.5);
    await app.waitText('PATIENT LIST', { note: 'Back on the Patient List' });
  });

  await test.step('5. Pick QA_PAT_A and press Enter', async () => {
    await app.clickText(PATIENT, { insideModal: true, note: `Patient ${PATIENT}` });
    await app.press('Enter', { optional: true, ifText: 'PATIENT LIST', note: 'Enter takes the patient' });
    await app.sleep(2);
    await app.assertValue('[formcontrolname="PatientName"]', PATIENT, { note: `Patient Name = ${PATIENT}` });
  });

  await test.step("6. In 'Doctor Mob./ID' press Spacebar: the Doctor List opens; press F2 then Esc to check create opens", async () => {
    await app.click('[formcontrolname="DoctorName"]', { note: 'Doctor box (TODO live: Doctor Mob./ID)' });
    await app.press('Space');
    await app.waitText('DOCTOR LIST', { note: 'Spacebar opens the Doctor List' });
    await app.sleep(1.5);
    await app.press('F2');
    await app.waitText('Create Doctor', { note: 'F2 in the Doctor List opens the create form' });
    await app.sleep(1.5);
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Are you sure', note: 'Close the empty form: Yes (when asked)' });
    await app.sleep(1.5);
    await app.waitText('DOCTOR LIST', { note: 'Back on the Doctor List' });
  });

  await test.step('7. Pick QA_DOC_A and press Enter', async () => {
    await app.clickText(DOCTOR, { insideModal: true, note: `Doctor ${DOCTOR}` });
    await app.press('Enter', { optional: true, ifText: 'DOCTOR LIST', note: 'Enter takes the doctor' });
    await app.sleep(2);
    await app.assertValue('[formcontrolname="DoctorName"]', DOCTOR, { note: `Doctor Name = ${DOCTOR}` });
  });

  await test.step("8. In 'Product' press Enter, pick QA_OK_ITEM and press Enter", async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell of line 1' });
    await app.press('Enter', { target: '#txt-itemLinkID-0', unlessText: 'Total no of items', note: 'Product Enter: Select Item' });
    await app.waitText('Total no of items');
    await app.sleep(1.5);
    await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
    await app.sleep(2);
    await app.press('Enter', { target: 'input#searchItems', note: `Take ${ITEM}` });
  });

  await test.step('9. In the Item Batch window pick the batch and press Enter', async () => {
    await app.waitText('Closing Qty.', { note: 'Item Batch window' });
    await app.sleep(1);
    await app.press('Enter', { note: 'Take the batch' });
    await app.sleep(1.5);
  });

  await test.step('10. Unit-1 = 1, Enter', async () => {
    await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
    await app.fill('#txt-unitToEnteredValue-0', 1, { note: 'Unit-1 = 1' });
    await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
    await app.sleep(1.2);
    await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Rate: keep it' });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Loss alert: Yes (when shown)' });
    await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${ITEM}")])[1]`, { note: `Line 1 is ${ITEM}` });
    billNo = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
    amount = await it.invoiceValue(app);
    if (!app.failed) expect(amount, 'the bill has an amount (1 x the batch rate)').toBeGreaterThan(0);
  });

  await test.step('11. Press F10', async () => {
    // F10 walks the bill's windows (Bill Details / Bill Discount) until the Mode Of Payment window (lib mopOpen)
    await om.mopOpen(app);
    await app.assertVisible('.modal.show #txt-amount-0 >> nth=0', { note: 'F10 opens the Mode of Payment window' });
  });

  await test.step('12. In the Mode of Payment window type the received amount = bill amount', async () => {
    await om.mopCash(app, amount);
  });

  await test.step('13. Click Save', async () => {
    const said = await om.mopSave(app);
    if (!app.failed) expect(said, 'the app says the bill is saved').toMatch(/Sale Bill Saved Successfully/i);
    await app.waitText('Select Format', { optional: true, timeoutMs: 8000, note: 'preview / print option after the save' });
    await app.screenshot('TC_CHEM_194_saved');
    await os.home(app);
    await os.saleBillList(app);
    if (!app.failed) expect(await os.inList(app, billNo), `the new bill ${billNo} is in the Sale > Bill list`).toBe(true);
    await os.home(app);
  });
});
