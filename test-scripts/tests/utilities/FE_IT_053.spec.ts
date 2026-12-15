// FE_IT_053: Material Issue / Material Receive offer only 'Pharma Full Page' as predefined   (P3, Edge)
// Expected: predefined list = 'Pharma Full Page' only.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist (no company in the case). DataType 230/231 are relabelled 'Material Issue' / 'Material Receive'
// (template-listing.component.ts:103-118). The list after 'Show More' (when offered) is checked too. Read only.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Material Issue / Receive predefined list → Invoice Template → Material Issue → only Pharma Full Page → Material Receive → only Pharma Full Page',
  { tag: ['@FE_IT_053', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_053', createsData: false });
  await id.enterCompany(app, tpl.COMPANY);
  for (const doc of ['Material Issue', 'Material Receive']) {
    await tpl.openTemplates(app, doc);
    const before = await tpl.names(app.page, 'predef');
    const more = await tpl.showMore(app);
    const after = await tpl.names(app.page, 'predef');
    await app.note(`${doc}: predefined [${before.join(', ')}]${more ? `; after Show More [${after.join(', ')}]` : ''}`);
    await app.screenshot(`FE_IT_053_${doc.replace(/\s+/g, '_')}`);
    expect.soft(before, `${doc}: only Pharma Full Page`).toEqual(['Pharma Full Page']);
    expect.soft(after, `${doc}: only Pharma Full Page (also after Show More)`).toEqual(['Pharma Full Page']);
  }
});
