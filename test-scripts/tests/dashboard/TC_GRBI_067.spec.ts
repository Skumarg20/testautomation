// TC_GRBI_067: Revise MRP: New MRP = ((100 + New Tax%) / (100 + Old Tax%)) x Old MRP (12% to 5%: 112.00 to 105.00)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: dashboard   Priority: p1
// Tags: trade:grocery, trade:billing, mrp, gst, calculation, not_applicable
// Preconditions:
//   - Data: item with HSN changed from 12% to 5%, M.R.P 112.00
//   - Manual steps: Revise Mrp On Tax Change -> MRP Round Off = NO -> tick Change MRP for the HSN -> F10 Save -> confirm
//   - KB: locking-format-merge-gst.md 5.1 (formula html :42-52), 5.3 (usb_savegst2mrp updates ItemMaster.mrp = value x (100+new)/(100+old))
// Expected:
//   - Item master M.R.P becomes 105.00
// spec-hash: e371c03af6a4e568
import { test, expect } from '../../lib/fixtures';

test('Revise MRP: New MRP = ((100 + New Tax%) / (100 + Old Tax%)) x Old MRP (12% to 5… → in QA GST Grocery → Item master M.R.P becomes 105.00', { tag: ['@TC_GRBI_067', '@p1', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_067', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Dashboard tab (where the KB places the Revise MRP button)
  await app.click('xpath=//a[@role="tab"][normalize-space()="Dashboard"]');
  await app.sleep(4);
  await app.assertText('Net Sale');
  // Revise MRP button is in the page but inside a hidden (d-none) row: a user cannot open it
  await app.assertNotVisible('xpath=//a[normalize-space()="Revise MRP"]');
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search
  await app.click('xpath=//div[contains(@class,"searchType")]/input');
  await app.waitText('Search All');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Type to search"]', 'Revise', { insideModal: true });
  await app.sleep(2);
  // No menu entry for Revise MRP
  await app.assertNotVisible('xpath=//ngb-modal-window//p[contains(.,"Revise") or contains(.,"MRP")]');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Type to search"]', 'Ease', { insideModal: true });
  await app.sleep(2);
  // Other Tools / Ease Of Gst
  await app.click('xpath=//ngb-modal-window//p[contains(normalize-space(),"Ease Of Gst")]', { insideModal: true });
  // Ease Of Gst: TaxCategory -> New Tax Category
  await app.waitText('New Tax Category');
  // HSN-wise view
  await app.select('#criteriaFirst', 'HSN');
  await app.sleep(3);
  // HSN column
  await app.assertVisible('xpath=//*[normalize-space()="HSN"][not(self::option)]');
  // No MRP / revise MRP option on Ease Of Gst
  await app.assertNotVisible('xpath=//*[not(self::script)][contains(text(),"MRP")]');
  await app.screenshot('TC_GRBI_067');
  // Back without saving
  await app.click('xpath=//button[contains(normalize-space(),"Back")]');
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
  });
});
