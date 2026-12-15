// TC_GRBI_050: Grocery: cash sale bill picks M.R.P as rate (Default Billing Rate = M.R.P.)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, mrp, price-level, passed
// Preconditions:
//   - Settings: Default Billing Rate (CR 4113) = M.R.P. (grocery default; checked in Sale Bill Setting > Advance)
//   - Data: existing QA_Item_GST12 with M.R.P 120.00 and Sale Rate-A 100.00 (same test as M.R.P 50 / Rate-A 45)
//   - Manual steps: Sale > Bill -> party = Cash -> item -> Qty 2
//   - KB: Pos.businesslogic.ts:2125-2146 (RatePickBatchWise: cash ledger fixedID 6 uses CR 4113, else 5); registry 4113 (17 = 3)
// Expected:
//   - Rate = M.R.P (120.00, not Rate-A 100.00) and Amount = 2 x 120 = 240.00
// Destructive: yes
// spec-hash: 9e44eabbc9e792d9
import { test, expect } from '../../lib/fixtures';

test('Grocery: cash sale bill picks M.R.P as rate (Default Billing Rate = M.R.P.) → in QA Grocery → Rate = M.R.P (120.00, not Rate-A 100.00) and Amount = 2 x 120 = 240.00', { tag: ['@TC_GRBI_050', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_050', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Default Billing Rate = M.R.P'] });
  // Precondition: Default Billing Rate = M.R.P
  await app.ensureSetting('Default Billing Rate = M.R.P', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(8);
  // Party = Cash Account (cash bill)
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Default Billing Rate = M.R.P. (grocery default)
  await app.assertValue('#DefaultBillingRate', 'M.R.P.');
  // Close the settings panel
  await app.press('Escape');
  await app.sleep(2);
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  // Item first in the list (M.R.P 120, Sale Rate-A 100)
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the M.R.P 120 lot
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  // Qty 2
  await app.press('2');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Rate picked = M.R.P 120, not Rate-A 100
  await app.assertValue('#txt-salePurchaseRate-0', '120');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Amount 2 x 120 = 240.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"240.00")]');
  await app.screenshot('TC_GRBI_050');
  // Esc Close the empty bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
});
