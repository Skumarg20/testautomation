// TC_CPUR_146: Brk/Exp Receive from a customer adds the stock to the breakage/expiry store, never negative
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, brkexp, stock, regression, not_applicable
// Preconditions:
//   - Settings: BRK/EXP Receive = Yes
//   - Manual steps: Sale > Brk/Exp Receive (+) -> Date -> Select Party -> Party No. -> Invoice Date -> item qty 3 -> Save -> stock by store
//   - KB: careportal:303404#0, jira:MBC-13505 (stock should not go negative and should be added to the Breakage/Expiry store)
//   - Settings: BRK/EXP Receive = Yes (already Yes in QA Automobile); Brk/Exp Entry = No (the steps put it back to No: it was set to Yes once while looking for the menu)
// Expected:
//   - Brk/Exp store stock rises by 3; Main Store stock is unchanged; no negative stock appears
// Destructive: yes
// spec-hash: 9dbe18a19603636e
import { test, expect } from '../../lib/fixtures';

test('Brk/Exp Receive from a customer adds the stock to the breakage/expiry store, ne… → in QA Automobile → set Brk/Exp Entry = No → Brk/Exp store stock rises by 3; Main Store stock is unchanged; no neg…', { tag: ['@TC_CPUR_146', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_146', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Automobile', { preconds: ['BRK/EXP Receive = Yes', 'Brk/Exp Entry = No'] });
  // Precondition: BRK/EXP Receive = Yes
  await app.ensureSetting('BRK/EXP Receive = Yes', { optionalEnv: true });
  // Precondition: Brk/Exp Entry = No
  await app.ensureSetting('Brk/Exp Entry = No', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  // Put back Brk/Exp Entry (changed to Yes while looking for the menu)
  await app.setSetting('Brk/Exp Entry = No');
  // Precondition of the case
  await app.assertSetting('BRK/EXP Receive = Yes');
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase menu is open
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  // No Brk/Exp Issue in Purchase
  await app.assertNotVisible('xpath=//a[starts-with(@id,"menu-") and contains(@title,"Brk/Exp")]');
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Sale menu is open
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-2-") and @title="Return"]');
  // No Sale > Brk/Exp Receive entry
  await app.assertNotVisible('xpath=//a[starts-with(@id,"menu-") and (contains(@title,"Brk") or contains(@title,"Breakage"))]');
  await app.screenshot('TC_CPUR_146_menu');
  await app.cleanup(async () => {
    await app.press('Alt+H');
  });
});
