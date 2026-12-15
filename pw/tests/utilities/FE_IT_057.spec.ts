// FE_IT_057: WhatsApp from the Print window sends the PDF of the selected format   (P2, Integration)
// Expected: the share request uses the selected format (same export as Preview).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; party QA_Party_Debtor (with mobile). NO MESSAGE IS SENT: every request whose URL contains
// 'whatsapp' is captured and aborted (page.route). Code: PrintTemplateController.cs:481-486 (PrintTemplateWhatsapp ->
// TemplateExportData). The selected format is identified by its option value in select#format (TODO live: that the value
// is the TemplateLinkID the request carries).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('WhatsApp shares the selected format → save sale bill → Select Format: a non-default format → Whatsapp → (request captured, not sent) → it carries the selected format',
  { tag: ['@FE_IT_057', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_057', createsData: true });
  const page = app.page;
  const seen: { url: string; body: string }[] = [];
  const pattern = /whatsapp/i;
  const handler = async (route: Route) => {
    seen.push({ url: route.request().url(), body: route.request().postData() ?? '' });
    await route.abort();
  };
  await id.enterCompany(app, tpl.COMPANY);
  await page.route(pattern, handler);
  try {
    // 1. Save a bill; choose a non-default format
    await tpl.chemistBill(app, tpl.PARTY);
    const def = await tpl.selectedFormat(page);
    const other = (await id.printFormats(page)).find((f) => f !== def);
    expect(other, 'precondition: a second format is offered').toBeTruthy();
    await page.locator('ngb-modal-window select#format').selectOption({ label: other! });
    const value = await page.locator('ngb-modal-window select#format').inputValue();
    // 2. Whatsapp; stop before sending
    await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(.),"Whatsapp")]', { insideModal: true, note: 'Whatsapp' });
    await app.sleep(5);
    // a 'Share on Whatsapp' window may ask for the number first: its send is captured too
    await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(.),"Send") or contains(normalize-space(.),"Share")]', { insideModal: true, optional: true, note: 'Send (request is captured and aborted)' });
    await app.sleep(4);
    await app.note(`Selected '${other}' (value ${value}); WhatsApp requests: ${JSON.stringify(seen).slice(0, 800)}`);
    await app.screenshot('FE_IT_057');
    expect(seen.length, 'a WhatsApp share request was made').toBeGreaterThan(0);
    expect(seen.some((r) => `${r.url} ${r.body}`.includes(value)), `the share request carries the selected format (${other} = ${value})`).toBe(true);
    await tpl.leavePrint(app);
  } finally {
    await page.unroute(pattern, handler);
  }
});
