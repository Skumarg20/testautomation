// TC_SALE_185: indicate billing rate is 0
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-223 (Ajay row 223)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: select item->set rate to 0->save
//   - Needs: changes tenant settings, xdist group
//   - Settings: Control Room > Sale > Indicate if Billing Rate is Zero = Indicate On Item and Bill (steps set it and put it back)
// Expected:
//   - Entering rate 0 on a line asks: Are you sure you want to go with 0 rate?
//   - On save (F10) the app asks: 1 items has rate value 0. Accept? Yes saves the bill
// Destructive: yes
// spec-hash: 0198289a85cad04f
import { test, expect } from '../../lib/fixtures';

test('indicate billing rate is 0 → in QA Automobile → set Indicate if Billing Rate is Zero #1 = Indica… → open Sale Bill → save → Entering rate 0 on a line asks: Are you sure you want to go with 0 ra…', { tag: ['@TC_SALE_185', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_185', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Automobile', { preconds: ['Indicate if Billing Rate is Zero = Indicate On Item and Bill'] });
  // Precondition: Indicate if Billing Rate is Zero = Indicate On Item and Bill
  await app.ensureSetting('Indicate if Billing Rate is Zero = Indicate On Item and Bill', { optionalEnv: true });
  // Sale: Indicate if Billing Rate is Zero = Indicate On Item and Bill
  await app.setSetting('Indicate if Billing Rate is Zero #1 = Indicate On Item and Bill');
  await app.openScreen('sale_bill');
  // Party window opens on a new bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list on line 1
  await app.press('Space', { note: 'Open the item list on line 1' });
  await app.sleep(2);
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
  // Search QA_Item_GST12
  await app.press('2');
  await app.sleep(2);
  // Pick it from the item list
  await app.press('Enter', { note: 'Pick it from the item list' });
  await app.sleep(3);
  // Qty 1
  await app.press('1');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+a');
  // Rate 0
  await app.press('0');
  await app.press('Enter');
  // Item-level zero-rate indication
  await app.waitText('Are you sure you want to go with 0 rate?');
  // Yes, keep rate 0
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Save
  await app.press('F10');
  // Bill-level zero-rate indication on save
  await app.waitText('1 items has rate value 0. Accept?');
  await app.screenshot('TC_SALE_185_8808');
  // Accept
  await app.click('#btnYes', { insideModal: true });
  // Bill saved; Print popup
  await app.waitText('Select Format');
  // Close the Print popup
  await app.press('Escape');
  await app.sleep(2);
  // Close the new bill's party window
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty new bill
  await app.press('Escape');
  await app.waitText('Net Sale');
  // Put the setting back
  await app.setSetting('Indicate if Billing Rate is Zero #1 = Indicate On Item');
});
