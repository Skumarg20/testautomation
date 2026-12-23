// FE_IT_012: Invoice Format (CR 4102) defaults to Invoice Template in Grocery and Billing companies   (P3, Functional)
// Expected: Invoice Format = Invoice Template (2).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template". Module: utilities (Invoice Template)
// Reviewer (Template 2.xlsx, 'Not Proper'): 'Steps to select the company and check the value are missing'. Correct Steps, word for
// word, are the test steps below. Companies QA Grocery and QA GST Billing General (read only).
// Seen 11-Dec-2026 (lib/invoiceDesign.ts): the Control Room row 'Invoice Format' was not on the screen; its place is Control Room >
// Manage Invoice Layout (the reviewer of FE_IT_013: 'control room setting changed (layout option)'). tpl.invoiceEngine reads the
// row 'Invoice Format' (Voucher Printing) when present, else Manage Invoice Layout > Sale > Bill (both logged).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Invoice Format defaults to Invoice Template → QA Grocery → Control Room > Print/Voucher Printing > Invoice Format = Invoice Template → QA GST Billing General → the same',
  { tag: ['@FE_IT_012', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_012', createsData: false });
  let engine = '';

  await test.step('1. Select company QA Grocery', async () => {
    await id.enterCompany(app, 'QA Grocery');
  });

  await test.step('2. Go to Control Room > Print/Voucher Printing > Invoice Format', async () => {
    engine = await tpl.invoiceEngine(app);
    await app.screenshot('FE_IT_012_QA_Grocery');
  });

  await test.step("3. Check the value is 'Invoice Template'", async () => {
    expect(engine, 'QA Grocery: Invoice Format').toBe('Invoice Template');
  });

  await test.step('4. Repeat in QA GST Billing General', async () => {
    await id.enterCompany(app, 'QA GST Billing General');
    const e2 = await tpl.invoiceEngine(app);
    await app.screenshot('FE_IT_012_QA_GST_Billing_General');
    expect(e2, 'QA GST Billing General: Invoice Format').toBe('Invoice Template');
  });
});
