// TC_GARM_066: Save is refused for a parameter item line with no variant selected
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:garment, sales, validation, negative, unverified, passed
// Preconditions:
//   - Manual steps: add QA_Shirt by item code/name so that the variant window is closed with Esc, leaving a line with qty -> F10 Save
//   - Open question: exact text of AlertMsg.SelectParameter is not in KB; can such a line exist at all? Re-check 2026-11-17: code query found only the call site (saveTransactionInternal, processout :11646-11674), not the global.ts text
//   - KB: processout.transaction.component.ts (Alert Warning item.cus_itemname + AlertMsg.SelectParameter, throw)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size; item MRP 400, Sale Rate 350) with variants from purchase QA-SH1 (QA_Supplier): 11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330
// Expected:
//   - Save refused with a warning naming the item: 'Please Remove QA_Shirt Item And Add Again'; bill not saved
// spec-hash: fc239bfa918143f8
import { test, expect } from '../../lib/fixtures';

test('Save is refused for a parameter item line with no variant selected → in QA Garment → open Sale Bill → pick QA_Shirt → save → Save refused with a warning naming the item: \'Please Remove QA_Shirt…', { tag: ['@TC_GARM_066', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_066', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  // QA_Shirt found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  // Enter on QA_Shirt opens its variant list
  await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  // Esc closes the variant list
  await app.press('Escape', { note: 'Esc closes the variant list' });
  await app.sleep(1.5);
  // Esc closes the qty window without a variant
  await app.press('Escape', { note: 'Esc closes the qty window without a variant' });
  await app.sleep(2);
  // A QA_Shirt line without a variant stays in the bill
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]]', { note: 'A QA_Shirt line without a variant stays in the bill' });
  // F10 Save
  await app.press('F10');
  // Warning naming the item
  await app.waitText('Please Remove QA_Shirt Item And Add Again');
  await app.sleep(2);
  // Bill not saved: still on the bill form
  await app.assertVisible('#txt-tmp_barcode-0, [formcontrolname="ledgerName"]');
  // Line still there (bill not saved)
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]]');
  await app.screenshot('TC_GARM_066');
  await app.cleanup(async () => {
    // Close any open popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the bill without saving
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
