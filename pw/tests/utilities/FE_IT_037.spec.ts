// FE_IT_037: Print bill: data entered in the grid equals the printout   (P1, Functional)
// Expected: data entered in the grid is the same as printed.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA Garment (setting 'Ask Party in Retail Billing #1 = Don't Ask' as in TC_GARM_084: the bill starts on Cash
// Account). Data: QA_Shirt variant 11110005, qty 1 (QA Garment set-up 2026-11-19). Grid steps: tests/sales/TC_GARM_084.
// The grid line (item, qty, rate, amount) and the Invoice Value are read before the save and searched in the preview PDF.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Grid data equals the printout → QA Garment → Sale Bill → QA_Shirt 11110005 qty 1 → grid item, qty, rate, amount, Invoice Value read → Save → Print window → Preview → the same values printed',
  { tag: ['@FE_IT_037', '@p1', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_037', createsData: true });
  await id.enterCompany(app, 'QA Garment');
  // 1. Create bill (grid read), save, print preview
  const { billNo, line, value } = await tpl.garmentBill(app, ['11110005']);
  await tpl.toPrintWindow(app);
  const text = await tpl.previewSelected(app);
  await app.screenshot('FE_IT_037');
  await tpl.leavePrint(app);
  const flat = tpl.flat(text);
  const nums = tpl.money(text);
  expect.soft(flat, `bill no. ${billNo}`).toContain(billNo.replace(/^0+/, ''));
  expect.soft(flat, `item ${line.item}`).toContain(line.item);
  expect.soft(flat, `qty ${line.qty}`).toMatch(new RegExp(`\\b${Number(line.qty.replace(/,/g, ''))}(\\.0+)?\\b`));
  expect.soft(nums, `rate ${line.rate}`).toContain(Number(line.rate.replace(/,/g, '')));
  expect.soft(nums, `amount ${line.amount}`).toContain(Number(line.amount.replace(/,/g, '')));
  expect.soft(nums, `Invoice Value ${value}`).toContain(value);
});
