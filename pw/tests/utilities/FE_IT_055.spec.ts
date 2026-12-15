// FE_IT_055: Sale bill print with a parameter template shows Size / Color per line   (P2, Functional)
// Expected: variant details per line.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA Garment; a saved sale with variants is made here: QA_Shirt 11110005 (Black / S) and 11110006 (Red / M)
// (TC_GARM_084 data). Format Para-Serial-Page (careportal:308450).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Parameter template prints variants → QA Garment → sale QA_Shirt Black/S + Red/M → Save → Print → Para-Serial-Page → Preview → Size / Color on each line',
  { tag: ['@FE_IT_055', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_055', createsData: true });
  await id.enterCompany(app, 'QA Garment');
  await tpl.garmentBill(app, ['11110005', '11110006']);
  await tpl.toPrintWindow(app);
  // 1. Print > Para-Serial-Page > Preview
  const text = await id.previewWith(app, 'Para-Serial-Page');
  await app.screenshot('FE_IT_055');
  await tpl.leavePrint(app);
  const flat = tpl.flat(text);
  // TODO live: the variant values as printed (Black / S, Red / M from the QA Garment set-up)
  expect.soft(flat, 'variant 1: Black').toMatch(/Black/i);
  expect.soft(flat, 'variant 1: size S').toMatch(/\bS\b/);
  expect.soft(flat, 'variant 2: Red').toMatch(/Red/i);
  expect.soft(flat, 'variant 2: size M').toMatch(/\bM\b/);
});
