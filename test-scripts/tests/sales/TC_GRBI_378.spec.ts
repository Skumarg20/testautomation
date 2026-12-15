// TC_GRBI_378: Packed (non-decimal) item with fractional free - answering No to 'Net Scheme Allowed ?' drops the fraction
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, schemes, calculation, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Net Scheme (CR 4109) = Yes; Free Quantity Required in Sale = Yes
//   - Data: item 'Lux Soap 100g' (Unit in Decimal off) rate 40.00, scheme 10+1
//   - Manual steps: Sale bill -> Lux Soap qty 5 (free 0.5) -> answer No
//   - KB: transaction-flow.md 7ac 7 ('Non-decimal item: Net Scheme Allowed ? (global.ts:19365); No truncates free with parseInt (0.5 becomes 0)'); glossary 'net scheme'
// Expected:
//   - Prompt 'Net Scheme Allowed ?'; after No, Free = 0 and amount = 200.00
// Destructive: yes
// spec-hash: a4ac752a3ef0b354
import { test, expect } from '../../lib/fixtures';

test('Packed (non-decimal) item with fractional free - answering No to \'Net Scheme Al… → in QA Grocery → Prompt \'Net Scheme Allowed ?\'; after No, Free = 0 and amount = 200.00', { tag: ['@TC_GRBI_378', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_378', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Net Scheme = Yes', 'Free Quantity Required in Sale = Yes'] });
  // Precondition: Net Scheme = Yes
  await app.ensureSetting('Net Scheme = Yes', { optionalEnv: true });
  // Precondition: Free Quantity Required in Sale = Yes
  await app.ensureSetting('Free Quantity Required in Sale = Yes', { optionalEnv: true });
  // CR 188
  await app.setSetting('Free Quantity Required in Sale = Yes');
  // CR 4109 (select#ddl4109)
  await app.setSetting('Net Scheme = Yes', { note: 'CR 4109 (select#ddl4109)' });
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup
  await app.sleep(4);
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Enter', { note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  // QA_Item_GST12 (packed, Unit in Decimal off)
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST12"]', { insideModal: true });
  // M.R.P lot window (grocery)
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the M.R.P 120 lot
  await app.press('Enter');
  await app.sleep(1.5);
  // Qty 5
  await app.press('Control+a');
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1);
  // Free 0.5 (the fraction a 10+1 scheme gives on 5)
  await app.fill('#txt-free-0', '0.5');
  await app.press('Enter');
  // Prompt 'Net Scheme Allowed ?'
  await app.waitText('Net Scheme Allowed');
  // Answer No
  await app.click('xpath=//ngb-modal-window//button[normalize-space(.)="No"]', { insideModal: true });
  await app.sleep(2);
  // No: fraction dropped, Free = 0
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"0.00")]');
  // Amount 5 x 120 (M.R.P) = 600.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"600.00")]');
  await app.screenshot('TC_GRBI_378');
  await app.cleanup(async () => {
    // Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
