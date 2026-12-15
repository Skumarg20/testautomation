// TC_SALE_062: Check stock impact in Item Register
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-020 (Stock row 21)
//   - Group: Stock effect
//   - Manual steps: Create sale/return/issue
//   - Needs: any trade
//   - Data: QA_Item_GST18 opening 50; sale bill 0000001 (1 pc) to QA_Party_Debtor
// Expected:
//   - Item Register (Item List > F4) shows each sale as an outward movement with the running closing balance
// spec-hash: d30645976632e281
import { test, expect } from '../../lib/fixtures';

test('Check stock impact in Item Register → in QA Billing General → Item Register (Item List > F4) shows each sale as an outward movement…', { tag: ['@TC_SALE_062', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_062', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General');
  // Item List (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(2);
  // Select QA_Item_GST18
  await app.click('xpath=//div[@row-index]//div[@col-id="Product" and normalize-space()="QA_Item_GST18"]', { note: 'Select QA_Item_GST18' });
  // F4 opens the item register (Stock Summary)
  await app.press('F4', { note: 'F4 opens the item register (Stock Summary)' });
  await app.waitText('Stock Summary : QA_Item_GST18');
  // Opening 50
  await app.assertVisible('xpath=//div[@row-index][.//div[@col-id="Particular" and contains(.,"Opening")]]//div[@col-id="closing" and contains(.,"50")]');
  // Sale bill 0000001: outward 1, balance 49
  await app.assertVisible('xpath=//div[@row-index][.//div[@col-id="Billno" and contains(.,"0000001")]][.//div[@col-id="VoucherType" and contains(.,"Sale")]][.//div[@col-id="OutwardQty" and normalize-space()="1"]]//div[@col-id="closing" and normalize-space()="49"]', { note: 'Sale bill 0000001: outward 1, balance 49' });
  await app.screenshot('TC_SALE_062');
});
