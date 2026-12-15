// FE_IT_035: Print window after save offers Select Format, Preview, Print, WhatsApp (Email when set up)   (P2, Functional)
// Expected: Select Format (Chemist Billing preselected), F Preview, P Print and Whatsapp; Email appears only when e-mail is
//           set up; Preview shows party, items, tax summary and total equal to the bill.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; e-mail NOT configured (precondition) -> no Email button. Bill QA_Party_Debtor, 1 x QA_Item_GST12.
// Nothing is printed or sent.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Print window controls after save → save GST sale bill → Select Format = Chemist Billing, F Preview, P Print, Whatsapp, no Email (not set up) → Preview: party, item, tax, total = bill → close, Esc',
  { tag: ['@FE_IT_035', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_035', createsData: true });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  // 1. Save a GST bill
  await tpl.chemistBill(app, tpl.PARTY);
  // 2. Print window controls
  const w = 'xpath=(//ngb-modal-window)[last()]';
  expect(await tpl.selectedFormat(page), 'Chemist Billing preselected').toBe('Chemist Billing');
  await app.assertVisible(`${w}//button[contains(normalize-space(.),"Preview")]`, { note: 'F Preview' });
  await app.assertVisible(`${w}//button[@id="btn-Print" or contains(normalize-space(.),"Print")]`, { note: 'P Print' });
  await app.assertVisible(`${w}//button[contains(normalize-space(.),"Whatsapp")]`, { note: 'Whatsapp' });
  await app.assertNotVisible(`${w}//button[contains(normalize-space(.),"Email") or contains(normalize-space(.),"E-mail")]`, { note: 'no Email without e-mail set-up' });
  await app.screenshot('FE_IT_035_window');
  // 3. Preview; close; Esc
  const text = await tpl.previewSelected(app);
  await tpl.leavePrint(app);
  const bill = await tpl.latestBill(app, tpl.PARTY);
  const flat = tpl.flat(text);
  expect.soft(flat, 'party').toContain(tpl.PARTY);
  expect.soft(flat, 'item').toContain(tpl.ITEM);
  expect.soft(flat, 'tax summary').toMatch(/GST/i);
  expect.soft(tpl.money(text), `total ${bill.amount}`).toContain(bill.amount);
});
