// FE_IT_001: Template Customize narrows the predefined Sale Bill templates to the company's trade; Show More reveals the rest   (P2, Functional)
// Expected: before Show More - QA GST Chemist shows only 'Chemist Billing'; QA Grocery only 'Thermal'; QA GST Billing General
//           only 'Full-Page'. After Show More the other predefined templates (Thermal, Full-Page, Pharma Full Page,
//           Chemist Billing, General Billing...) are listed.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Companies QA GST Chemist, QA Grocery, QA GST Billing General; nothing is changed (read only).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const TRADES: [string, string][] = [['QA GST Chemist', 'Chemist Billing'], ['QA Grocery', 'Thermal'], ['QA GST Billing General', 'Full-Page']];
const ALL = ['Thermal', 'Full-Page', 'Pharma Full Page', 'Chemist Billing', 'General Billing'];

test('Predefined Sale Bill templates follow the trade → QA GST Chemist / QA Grocery / QA GST Billing General → Invoice Template → Sale Bill → Predefined: only Chemist Billing / Thermal / Full-Page → Show More → Thermal, Full-Page, Pharma Full Page, Chemist Billing, General Billing listed',
  { tag: ['@FE_IT_001', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_001', createsData: false });
  for (const [company, only] of TRADES) {
    // 1. Select the company
    await id.enterCompany(app, company);
    // 2-3. Utilities & Tools > Invoice Template > Sale Bill
    await tpl.openTemplates(app, 'Sale Bill');
    // 4. Cards under 'Predefined Template'
    const before = await tpl.names(app.page, 'predef');
    await app.note(`${company}: predefined before Show More = [${before.join(', ')}]`);
    await app.screenshot(`FE_IT_001_${company.replace(/\s+/g, '_')}_before`);
    expect.soft(before, `${company}: only '${only}' before Show More`).toEqual([only]);
    // 5. Show More
    expect(await tpl.showMore(app), `${company}: 'Show More' is offered`).toBe(true);
    const after = await tpl.names(app.page, 'predef');
    await app.note(`${company}: predefined after Show More = [${after.join(', ')}]`);
    await app.screenshot(`FE_IT_001_${company.replace(/\s+/g, '_')}_after`);
    // TODO live: 'General Billing' is the careportal name; confirm the card's exact name
    for (const n of ALL) expect.soft(after, `${company}: '${n}' listed after Show More`).toContain(n);
  }
});
