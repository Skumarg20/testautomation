// TC_MCAU_105: Automobile: item master has no dedicated part number / vehicle fields beyond parameters
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:automobile, masters, unverified, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Open question for product owner: are part number, vehicle model, chassis no., engine no. or vehicle no. fields planned for Automobile (type 2)? The KB has none; only Parameter-wise inventory and default settings differ. Re-check 2026-11-17: no KB source found (hits unrelated)
//   - Manual steps: Item (+) in an Automobile company; Sale Bill header -> look for vehicle fields
//   - KB: business-type-matrix.md (type 2 differs only in settings 5, 21, 4113, 4202, 4341, 4342 among rows read); careportal:307767
// Expected:
//   - Record the fields shown; expected per KB: same item fields as Billing [General] plus the Groups (parameter) link
// Destructive: yes
// spec-hash: e8a27a7922fc0518
import { test, expect } from '../../lib/fixtures';

test('Automobile: item master has no dedicated part number / vehicle fields beyond pa… → in QA Automobile → open Sale Bill → Record the fields shown; expected per KB: same item fields as Billing…', { tag: ['@TC_MCAU_105', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_105', createsData: false });
  await app.useCompany('QA Automobile');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.assertVisible('#txtProduct');
  await app.assertVisible('#unit');
  await app.assertVisible('#hsn');
  // No Chassis field
  await app.assertNoText('Chassis');
  // No Engine No field
  await app.assertNoText('Engine No');
  // No Vehicle No field
  await app.assertNoText('Vehicle No');
  // No Vehicle Model field
  await app.assertNoText('Vehicle Model');
  // No Part No field
  await app.assertNoText('Part No');
  await app.screenshot('TC_MCAU_105_item');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close the popup
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.assertVisible('[formcontrolname="ledgerName"]');
  // No Chassis field
  await app.assertNoText('Chassis');
  // No Engine No field
  await app.assertNoText('Engine No');
  // No Vehicle No field
  await app.assertNoText('Vehicle No');
  // No Vehicle Model field
  await app.assertNoText('Vehicle Model');
  // No Part No field
  await app.assertNoText('Part No');
  await app.screenshot('TC_MCAU_105_bill');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
