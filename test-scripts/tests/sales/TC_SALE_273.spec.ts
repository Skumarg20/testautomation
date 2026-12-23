// TC_SALE_273: Share modified bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-159 (Ajay row 159)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Manual steps: Modify saved bill → share
//   - Needs: any trade
//   - Settings: Mode of Payment required in Sale = Yes (left Yes, see TC_SALE_295), Sale BackDate Billing = Yes
//   - Data: the latest sale bill in the list is a QA_Party_MH bill of QA_Item_GST5 x2 (made by TC_SALE_281/288/295)
// Expected:
//   - Latest bill should be shared
// Destructive: yes
// spec-hash: a67bf0c4487b3121
import { test, expect } from '../../lib/fixtures';

test('Share modified bill → in QA Pharma Distribution → open Dashboard → save → Latest bill should be shared', { tag: ['@TC_SALE_273', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_273', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Mode of Payment required in Sale = Yes', 'Sale BackDate Billing = Yes'] });
  // Precondition: Mode of Payment required in Sale = Yes
  await app.ensureSetting('Mode of Payment required in Sale = Yes', { optionalEnv: true });
  // Precondition: Sale BackDate Billing = Yes
  await app.ensureSetting('Sale BackDate Billing = Yes', { optionalEnv: true });
  await app.openScreen('dashboard');
  await app.assertSetting('Mode of Payment required in Sale = Yes');
  // Shortcut: Sale Bill List
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  // Let the list load
  await app.sleep(6);
  // Modify the latest bill (QA_Party_MH, QA_Item_GST5)
  await app.click('xpath=(//div[@role="row" and .//div[@col-id="tmp_LedgerName"]])[last()]//button[contains(@class,"edit")]');
  await app.waitText('QA_Item_GST5');
  await app.sleep(3);
  // Quantity of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.press('Control+A');
  // Change quantity to 3
  await app.press('3');
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"3.00")]');
  // Save the modified bill
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // New amount 150, 100 already paid
  await app.assertValue('[formcontrolname="BalanceAdjusted"]', '50.00');
  // SAVE the payment as it is
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved: print/share window
  await app.waitText('Select Format');
  // Share by WhatsApp offered for the modified bill
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(normalize-space(),"Whatsapp")]');
  await app.screenshot('TC_SALE_273');
  // Close without sending (WhatsApp cannot be used here)
  await app.press('Escape');
  await app.waitText('GST Invoice List');
  // List shows the modified amount 3 x 50
  await app.assertVisible('xpath=(//div[@role="row" and .//div[@col-id="tmp_LedgerName"]])[last()]//div[@col-id="totaliteminvoice" and contains(.,"150.00")]');
});
