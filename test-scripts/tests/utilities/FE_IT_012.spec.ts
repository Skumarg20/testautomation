// FE_IT_012: Invoice Format (CR 4102) defaults to Invoice Template in Grocery and Billing companies   (P3, Functional)
// Expected: Invoice Format = Invoice Template (2).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Companies QA Grocery and QA GST Billing General (read only).
// Seen 11-Dec-2026 (lib/invoiceDesign.ts): the Control Room row 'Invoice Format' is no longer on the screen; its place is
// Control Room > Manage Invoice Layout. invoiceEngine() reads the row when present, else Sale > Bill of Manage Invoice Layout.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Invoice Format defaults to Invoice Template → QA Grocery and QA GST Billing General → Control Room > Invoice Format (or Manage Invoice Layout Sale > Bill) → Invoice Template',
  { tag: ['@FE_IT_012', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_012', createsData: false });
  for (const company of ['QA Grocery', 'QA GST Billing General']) {
    await id.enterCompany(app, company);
    const engine = await tpl.invoiceEngine(app);
    await app.screenshot(`FE_IT_012_${company.replace(/\s+/g, '_')}`);
    expect.soft(engine, `${company}: Invoice Format`).toBe('Invoice Template');
  }
});
