// TC_CHEM_196: Save a sale bill as a prescription and load it on the next visit   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) did not tick the items in the Prescription window and did not
// check the loaded quantities.
// Test data the script makes itself (only when missing, kept as QA data): patient QA_PAT_A, doctor QA_DOC_A (Master >
// Patient / Doctor, the steps of masters/TC_CHEM_083 run live 11-Dec-2026), items QA_OK_ITEM and QA_OK_ITEM2 with a
// stocked batch (lib/testData ensureItem + buyBatch from QA_Supplier).
// Settings: Control Room 'Prescription Master' = Yes, 'Mode of Payment required in Sale' = Yes (put back after the test).
// Data notes: F7 'Save as Prescription' and F8 'Load Prescription' as in sales/TC_CHEM_181; the prescription list is
// /chemist/prescription ('Prescription List', masters/TC_CHEM_083). TODO live: the tick boxes of the Prescription window.
// Destructive: saves one cash sale bill and one prescription in QA Chemist (the sheet keeps them).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as td from '../../lib/testData';
import * as it from '../../lib/invoiceTemplateSteps';
import * as id from '../../lib/invoiceDesign';
import * as bs from '../../lib/barcodeSteps';

const CO = 'QA Chemist';
const PATIENT = 'QA_PAT_A';
const DOCTOR = 'QA_DOC_A';
const ITEM1 = 'QA_OK_ITEM';
const ITEM2 = 'QA_OK_ITEM2';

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

async function ensureStockItem(app: App, item: string, batch: string): Promise<void> {
  const created = await td.ensureItem(app, item);
  const stock = created ? 0 : await td.itemStock(app, item);
  if (created || (stock !== null && stock <= 0)) await td.buyBatch(app, { item, batch, mmyy: '1228', qty: 20, supplier: 'QA_Supplier' });
}

/** New bill (Cash Account) with the patient and the doctor picked from their Spacebar lists. */
async function billWithPatient(app: App, doctor = true): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill > Create (F2)' });
  await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Party Name = Cash Account' });
  await app.click('[formcontrolname="patientMobileNo"]', { note: 'Patient Mob./ID' });
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(1.5);
  await app.clickText(PATIENT, { insideModal: true });
  await app.press('Enter', { optional: true, ifText: 'PATIENT LIST' });
  await app.sleep(2);
  await app.assertValue('[formcontrolname="PatientName"]', PATIENT);
  if (!doctor) return;
  await app.click('[formcontrolname="DoctorName"]', { note: 'Doctor (TODO live: Doctor Mob./ID box)' });
  await app.press('Space');
  await app.waitText('DOCTOR LIST');
  await app.sleep(1.5);
  await app.clickText(DOCTOR, { insideModal: true });
  await app.press('Enter', { optional: true, ifText: 'DOCTOR LIST' });
  await app.sleep(2);
  await app.assertValue('[formcontrolname="DoctorName"]', DOCTOR);
}

/** Line `row`: Product Enter, the item, its batch (Enter), quantity. */
async function addItem(app: App, row: number, item: string, qty: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { note: `Product cell of line ${row + 1}` });
  await app.press('Enter', { target: `#txt-itemLinkID-${row}`, unlessText: 'Total no of items', note: 'Product Enter: Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems', note: `Take ${item}` });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  await app.press('Enter', { note: 'Take the batch' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: `#txt-unitToEnteredValue-${row}` });
  await app.fill(`#txt-unitToEnteredValue-${row}`, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: `#txt-unitToEnteredValue-${row}` });
  await app.sleep(1.2);
  await app.press('Enter', { target: `#txt-salePurchaseRate-${row}`, optional: true, note: 'Rate: keep it' });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Loss alert: Yes (when shown)' });
  await app.assertVisible(`xpath=//div[@row-index="${row}"]//div[@col-id="itemLinkID"][normalize-space()="${item}"]`, { note: `Line ${row + 1} is ${item}` });
}

/** Quantity shown on the grid line of `item` ('' when the line is not there). */
async function lineQty(app: App, item: string): Promise<string> {
  return (await app.page.locator(`xpath=(//div[@role="row"][.//div[@col-id="itemLinkID"][normalize-space()="${item}"]]//div[@col-id="unitToEnteredValue"])[1]`)
    .innerText({ timeout: 5000 }).catch(() => '')).trim();
}

test('Save a sale bill as a prescription and load it on the next visit → QA Chemist → bill for QA_PAT_A / QA_DOC_A with QA_OK_ITEM 1 + QA_OK_ITEM2 2 → F7 Save as Prescription (both ticked) → Prescription Record Saved Successfully → F10 save → prescription listed for QA_PAT_A → new bill, F8 Load Prescription → QA_OK_ITEM 1, QA_OK_ITEM2 2',
  { tag: ['@TC_CHEM_196', '@p2', '@sales', '@prescription'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_196', createsData: true });

  await app.useCompany(CO);
  await app.ensureSetting('Prescription Master = Yes');
  await app.ensureSetting('Mode of Payment required in Sale = Yes');
  await ensureMaster(app, '/chemist/patient', PATIENT, 'Create Patient', async () => {
    await app.fill('#txtMobileNo', '{{mobile}}', { insideModal: true });
    await app.fill('#txtName', PATIENT, { insideModal: true });
  });
  await ensureMaster(app, '/chemist/doctor', DOCTOR, 'Create Doctor', async () => {
    await app.fill('#txtName', DOCTOR, { insideModal: true });
  });
  await ensureStockItem(app, ITEM1, 'QA_B_OK196A');
  await ensureStockItem(app, ITEM2, 'QA_B_OK196B');

  try {
    await test.step('1-3. Open Sale > Bill and press F2: Party Name = Cash Account; Patient Mob./ID Spacebar, pick QA_PAT_A, Enter; Doctor Mob./ID Spacebar, pick QA_DOC_A, Enter', async () => {
      await billWithPatient(app);
    });

    await test.step('4. Add QA_OK_ITEM qty 1 and QA_OK_ITEM2 qty 2 (Product Enter, item, batch, qty)', async () => {
      await addItem(app, 0, ITEM1, 1);
      await addItem(app, 1, ITEM2, 2);
    });

    await test.step("5. Click 'Save as Prescription' (F7), tick both items, Save", async () => {
      await app.click(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]`, { note: 'Focus in the grid' });
      const since = await bs.mark(app);
      await app.press('F7', { note: 'Save as Prescription (F7)' });
      await app.waitText('Prescription');
      await app.sleep(2);
      await app.assertVisible(`xpath=//ngb-modal-window//*[contains(normalize-space(text()),"${ITEM1}")]`, { note: `the window lists ${ITEM1}` });
      await app.assertVisible(`xpath=//ngb-modal-window//*[contains(normalize-space(text()),"${ITEM2}")]`, { note: `the window lists ${ITEM2}` });
      if (!app.failed) {
        // TODO live: the row tick boxes of the Prescription window; every unticked box is ticked
        const boxes = app.page.locator('ngb-modal-window:visible input[type="checkbox"]');
        for (let i = 0; i < (await boxes.count()); i++) if (!(await boxes.nth(i).isChecked())) await boxes.nth(i).check().catch(() => undefined);
      }
      await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true, note: 'Save the prescription' });
      await app.sleep(3);
      if (!app.failed) expect(await bs.said(app, since), "'Prescription Record Saved Successfully' after saving the prescription").toMatch(/Prescription Record Saved Successfully/i);
    });

    await test.step('6. Press F10 and save the bill (Mode of Payment: full amount, Save)', async () => {
      const amount = await it.invoiceValue(app);
      await om.mopOpen(app);
      await om.mopCash(app, amount);
      const said = await om.mopSave(app);
      if (!app.failed) expect(said, 'the bill is saved').toMatch(/Sale Bill Saved Successfully/i);
      await os.home(app);
    });

    await test.step('7. Open Master > Prescription (prescription list) and search QA_PAT_A', async () => {
      await app.goto('/chemist/prescription');
      await app.waitText('Prescription List');
      await app.sleep(3);
      await app.fill('#SearchBox', PATIENT, { optional: true, note: `Search ${PATIENT}` });
      await app.sleep(3);
      await app.assertVisible(`xpath=//div[@role="row"][@row-index][contains(normalize-space(.),"${PATIENT}")][contains(normalize-space(.),"${DOCTOR}")]`,
        { note: `The prescription is listed for ${PATIENT} / ${DOCTOR}` });
      await os.home(app);
    });

    await test.step('8. Open a new bill (F2), pick QA_PAT_A', async () => {
      await billWithPatient(app, false);
    });

    await test.step("9. Click 'Load Prescription' (F8) and pick the prescription", async () => {
      await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode" or @col-id="itemLinkID"]', { note: 'Focus in the grid' });
      await app.press('F8', { note: 'Load Prescription (F8)' });
      await app.sleep(2);
      await app.waitText(PATIENT, { note: 'the prescription list of the patient' });
      await app.click(`xpath=(//ngb-modal-window//div[@role="row"][@row-index][contains(normalize-space(.),"${PATIENT}")])[1]`, { insideModal: true, note: 'The prescription (latest first)' });
      await app.press('Enter', { note: 'Load it' });
      await app.sleep(3);
      await app.screenshot('TC_CHEM_196_loaded');
      if (app.failed) return;
      expect(await lineQty(app, ITEM1), `Load Prescription fills ${ITEM1} (1)`).toMatch(/^1(\.0+)?$/);
      expect(await lineQty(app, ITEM2), `Load Prescription fills ${ITEM2} (2)`).toMatch(/^2(\.0+)?$/);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('10. Press Esc to close the bill and answer No / Discard so nothing is saved', async () => {
        await id.leaveSaleBill(app);
        await os.home(app);
      });
    });
  }
});
