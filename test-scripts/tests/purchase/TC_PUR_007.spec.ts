// TC_PUR_007: Click On Plus + F2 Button
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md PC-002 (Purchase checklist row 2)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Needs: any trade
// Expected:
//   - New Blank Page Render + Load un saved bill (Last 3 days)
// spec-hash: 0a49e0c60ba6e9a7
import { test, expect } from '../../lib/fixtures';

test('Click On Plus + F2 Button → in QA Automobile → New Blank Page Render + Load un saved bill (Last 3 days)', { tag: ['@TC_PUR_007', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_007', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Automobile');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Bill (list)
  await app.click('xpath=//a[starts-with(@id,"menu-3-0-") and @title="Bill"]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // Create (F2) from the list
  await app.press('F2');
  // A new blank purchase bill opens (supplier list first)
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(2);
  // Blank bill with the cursor on the date
  await app.assertVisible('input[id^="txtbillDate"]:focus');
  // No party yet
  await app.assertValue('[formcontrolname="ledgerName"]', '');
  // Empty item grid
  await app.assertVisible('xpath=//div[contains(@class,"ag-row") and @row-index="0"]//div[@col-id="itemLinkID" and normalize-space(.)=""]');
  await app.screenshot('TC_PUR_007_f2');
  // Leave the empty bill
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // (+) next to Purchase > Bill
  await app.click('xpath=//a[starts-with(@id,"menu-3-0-") and @title="Bill"]/following-sibling::a[contains(@class,"addLInks")]');
  // The entry window opens directly (supplier list first)
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(2);
  // Purchase Bill entry window ready for a new bill
  await app.assertVisible('input[id^="txtbillDate"]:focus');
  await app.assertText('Purchase Bill');
  await app.screenshot('TC_CPUR_002_plus');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
