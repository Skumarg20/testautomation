// TC_GRBI_239: Home delivery bill without an M.R. / sales person is not added to the Home Delivery list
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: crm   Priority: p1   Category: SUPPORTING
// Tags: trade:grocery, trade:billing, home-delivery, negative
// Preconditions:
//   - Settings: Control Room > Home Delivery = Yes
//   - Data: bill A with Home Delivery ticked and an M.R. selected; bill B with Home Delivery ticked and no M.R.
//   - Manual steps: Save both bills -> CRM > Home Delievery -> period Today -> status All
//   - KB: backend-and-consumers.md 5.2 (list query :1363 picks bills with isHomeDelivery=1, mrlinkid>0 and no HomeDelivery row, then inserts a row with status 1), careportal:303096#2 (select the M.R. who is assigned for the delivery)
// Expected:
//   - Bill A is listed with status Pending and the M.R. as Sale Person
//   - Bill B (no M.R.) is not listed
// Destructive: yes
// Sources:
//   - backend-and-consumers.md 5.2 (list query: isHomeDelivery=1 and mrlinkid>0); jira:MBC-13240; system-kb modules/homedelivery.md (AssignTo Alt+Y)
//   - e2e_scripts/pages/crm/home_delivery.py (/homedelivery, h1 'Home Delivery', status radios Pending / Delivered / Counter Delivery / All, button 'Assign To/Alt+Y')
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Home delivery bill without an M.R. is not listed → in QA GST Grocery → Home Delivery = Yes → bill A with Home Delivery and an M.R., bill B with Home Delivery and no M.R. → CRM > Home Delievery, Today, All → bill A Pending with its Sale Person, bill B not listed', { tag: ['@TC_GRBI_239', '@p1', '@crm'] }, async ({ app }) => {
  test.fixme(true, 'The M.R. (sales person) box and the Home Delivery tick on the sale bill, and the Assign To window, have not been recorded; the home-delivery bills of the case must be saved first.');
  app.meta({ id: 'TC_GRBI_239', createsData: true });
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
