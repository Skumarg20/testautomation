// FE_IT_029: Delete a custom template: No keeps it, Yes removes it from the list and from the Print window   (P2, Functional)
// Expected: confirmation asked; No keeps the card. Yes: success message, card removed, template no longer offered in Select
//           Format (soft delete).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist. Precondition QA_IT_Renamed_<run>, not default (made here). Confirmation text
// 'Are you sure you want to delete the selected Record?' (backend/knowledge/extra/masters_c.yaml).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Delete a custom template → QA_IT_Renamed_<run> → Delete → confirmation → No → still listed → Delete → Yes → success message, card gone → sale bill → not in Select Format',
  { tag: ['@FE_IT_029', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_029', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Renamed');
  await id.enterCompany(app, tpl.COMPANY);
  try {
    await tpl.openTemplates(app, 'Sale Bill');
    await tpl.ensureCopy(app, 'Chemist Billing', name, 'QA BILL');   // precondition
    const c = () => tpl.card(page, 'custom', name).first();
    // 1. Delete icon
    await c().hover();
    await c().locator('button[title="Delete"]').click({ force: true });
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.screenshot('FE_IT_029_confirm');
    // 2. No; the list
    await app.click('ngb-modal-window #btnNo >> visible=true', { insideModal: true, note: 'No' });
    await app.sleep(2);
    await expect(c(), 'No keeps the card').toBeVisible();
    // 3. Delete again, Yes
    const said = tpl.watchMessages(app);
    await c().hover();
    await c().locator('button[title="Delete"]').click({ force: true });
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
    await app.sleep(4);
    const msg = await said();
    await app.note(`After Yes: ${msg || '(no toast seen)'}`);
    // TODO live: exact success text of the delete
    expect(msg, 'success message').toMatch(/success|deleted/i);
    await tpl.openTemplates(app, 'Sale Bill');
    expect((await tpl.names(page, 'custom')).map((n) => n.toLowerCase()), 'card removed').not.toContain(name.toLowerCase());
    // 4. Save a bill; Select Format
    await tpl.chemistBill(app, tpl.PARTY);
    expect((await id.printFormats(page)).map((n) => n.toLowerCase()), 'no longer offered in Select Format').not.toContain(name.toLowerCase());
    await tpl.leavePrint(app);
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
