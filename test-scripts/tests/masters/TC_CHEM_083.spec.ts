// TC_CHEM_083: Create a prescription: patient, doctor, date, days, item with dose, quantity, unit and *Days
// Source: test-cases/trades/trade_chemist_pharma.yaml (manual case); written as a Playwright script on 11-Dec-2026.
// Reviewer remark (TestCase_withRemark.xlsx): "Add unit after qty and then select Days from dropdown before save"
//   -> after Quantity the test goes through Unit and then picks *Days = Yes in the row, and only then saves.
// Module: masters   Priority: p2
// Tags: trade:chemist, prescription, masters
// Preconditions:
//   - Company QA Chemist (business type 5); Control Room 'Prescription Master' = Yes; admin user
//   - Patient QA_PAT_B and doctor QA_DOC_A: the test creates them from the pick lists when they are missing (kept as QA data)
//   - Item for the line: the manual case names QA_BATCH_ITEM, but QA Chemist does not have it (11-Dec-2026:
//     'QA_BATCH_ITEM Not Found!', 6 items in the company). Any item serves a prescription line, so the test makes
//     its own item QA_Itm083_TMP first and deletes it at the end.
// Expected:
//   - Save without any item line is refused: 'Please Fill Prescription Details Information', the form stays open
//   - With the item line: the prescription is saved and listed for QA_PAT_B with doctor QA_DOC_A
// Not automated: "when the 30 days fall due the prescription shows in CRM > Prescription Reminder" (needs a later date).
// Destructive: yes (saves a prescription and deletes it at the end)
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';

const PATIENT = 'QA_PAT_B';
const DOCTOR = 'QA_DOC_A';
const ITEM = 'QA_Itm083_TMP';
const listRow = `xpath=//div[@role="row"][contains(normalize-space(.),"${PATIENT}")][not(contains(@class,"ag-header"))]`;
const itemRow = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${ITEM}"]]`;

/** Create Item: the mandatory fields (Product, Unit 1st, HSN/SAC, Tax Category, Company), typed the way a user does.
 *  Cursor order seen in QA Chemist on 11-Dec-2026: Unit 1st -> Unit-2 -> Unit in Decimal -> HSN/SAC -> Tax Category -> Company. */
async function fillMandatoryItemFields(app: App, product: string): Promise<void> {
  await app.fill('#txtProduct', product);
  // Unit 1st = PCS
  await app.click('#unit');
  await app.sleep(1);
  for (const ch of 'PCS') await app.press(ch);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  // Unit-2: left empty, Enter; Unit in Decimal: kept, Enter -> the cursor is on HSN/SAC
  await app.assertVisible('#secUnit:focus');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#deciaml:focus');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#hsn:focus');
  // HSN list: Space opens it, Enter takes 12345678 -> the cursor is on Tax Category
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#hsn', '12345678');
  await app.assertVisible('#taxxCategory:focus');
  // Tax Category list: Space opens it, Enter takes one. Which GST category it is does not matter for this case
  // (the list highlights the row under the mouse pointer, so it is not always the first one).
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  const tax = await app.readValue('#taxxCategory', 'tax_category');
  if (!app.failed) expect.soft(tax, 'a GST tax category is chosen').toMatch(/^GST/);
  await app.assertVisible('#txtcompName:focus');
  // Company: Space opens Select Agency, Enter takes Others
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
}

/** Text of the data rows of the list on the screen. */
const LIST_ROWS = `() => [...document.querySelectorAll('[role=row][row-index]')].filter(r => r.getClientRects().length)
  .map(r => (r.innerText || '').split(/\\s+/).filter(Boolean).join(' ')).filter(Boolean).join(' || ')`;
/** Text of the highlighted row of the pick list on top. */
const HIGHLIGHTED_ROW = `() => [...document.querySelectorAll('ngb-modal-window .ag-row-selected')]
  .map(r => (r.innerText || '').split(/\\s+/).filter(Boolean).join(' ')).filter(Boolean).join(' || ')`;

test('Create Prescription With Patient, Doctor, Days And Item → Open Prescription Create In QA Chemist → Pres. for Days 30 → Pick Patient QA_PAT_B → Pick Doctor QA_DOC_A → Save Without Item Is Refused → Item QA_Itm083_TMP → Dose 1 → Quantity 1 → Unit → *Days Yes → Save → Prescription Listed For QA_PAT_B With QA_DOC_A', { tag: ['@TC_CHEM_083', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_083', createsData: true });
  const page = app.page;

  /** Is this text on the screen now? (false once a step has failed: nothing more is read or typed then) */
  const shows = async (text: string): Promise<boolean> => !app.failed && (await page.getByText(text).first().isVisible());

  /** A real wait (app.sleep ends as soon as the page is quiet; the lists below answer a search later than that). */
  const pause = async (ms: number): Promise<void> => { if (!app.failed) await page.waitForTimeout(ms); };
  /** Wait until `read()` gives a text that has `name` in it; returns the last text read. */
  const waitFor = async (read: string, name: string, ms: number): Promise<string> => {
    let got = '';
    for (const t0 = Date.now(); !app.failed && Date.now() - t0 < ms;) {
      got = String(await page.evaluate(read));
      if (got.includes(name)) break;
      await page.waitForTimeout(500);
    }
    return got;
  };

  /** Precondition data: `name` must be in the master list at `url`; when it is not, create it there with Create/F2.
   *  (Done on the master's own list, whose search shows only the matches. 11-Dec-2026: deciding "missing" from the
   *  pick list of the prescription form created a second QA_PAT_B, because that list had not answered the search yet.) */
  const ensureMaster = async (url: string, name: string, createTitle: string, fillNew: () => Promise<void>): Promise<void> => {
    await app.goto(url);
    await pause(4000);
    await app.click('#SearchBox');
    for (const ch of name) await app.press(ch);
    const rows = await waitFor(LIST_ROWS, name, 8000);
    if (app.failed || rows.includes(name)) { await app.note(`precondition: ${name} is there`); return; }
    await app.note(`precondition: ${name} is missing, creating it`);
    await app.press('F2');
    await app.waitText(createTitle);
    await pause(2000);
    await fillNew();
    await app.press('F10');
    await pause(4000);
    await app.screenshot(`TC_CHEM_083_created_${name}`);
    if (await shows(createTitle)) {               // the create window stays open after the save: close it
      await app.press('Escape');
      await pause(1500);
      await app.click('#btnYes', { optional: true, insideModal: true, timeoutMs: 3000 });
      await pause(1500);
    }
    await app.goto(url);
    await pause(4000);
    await app.click('#SearchBox');
    for (const ch of name) await app.press(ch);
    await waitFor(LIST_ROWS, name, 8000);
    await app.assertVisible(`xpath=//div[@role="row"][@row-index][contains(normalize-space(.),"${name}")]`);
  };

  /** Pick list of the prescription form (PATIENT LIST / DOCTOR LIST): typing a name brings its row to the top,
   *  highlighted (the list is not cut down to the matches). Enter is pressed only when that row is the right one. */
  const pickFromList = async (name: string): Promise<void> => {
    await app.click('#SearchBox', { insideModal: true });
    await app.press('Control+a');
    for (const ch of name) await app.press(ch);
    const row = await waitFor(HIGHLIGHTED_ROW, name, 12000);
    await app.note(`highlighted row for ${name}: ${row || '(none)'}`);
    await app.assertVisible(`xpath=//ngb-modal-window//div[contains(@class,"ag-row-selected")][contains(normalize-space(.),"${name}")]`);
    await app.press('Enter');
    await pause(2500);
  };

  await app.useCompany('QA Chemist', { preconds: ['Prescription Master = Yes'] });
  await app.ensureSetting('Prescription Master = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Precondition data: patient QA_PAT_B (Master > Other Master > Patient) and doctor QA_DOC_A (... > Doctor)
  await ensureMaster('/chemist/patient', PATIENT, 'Create Patient', async () => {
    await app.fill('#txtMobileNo', '{{mobile}}', { insideModal: true });
    await app.fill('#txtName', PATIENT, { insideModal: true });
  });
  await ensureMaster('/chemist/doctor', DOCTOR, 'Create Doctor', async () => {
    await app.fill('#txtName', DOCTOR, { insideModal: true });
  });
  // Precondition data: the item for the prescription line (Master > Inventory Master > Item)
  await app.press('Alt+i');
  await app.waitText('Item List');
  await pause(2000);
  await app.fill('input[placeholder="Search here.."]', ITEM);
  const items = await waitFor(LIST_ROWS, ITEM, 6000);
  if (!app.failed && !items.includes(ITEM)) {
    await app.press('F2');
    await app.waitText('Create Item');
    await pause(3000);
    await fillMandatoryItemFields(app, ITEM);
    await app.click('#btnSave');
    await app.waitText('Do you want to add item Opening', { note: 'Saved: opening stock question' });
    await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
    await pause(3000);
  }
  // Master > Other Master > Prescription > Create/F2
  await app.goto('/chemist/prescription');
  await app.waitText('Prescription List');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Prescription Master');
  await app.sleep(3);
  // Pres. Date: today is kept. Pres. for Days = 30
  await app.fill('#txtPresForDay', '30');

  // Patient: '---Search Here---' opens PATIENT LIST
  await app.click('button#txtPatientCode');
  await app.waitText('PATIENT LIST');
  await app.sleep(1.5);
  await pickFromList(PATIENT);
  await app.assertValue('#txtPatientName', PATIENT);

  // Doctor: DOCTOR LIST opens by itself after the patient
  if (!app.failed && !(await shows('DOCTOR LIST'))) await app.click('button#txtdoctorCode');
  await app.waitText('DOCTOR LIST');
  await app.sleep(1.5);
  await pickFromList(DOCTOR);
  await app.assertValue('#txtDoctorName', DOCTOR);
  await app.assertValue('#txtPresForDay', '30');

  // Expected 2: Save without any item line is refused
  await app.click('#btn-Save');
  await app.waitText('Please Fill Prescription Details Information', { timeoutMs: 10000 });
  await app.screenshot('TC_CHEM_083_save_without_item');
  await app.assertText('Create Prescription Master');
  if (!app.failed) expect.soft(page.url(), 'save without an item line must stay on the create form').toContain('/prescription-create');

  // Item line: Spacebar on Item Description opens Select Item
  // (Enter on More Option moves the cursor into Item Description of row 1, as it does after the doctor is picked)
  if (!app.failed) await page.locator('#txtisMore').focus();
  await app.press('Enter');
  await pause(1500);
  await app.assertVisible('#txt-itemLinkID-0:focus');
  await app.press('Space');
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('#searchItems', ITEM, { insideModal: true });
  await pause(3000);
  await app.screenshot('TC_CHEM_083_item_search');
  await app.press('Enter');
  await pause(2500);
  await app.screenshot('TC_CHEM_083_item_picked');
  await app.assertVisible(`xpath=//div[@role="row"][@row-index="0"]//div[@col-id="itemLinkID"][contains(normalize-space(),"${ITEM}")]`);
  // Dose/ML = 1
  await app.assertVisible('#txt-Dose-0:focus');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  // Quantity = 1
  await app.assertVisible('#txt-Quantity-0:focus');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  // Unit (reviewer: add the unit after the quantity): the item's unit is offered, Enter keeps it
  await app.assertVisible('#drpunit-UnitLinkid-0:focus');
  const unit = await app.readValue('#drpunit-UnitLinkid-0', 'unit_083');
  if (!app.failed) expect.soft(String(unit).trim(), 'a unit is chosen in the row').not.toBe('');
  await app.press('Enter');
  await app.sleep(1.5);
  // *Days (reviewer: select Days from the dropdown before save)
  await app.assertVisible('#drp-Yesno-0:focus');
  await app.select('#drp-Yesno-0', 'Yes');
  await pause(1000);
  // (the drop-down closes once a value is chosen: read the cell)
  await app.assertVisible('xpath=//div[@role="row"][@row-index="0"]//div[@col-id="Yesno"][contains(normalize-space(.),"Yes")]');
  await app.screenshot('TC_CHEM_083_filled');
  // F10 Save
  await app.click('#btn-Save');
  await app.sleep(3);
  await app.screenshot('TC_CHEM_083_after_save');
  // Prescription list: listed for the patient with the doctor
  await app.goto('/chemist/prescription');
  await app.waitText('Prescription List');
  await app.sleep(3);
  await app.assertVisible(listRow);
  await app.assertVisible(`${listRow}[contains(normalize-space(.),"${DOCTOR}")]`);
  await app.screenshot('TC_CHEM_083');
  await app.cleanup(async () => {
    // Clean-up: leave the form, delete the test prescription
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true, timeoutMs: 3000 });
    await app.sleep(1);
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true, timeoutMs: 3000 });
    await app.goto('/chemist/prescription');
    await app.sleep(3);
    await app.click(listRow, { optional: true, timeoutMs: 4000 });
    await app.click(`${listRow}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, timeoutMs: 4000 });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true, timeoutMs: 6000 });
    await app.click('#btnYes', { optional: true, insideModal: true, timeoutMs: 3000 });
    await app.sleep(3);
    await app.assertNotVisible(listRow);
    // ... and the test item
    await app.press('Alt+i');
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', ITEM);
    await app.sleep(3);
    await app.click(itemRow, { optional: true, timeoutMs: 4000 });
    await app.click(`${itemRow}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, timeoutMs: 4000 });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true, timeoutMs: 6000 });
    await app.click('#btnYes', { optional: true, insideModal: true, timeoutMs: 3000 });
    await app.sleep(3);
    await app.assertNotVisible(itemRow);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
