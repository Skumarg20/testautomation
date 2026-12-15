// FE_IT_054: Stock Transfer print defaults to 'Stock Transfer Full Page'   (P3, Edge)
// Expected: 'Stock Transfer Full Page' offered/preselected.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Precondition: a branch QA company with stock transfer. No such QA company is known: set MB_BRANCH_COMPANY to run the save
// part; without it the case checks the Stock Transfer template list only and then SKIPS the save (reason logged).
// backend/knowledge/trades.yaml print_templates (dataType 80). TODO live: Stock Transfer document type label and the transfer form.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const BRANCH = process.env.MB_BRANCH_COMPANY ?? '';

test('Stock Transfer print default → branch QA company → Invoice Template → Stock Transfer: Stock Transfer Full Page → save a stock transfer → Select Format: Stock Transfer Full Page offered and preselected',
  { tag: ['@FE_IT_054', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_054', createsData: true });
  const page = app.page;
  await id.enterCompany(app, BRANCH || tpl.COMPANY);
  await tpl.openTemplates(app, 'Stock Transfer');
  await tpl.showMore(app);
  const all = [...await tpl.names(page, 'predef'), ...await tpl.names(page, 'custom')];
  await app.note(`Stock Transfer templates: [${all.join(', ')}]; default ${JSON.stringify(await tpl.defaultCard(page))}`);
  expect(all, "'Stock Transfer Full Page' offered").toContain('Stock Transfer Full Page');
  test.skip(!BRANCH, 'Save of a stock transfer needs a branch QA company (set MB_BRANCH_COMPANY)');
  // 1. Save a stock transfer; Select Format
  await app.openScreen('stock_transfer');
  await app.sleep(4);
  // TODO live: the transfer form (target branch / store, item, quantity)
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', tpl.ITEM, { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2);
  await app.press('Enter', { optional: true, note: 'Take the batch' });
  await app.fill('#txt-quantity-0', 1, { optional: true });
  await app.press('Enter', { optional: true, target: '#txt-quantity-0' });
  await tpl.toPrintWindow(app);
  expect(await id.printFormats(page), 'offered').toContain('Stock Transfer Full Page');
  expect(await tpl.selectedFormat(page), 'preselected').toBe('Stock Transfer Full Page');
  await app.screenshot('FE_IT_054');
  await tpl.leavePrint(app);
});
