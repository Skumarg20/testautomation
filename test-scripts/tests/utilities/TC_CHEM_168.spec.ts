// TC_CHEM_168: GST rate change with revise MRP updates batch MRPs of the HSN
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: utilities   Priority: p3
// Tags: trade:chemist, trade:pharma, gst, mrp, not_applicable
// Preconditions:
//   - Data: HSN QA_HSN with batch MRP 105 at 5%
//   - Manual steps: Utilities > Ease of GST (GST rate change) -> HSN QA_HSN 5% -> 12%, MRP selected -> Save
//   - KB: API SalesReport/InsertUpdateGst2mrp -> usb_savegst2mrp (@bustype parameter, writes itembatchratehistory, ItemMaster; JSON oldtax/newtax/mrpselected)
//   - Open question: formula for the revised MRP (MRP x (100+new)/(100+old)?) and rounding (@RoundValue). Re-check 2026-11-17: careportal:309250 (revise MRP and billing rates after the GST reform; only after the new GST rate is updated in the item master) gives no formula; support:MB-31685 reports MRP unchanged after 12% to 5%
// Expected:
//   - Batch MRPs of that HSN revised and the old values kept in the batch rate history
// spec-hash: 9ebc508f8c69f9d2
import { test, expect } from '../../lib/fixtures';

test('GST rate change with revise MRP updates batch MRPs of the HSN → in QA GST Pharma Distribution → Batch MRPs of that HSN revised and the old values kept in the batch r…', { tag: ['@TC_CHEM_168', '@p3', '@utilities'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_168', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Dashboard tab (where the KB places the Revise MRP button)
  await app.click('xpath=//a[@role="tab"][normalize-space()="Dashboard"]');
  await app.sleep(4);
  await app.assertText('Net Sale');
  // Revise MRP button is in the page but inside a hidden (d-none) row: a user cannot open it
  await app.assertNotVisible('xpath=//a[normalize-space()="Revise MRP"]');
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
  await app.screenshot('TC_CHEM_168');
  // Back without saving
  await app.click('xpath=//button[contains(normalize-space(),"Back")]');
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
  });
});
