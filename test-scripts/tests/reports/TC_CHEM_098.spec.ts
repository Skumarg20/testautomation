// TC_CHEM_098: Schedule H1 Report (/report/narcotic/n-scheduleh1) lists only Schedule H1 item sales
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:chemist, trade:pharma, schedule-h1, reports
// Preconditions:
//   - Data: bills with a Schedule H1 item, a Schedule H item and a normal item
//   - Manual steps: Report > Schedule H1 Report -> period -> OK
//   - KB: registry:menu:707442216 'Schedule H1 Report' /report/narcotic/n-scheduleh1; careportal:298225 (Reports > Combined Report > Inventory Report > Schedule H1 Report; columns Bill Date, Bill No., Patient Name, Doctor Name, Address, Medicine Name, Type, Quantity; Date tab opens a Date Filter)
// Expected:
//   - Only the Schedule H1 rows are listed with Bill Date, Bill No., Patient Name, Doctor Name, Address, Medicine Name, Type, Quantity
//   - Date tab filters the register to the chosen range
// Sources:
//   - KB careportal:298225 (Schedule H1 Report columns, Date tab); registry menu 707442216 /report/narcotic/n-scheduleh1
//   - test-scripts/tests/reports/TC_CPUR_207.spec.ts (Alt+D Date Filter, fromDateFilter / toDateFilter, #btn-Ok, passed)
// Notes:
//   - Only-H1 rows: QA_Item_GST12 (a normal item sold every day in QA GST Chemist) must not be listed. The H1 item rows themselves
//   - need a Schedule H1 sale, which no QA company is known to have.
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Schedule H1 Report lists only Schedule H1 item sales → in QA GST Chemist → open /report/narcotic/n-scheduleh1 → Date filter = today → columns Bill Date, Bill No., Patient Name, Doctor Name, Address, Medicine Name, Type, Quantity → normal item QA_Item_GST12 not listed', { tag: ['@TC_CHEM_098', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_098', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.goto('/report/narcotic/n-scheduleh1');
  await app.waitText('Schedule H1');
  await app.sleep(3);
  // Date filter: today
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="columnheader"][normalize-space()="Bill Date"]', { note: 'Column Bill Date' });
  await app.assertVisible('xpath=//div[@role="columnheader"][normalize-space()="Bill No."]', { note: 'Column Bill No.' });
  await app.assertVisible('xpath=//div[@role="columnheader"][normalize-space()="Patient Name"]', { note: 'Column Patient Name' });
  await app.assertVisible('xpath=//div[@role="columnheader"][normalize-space()="Doctor Name"]', { note: 'Column Doctor Name' });
  await app.assertVisible('xpath=//div[@role="columnheader"][normalize-space()="Address"]', { note: 'Column Address' });
  await app.assertVisible('xpath=//div[@role="columnheader"][normalize-space()="Medicine Name"]', { note: 'Column Medicine Name' });
  await app.assertVisible('xpath=//div[@role="columnheader"][normalize-space()="Type"]', { note: 'Column Type' });
  await app.assertVisible('xpath=//div[@role="columnheader"][normalize-space()="Quantity"]', { note: 'Column Quantity' });
  // A normal (non-H1) item sold today is not in the register
  await app.assertNotVisible('xpath=//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]');
  await app.screenshot('TC_CHEM_098');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
