// TC_GRBI_249: Bulk assign: tick three Pending bills and assign one sales person to all with Alt+Y
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: crm   Priority: p1   Category: SUPPORTING
// Tags: trade:grocery, trade:billing, home-delivery, bulk, keyboard
// Preconditions:
//   - Settings: Control Room > Home Delivery = Yes
//   - Data: three Pending home-delivery bills
//   - Manual steps: CRM > Home Delievery -> tick the three bills -> Assign To (Alt+Y) -> choose the sales person -> Save
//   - KB: jira:MBC-13240 (bulk assign option for multiple bills, selection like the sale bill list, details of selected bills at the bottom), system-kb modules/homedelivery.md (AssignTo Alt+Y; Save posts DashBoard/saveHomeDelivery), screen SalesPerson (fields fromTime, selMR, selStatus)
// Expected:
//   - All three bills show the chosen Sale Person after save
//   - The details of the selected bills are shown at the bottom while they are ticked
// Destructive: yes
// Sources:
//   - backend-and-consumers.md 5.2 (list query: isHomeDelivery=1 and mrlinkid>0); jira:MBC-13240; system-kb modules/homedelivery.md (AssignTo Alt+Y)
//   - e2e_scripts/pages/crm/home_delivery.py (/homedelivery, h1 'Home Delivery', status radios Pending / Delivered / Counter Delivery / All, button 'Assign To/Alt+Y')
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Bulk assign three Pending bills with Alt+Y → in QA GST Grocery → Home Delivery = Yes → CRM > Home Delievery, tick three Pending bills → details of the ticked bills at the bottom → Assign To (Alt+Y), choose the sales person, Save → all three show that Sale Person', { tag: ['@TC_GRBI_249', '@p1', '@crm'] }, async ({ app }) => {
  test.fixme(true, 'The M.R. (sales person) box and the Home Delivery tick on the sale bill, and the Assign To window, have not been recorded; the home-delivery bills of the case must be saved first.');
  app.meta({ id: 'TC_GRBI_249', createsData: true });
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.ensureSetting('Home Delivery = Yes');
  await app.goto('/homedelivery');
  await app.waitText('Home Delivery');
  await app.click('xpath=//input[@type="radio"][following-sibling::*[normalize-space()="All"] or @value="All"]');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
