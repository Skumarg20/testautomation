// TC_CHEM_146: Purchase batch window shows the margin after the rate is entered
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "11-12-2026" (same rows as "Ten Points Test Cases.xlsx" of 11-Dec-2026, re-checked 14-Dec), reviewer columns: Review verdict "Review – usable";
//   the steps below are the reviewer's "Validated Manual Test Steps", one block per step. This spec is the source.
// Module: purchase   Priority: p2   Trade: chemist, pharma
// Preconditions (sheet): company QA Chemist (repeat in QA Pharma Distribution); item QA_BATCH_ITEM; supplier QA_Supplier_Reg
// Expected (sheet):
//   1. Margin updates each time the rate field is left
//   2. Margin differs for sale rate 100 and 110 (both values are recorded in the step log and screenshots)
//   3. No error on blur
// Note on the sheet's step 1: "Create (Alt+N)" - Alt+N is the Sale Bill shortcut; Purchase > Bill > Create is used.
// The sheet gives no margin numbers (the formula is not documented; MBC-13971), so only "differs" is checked.
// Destructive: no (the bill is closed without saving)
// Sources: test-scripts/lib/purchaseSteps.ts; purchase/TC_GRBI_031 (#txtmrp, #txtratea)
import { test, expect } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

// Batch Details window, seen live 11-Dec-2026: the margins are not a box but the line "New" of the table
// 'Cost with Deal | Cost w/o Deal | Sale/Pur. margin% | MRP v/s Purchase% | Rate-A%'. That line is read as text.
const margin = 'xpath=(//ngb-modal-window[contains(.,"Batch Details")]//*[normalize-space(text())="New"]/ancestor::*[contains(normalize-space(.),".")][1])[1]';

// The sheet names QA Chemist and QA Pharma Distribution (the case covers both trades): one test per company.
for (const company of ['QA Chemist', 'QA Pharma Distribution']) test(`Purchase batch window recalculates the margin → ${company} → Purchase > Bill → Create → QA_Supplier_Reg → QA_BATCH_ITEM → Batch QA_B_MRG, MRP 120 → Pur. Rate 80 → Sale rate A 100, Tab → read Margin → Sale rate A 110, Tab → read Margin → the two margins differ, no error → Esc, close without saving`, { tag: ['@TC_CHEM_146', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_146', createsData: false });
  await app.useCompany(company);
  // Test data (missing in QA Chemist, 15-Dec-2026): QA_BATCH_ITEM with expired batch QA_B_EXP is created when absent
  await td.ensureBatchItem(app);
  // Step 1: Open Purchase > Bill > Create, pick QA_Supplier_Reg
  await pur.newPurchaseBill(app);
  // (QA_Supplier_Reg is not in every QA company: the existing supplier QA_Supplier is used where it is missing)
  const supplier = await pur.pickPartyOr(app, 'QA_Supplier_Reg', 'QA_Supplier');
  await app.assertValue('[formcontrolname="ledgerName"]', supplier);
  await pur.billHeader(app, 'QA-C146-{now}');
  // Step 2: add QA_BATCH_ITEM; the batch entry opens
  await pur.pickItem(app, 'QA_BATCH_ITEM');
  // Step 3: Batch = QA_B_MRG (the MRP is asked in the Batch Details window below)
  await pur.newBatch(app, 'QA_B_MRG');
  await app.press('Enter', { optional: true, note: 'Expiry: keep' });
  await app.sleep(1);
  await pur.cell(app, 'quantity', 1);
  await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: none' });
  await app.sleep(1);
  // Step 4: Pur. Rate = 80
  await pur.cell(app, 'salePurchaseRate', 80);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
  await app.waitText('Batch Details', { note: 'Batch Details window' });
  await app.sleep(1);
  // Step 3: MRP = 120
  await app.fill('#txtmrp', '120', { insideModal: true, note: 'MRP 120' });
  // Step 5: Sale rate A = 100 and press Tab
  await app.fill('#txtratea', '100', { insideModal: true, note: 'Sale rate A 100' });
  await app.press('Tab');
  await app.sleep(1.5);
  // Step 6: read Margin in 'Sale Details'
  await app.assertText('Margin');
  const m100 = await app.readValue(margin, 'm100', { note: 'Margin at sale rate 100' });
  await app.screenshot('TC_CHEM_146_m100');
  // Step 7: change Sale rate A to 110, Tab, read Margin again
  await app.fill('#txtratea', '110', { insideModal: true, note: 'Sale rate A 110' });
  await app.press('Tab');
  await app.sleep(1.5);
  const m110 = await app.readValue(margin, 'm110', { note: 'Margin at sale rate 110' });
  await app.screenshot('TC_CHEM_146_m110');
  // Expected 3: no error on blur
  await app.assertNoText('Error');
  await app.screenshot('TC_CHEM_146');
  // Step 8: Esc and close without saving
  await app.cleanup(async () => {
    await pur.leaveBill(app);
  });
  // Expected 1 and 2: the margin was recalculated, the two values differ (checked after the bill is closed)
  if (!app.pendingFailure) {
    expect(m100, 'Margin at sale rate 100 was read').not.toBe('');
    expect(m110, `Margin must change with the sale rate: ${m100} at 100, ${m110} at 110`).not.toBe(m100);
  }
});
