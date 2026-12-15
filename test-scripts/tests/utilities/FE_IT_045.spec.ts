// FE_IT_045: Ask Original/Duplicate For Print = Yes asks which copies to print   (P2, Functional)
// Expected: Print window with Original Copy, Duplicate copy, Triplicate For Assessee, Extra Copy.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist. Control Room 'ASK ORIGINAL/DUPLICATE FOR PRINT' (CR 4175, select#ddl4175) = Yes via ensureSetting
// (put back to its value automatically - the sheet says restore No). Nothing is printed: the copies window is closed.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Original/Duplicate question on Print → ASK ORIGINAL/DUPLICATE FOR PRINT = Yes → save sale bill → Print → Original Copy, Duplicate copy, Triplicate For Assessee, Extra Copy offered → close (no print)',
  { tag: ['@FE_IT_045', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_045', createsData: true });
  await id.enterCompany(app, tpl.COMPANY);
  await app.ensureSetting('ASK ORIGINAL/DUPLICATE FOR PRINT = Yes');
  // 1. Save a bill; Print in the Print window
  await tpl.chemistBill(app, tpl.PARTY);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btn-Print"]', { insideModal: true, note: 'P Print' });
  await app.sleep(2);
  for (const t of ['Original Copy', 'Duplicate copy', 'Triplicate For Assessee', 'Extra Copy']) await app.assertText(t);
  await app.screenshot('FE_IT_045');
  // close without printing
  await tpl.leavePrint(app);
  await id.toDashboard(app.page);    // Control Room is reached from the Dashboard for the put-back
});
