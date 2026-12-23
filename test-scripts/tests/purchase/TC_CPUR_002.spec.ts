// TC_CPUR_002: Purchase > Bill (+) quick-create opens the entry window directly
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "14-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, positive, ui, unverified, passed
// Preconditions:
//   - Manual steps: Click the (+) sign next to Purchase > Bill in the side menu
//   - Open question: re-checked KB - Purchase_Import_v1.0 shows the 'Purchase Bill 1' tab with an 'F11 - Import' field and an 'Upload Purchase Bills' modal, but no doc says whether (+) shows an Import / Manual choice first.
//   - KB: careportal:309567#0 (Go to Purchase > Bill or press (+) sign); Purchase_Import_v1.0.docx#1 (re-checked)
// Expected:
//   - The Purchase Bill entry window opens (route /transaction) ready for a new bill
// spec-hash: d3f2d121e716416f
import { test, expect } from '../../lib/fixtures';

test('Purchase > Bill (+) opens the entry window directly → QA Automobile → dashboard → Purchase > Bill list → Create (F2) → supplier list → Esc → blank bill (cursor on date, no party, empty grid) → leave → (+) next to Purchase > Bill → supplier list → Esc → Purchase Bill entry window (route /transaction) ready for a new bill', { tag: ['@TC_CPUR_002', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_002', verifiedOn: '2026-11-19', createsData: false });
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
  // Expected: the entry window is the route /transaction (14-Dec review: the old script did not check the route)
  if (!app.failed) expect(app.page.url(), 'Purchase Bill entry window route').toContain('/transaction'); // TODO live: confirm the route
  await app.screenshot('TC_CPUR_002_plus');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
