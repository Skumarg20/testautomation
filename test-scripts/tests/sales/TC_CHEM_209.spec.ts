// TC_CHEM_209: Regression MB-33130: Schedule H item bill cannot be saved without patient and doctor   (P1)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) typed names key by key, relied on parties and an item that QA
// Chemist may not have, and checked the refusal only by the absence of a toast.
// Test data the script makes itself (only when missing, kept as QA data):
//  - QA_PARTY_NODL: Sundry Debtor without a DL number (Select Party > Create/F2, lib/outstandingSteps.createParty);
//  - QA_PARTY_DL: Sundry Debtor WITH a DL number (same window; the DL box was never recorded - TODO live: it is found
//    by its 'D.L. No.' caption);
//  - QA_SCHH_ITEM: item with Schedule Drug = Schedule H (Create Item as lib/testData.ensureItem, plus the 'Schedule Drug'
//    drop-down - TODO live), stocked with batch QA_B_SCHH209 bought from QA_Supplier (lib/testData.buyBatch).
//    In QA Pharma Distribution QA_SCHH_ITEM is Schedule H (sales/TC_CHEM_014, passed); in QA Chemist an existing
//    QA_SCHH_ITEM is assumed to be Schedule H too.
// Settings: 'Narco/Sch-H Item Billing Required?' = Yes and the Sale Bill setting 'Patient & Doctor Name Must' = Yes
// (Control Room label 'Patient & Doctor Name Y-must N-not necessary', CR 4028); put back after the test by the fixture.
// QUESTION: the exact refusal message is UNVERIFIED (careportal:296931 / MBC-4562): the check is a regex on the sheet's
// words patient / doctor.
// Destructive: saves one sale bill for QA_PARTY_DL (the sheet's step 9 saves it; it is kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import * as id from '../../lib/invoiceDesign';
import * as bs from '../../lib/barcodeSteps';

const CO = 'QA Chemist';
const NODL = 'QA_PARTY_NODL';
const DL = 'QA_PARTY_DL';
const ITEM = 'QA_SCHH_ITEM';
const DL_NO = 'QA-DL-209/20B';

/** QA_SCHH_ITEM: created with Schedule Drug = Schedule H when missing (the Create Item steps of lib/testData.ensureItem). */
async function ensureSchHItem(app: App): Promise<void> {
  if (app.failed) return;
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', ITEM, { note: `Search ${ITEM}` });
  await app.sleep(3);
  let created = false;
  if (!(await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${ITEM}"]]`).count())) {
    created = true;
    await app.note(`TEST DATA: ${ITEM} is missing: creating it as a Schedule H item`);
    await app.press('F2', { note: 'Create Item' });
    await app.waitText('Create Item');
    await app.sleep(3);
    await app.fill('#txtProduct', ITEM, { note: `Product ${ITEM}` });
    await app.click('#unit', { note: 'Unit 1st' });
    for (const k of 'PCS') await app.press(k);
    await app.sleep(2);
    await app.press('Enter');
    await app.assertValue('#unit', 'PCS');
    await app.click('#hsn', { note: 'HSN/SAC' });
    await app.press('Space');
    await app.sleep(2);
    await app.press('Enter', { note: 'First HSN' });
    await app.sleep(1.5);
    await app.press('Space', { note: 'Tax Category list' });
    await app.sleep(2);
    await app.press('Enter');
    await app.sleep(1.5);
    await app.click('#txtcompName', { note: 'Company' });
    await app.press('Space');
    await app.waitText('Select Agency');
    await app.sleep(1.5);
    await app.press('Enter', { note: 'Company Others' });
    await app.sleep(1.5);
    // TODO live: the Schedule fields of Create Item (TC_CHEM_014 data: 'Schedule H = Yes, Schedule Drug = Schedule H')
    await app.select('xpath=(//*[normalize-space(text())="Schedule Drug"]/following::select[1])[1]', 'Schedule H', { note: 'Schedule Drug = Schedule H' });
    await app.select('xpath=(//*[normalize-space(text())="Schedule H"]/following::select[1])[1]', 'Yes', { optional: true, note: 'Schedule H = Yes (when the box is there)' });
    await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
    await app.waitText('Do you want to add item Opening');
    await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
    await app.sleep(3);
  }
  await os.home(app);
  const stock = created ? 0 : await td.itemStock(app, ITEM);
  if (created || (stock !== null && stock <= 0)) await td.buyBatch(app, { item: ITEM, batch: 'QA_B_SCHH209', mmyy: '1228', qty: 20, supplier: 'QA_Supplier' });
  await os.home(app);
}

/** Sale > Bill > Create, party `party` from Select Party (created there when missing; `dl` = its DL number). */
async function billFor(app: App, party: string, dl?: string): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill, F2' });
  await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date' });
  await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
  await app.press('Space', { unlessText: 'Select Party', note: 'Party list' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', party, { insideModal: true, note: `Search ${party}` });
  await app.sleep(2.5);
  if (!app.failed && !(await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${party}"]`).count())) {
    await app.note(`TEST DATA: ${party} is missing: creating it${dl ? ` with DL No. ${dl}` : ' without a DL number'}`);
    if (!dl) {
      await os.createParty(app, party);
    } else {
      await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
      await app.waitText('Create Ledger');
      await app.sleep(2);
      await app.fill('#txtlegername', party, { insideModal: true, note: `Party Name ${party}` });
      await app.click('#ddlstation', { insideModal: true });
      await app.fill('#ddlstation', 'Oth', { insideModal: true });
      await app.sleep(2);
      await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true, note: 'Station Others' });
      await app.fill('#txtMobile', '{{mobile}}', { insideModal: true, note: 'Mobile No. 1 (mandatory)' });
      // TODO live: the DL number box of Create Ledger
      await app.fill('xpath=(//ngb-modal-window//*[contains(translate(normalize-space(text()),".",""),"DL No")]/following::input[1])[1]', dl, { insideModal: true, note: `D.L. No. ${dl}` });
      await app.press('F10', { target: '#txtMobile', note: 'Save the ledger' });
      await app.waitText('Record Saved Successfully');
      await app.sleep(2);
      await app.press('Escape', { note: 'Close the cleared Create Ledger window' });
      await app.click('#btnYes', { insideModal: true, optional: true });
      await app.sleep(2);
      await os.pickParty(app, party);
    }
  } else {
    await os.pickParty(app, party);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party Name: ${party}` });
}

/** Line 1: QA_SCHH_ITEM, its batch, qty 1 (patient and doctor left empty). */
async function addSchH(app: App): Promise<void> {
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell of line 1' });
  await app.press('Space', { target: '#txt-itemLinkID-0', unlessText: 'Total no of items', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems', note: `Take ${ITEM}` });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  await app.press('Enter', { note: 'Take the batch' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.fill('#txt-unitToEnteredValue-0', 1, { note: 'Qty 1' });
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.2);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Rate: keep it' });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Loss alert: Yes (when shown)' });
}

/** F10 up to 4 times (never into an open window), answering Mode Of Payment with SAVE. Returns what the app said. */
async function f10Save(app: App): Promise<string> {
  const since = await bs.mark(app);
  for (let i = 0; i < 4 && !app.failed; i++) {
    const win = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' ');
    if (/Mode Of Payment|total amount you need to collect/i.test(win)) {
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE" or normalize-space()="Save"]', { insideModal: true, note: 'Mode Of Payment: SAVE' });
    } else if (/patient|doctor/i.test(win)) {
      break;                                   // the app asks for patient / doctor: read it
    } else {
      // no window, or a save window (Bill Details / Bill Discount): F10 goes on (lib/app pressUntil note)
      await app.press('F10', { note: 'F10 Save' });
    }
    await app.sleep(2.5);
    if (/Saved Successfully/i.test(await bs.said(app, since))) break;
  }
  return bs.said(app, since);
}

test('Regression MB-33130: Schedule H item bill cannot be saved without patient and doctor → QA Chemist, Narco/Sch-H Billing = Yes, Patient & Doctor Name Must = Yes → QA_PARTY_NODL + QA_SCHH_ITEM, no patient/doctor → F10 refused, patient/doctor asked → QA_PARTY_DL + QA_SCHH_ITEM, no patient/doctor → saves',
  { tag: ['@TC_CHEM_209', '@p1', '@sales', '@schedule-h'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_209', createsData: true });

  await app.useCompany(CO);
  await app.ensureSetting('Narco/Sch-H Item Billing Required? = Yes');
  await app.ensureSetting('Patient & Doctor Name Y-must N-not necessary = Yes');
  await ensureSchHItem(app);

  try {
    await test.step('1-2. Open Sale > Bill, F2; Party Name: QA_PARTY_NODL', async () => {
      await billFor(app, NODL);
    });

    await test.step('3-4. Leave Patient and Doctor empty; add QA_SCHH_ITEM qty 1', async () => {
      await app.assertValue('[formcontrolname="PatientName"]', '', { optional: true, note: 'Patient left empty' });
      await addSchH(app);
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${ITEM}")])[1]`, { note: `Line 1 is ${ITEM}` });
    });

    await test.step('5. Press F10 and read the message', async () => {
      const said = await f10Save(app);
      await app.note(`QA_PARTY_NODL, F10: ${said || '(nothing shown)'}`);
      await app.screenshot('TC_CHEM_209_nodl');
      if (app.failed) return;
      expect(said, 'QA_PARTY_NODL: the bill is not saved').not.toMatch(/Saved Successfully/i);
      const asked = /patient|doctor/i.test(said)
        || await app.page.getByText(/PATIENT LIST|DOCTOR LIST/).first().isVisible().catch(() => false);
      expect(asked, 'QA_PARTY_NODL: the user is asked for patient / doctor').toBe(true);
    });

    await test.step('6. Esc and discard the bill', async () => {
      await id.leaveSaleBill(app);
    });

    await test.step('7. New bill (F2), Party Name: QA_PARTY_DL', async () => {
      await billFor(app, DL, DL_NO);
    });

    await test.step('8. Leave Patient and Doctor empty, add QA_SCHH_ITEM qty 1', async () => {
      await addSchH(app);
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${ITEM}")])[1]`, { note: `Line 1 is ${ITEM}` });
    });

    await test.step('9. Press F10 and finish Mode of Payment if asked', async () => {
      const said = await f10Save(app);
      await app.note(`QA_PARTY_DL, F10: ${said || '(nothing shown)'}`);
      await app.screenshot('TC_CHEM_209_dl');
      if (app.failed) return;
      expect(said, 'QA_PARTY_DL: the bill saves without patient / doctor').toMatch(/Sale Bill Saved Successfully/i);
    });
  } finally {
    await app.cleanup(async () => {
      await id.leaveSaleBill(app);
      await os.home(app);
    });
  }
});
