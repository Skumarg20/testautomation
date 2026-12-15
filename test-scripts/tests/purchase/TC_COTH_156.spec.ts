// TC_COTH_156: Pur. Import header icon opens Upload Purchase Bills with Enter Data Manually and Excel File options
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "11-12-2026" (same rows as "Ten Points Test Cases.xlsx" of 11-Dec-2026, re-checked 14-Dec), reviewer columns: Review verdict "Review – usable";
//   the steps below are the reviewer's "Validated Manual Test Steps", one block per step. This spec is the source.
// Module: purchase   Priority: p2   Trade: all
// Preconditions (sheet): company QA Billing General; user with Purchase Bill create right
// Expected (sheet):
//   1. Modal 'Upload Purchase Bills' opens over a Purchase Bill
//   2. Options include 'Excel or CSV file', 'PDF file', 'Upload Image', 'Show More', and after the OR divider an option to enter data manually
//   3. Closing it leaves an empty Purchase Bill; nothing saved
// Destructive: no
// Sources: test-scripts/lib/purchaseSteps.ts; Purchase_Import_v1.0.docx section 1 (screen behind the popup); backend/knowledge/purchase.yaml
import { test } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

test('Pur. Import header icon → QA Billing General → dashboard → click Pur. Import → "Upload Purchase Bills" over a Purchase Bill (Party Name, Invoice No. "F11 - Import", Invoice Date, Entry Date) → options Excel or CSV file, PDF file, Upload Image, Show More, enter manually → Esc → empty Purchase Bill, nothing saved', { tag: ['@TC_COTH_156', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_156', createsData: false });
  await app.useCompany('QA Billing General');
  await pur.home(app);
  // Step 1: click the 'Pur. Import' icon in the header
  await app.click('xpath=(//*[@title="Pur. Import" or normalize-space()="Pur. Import"])[1]', { note: "Header icon 'Pur. Import'" });
  await app.sleep(3);
  // Step 3 / Expected 1: popup title
  await app.waitText('Upload Purchase Bills');
  // Step 2: the screen behind the popup is a Purchase Bill
  await app.assertText('Party Name');
  await app.assertText('Invoice No.');
  await app.assertVisible('input[placeholder="F11 - Import"]', { note: "Invoice No. shows 'F11 - Import'" });
  await app.assertText('Invoice Date');
  await app.assertText('Entry Date');
  // Step 3 / Expected 2: the import options
  await app.assertText('Excel or CSV file');
  await app.assertText('PDF file');
  await app.assertText('Upload Image');
  await app.assertText('Show More');
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="OR" or normalize-space(text())="Or"]', { note: 'OR divider' });
  await app.assertVisible('xpath=//ngb-modal-window//*[contains(normalize-space(text()),"Manual")]', { note: 'Option to enter data manually' });
  await app.screenshot('TC_COTH_156_modal');
  // Step 4: close the popup with Esc
  await app.press('Escape');
  await app.sleep(2);
  // Expected 3: popup closed, empty Purchase Bill, nothing saved
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Upload Purchase Bills")]', { note: 'Popup closed' });
  await app.assertValue('[formcontrolname="ledgerName"]', '', { note: 'Party Name is empty' });
  await app.assertValue('input[id^="txtentryNo"]', '', { note: 'Invoice No. is empty' });
  await app.assertNoText('Purchase Bill saved successfully');
  await app.screenshot('TC_COTH_156');
  await app.cleanup(async () => {
    await pur.leaveBill(app);
  });
});
