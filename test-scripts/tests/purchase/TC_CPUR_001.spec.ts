// TC_CPUR_001: Create/F2 on Purchase > Bill shows the choice Import Purchase Bill or Enter Manually
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "14-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, positive, ui, passed
// Preconditions:
//   - Settings: none (default purchase settings)
//   - Manual steps: Purchase > Bill -> Create (or F2)
//   - KB: careportal:296545#0, careportal:309567#0, careportal:309514#0
//   - Data: QA_Supplier
// Expected:
//   - A pop-up offers two options: Import Purchase Bill (Upload & Auto Read Invoice) and Enter Manually (Start Manual Entry)
//   - Choosing Start Manual Entry opens the Purchase Bill entry window with the cursor on the party / Invoice No.
// spec-hash: eb43526db9e57d13
import { test, expect } from '../../lib/fixtures';

test('Create/F2 on Purchase > Bill offers Import or Enter Manually → QA Computer Hardware → Alt+H → side menu Purchase > Bill → Create/F2 → supplier list first → QA_Supplier, Enter → pop-up: Import Purchase Bill (Upload & Auto Read Invoice) and Enter Manually (Start Manual Entry) → Start Manual Entry → pop-up closed, cursor on Invoice No.', { tag: ['@TC_CPUR_001', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_001', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(4);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Bill (list)
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  await app.sleep(5);
  // Create/F2
  await app.press('F2');
  // The supplier list comes first
  await app.waitText('Select Party');
  await app.sleep(2);
  // Supplier QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Choice pop-up
  await app.waitText('How would you like to create your purchase bill?');
  // Option 1: Import Purchase Bill
  await app.assertVisible('xpath=//*[normalize-space()="Import Purchase Bill"]');
  // Upload & Auto Read Invoice
  await app.assertVisible('xpath=//button[normalize-space()="Upload & Auto Read Invoice"]');
  // Option 2: Enter Manually
  await app.assertVisible('xpath=//*[normalize-space()="Enter Manually"]');
  await app.screenshot('TC_CPUR_001');
  // Start Manual Entry
  await app.clickText('Start Manual Entry', { insideModal: true });
  await app.sleep(2);
  // Pop-up closed
  await app.assertNotVisible('xpath=//*[normalize-space()="How would you like to create your purchase bill?"]');
  // Cursor on Invoice No.
  await app.assertVisible('[formcontrolname="entryNo"]:focus');
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
