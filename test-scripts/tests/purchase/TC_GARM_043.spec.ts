// TC_GARM_043: Variant row with qty 0 in the purchase window
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:garment, purchase, boundary, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: variant window -> S/Black qty 0 -> OK
//   - Open question: no KB rule; sale side silently dropped qty 0 in the live probe (sales-invoice SI-09). Re-check 2026-11-17: no rule for qty 0; related Done bugs only (jira:MBC-15942 parameter-window qty not reflected in the bill grid; support:MB-36410 save then says 'At least select one item')
// Expected:
//   - Row is not accepted (no zero-qty variant stored); record any message
// Destructive: yes
// spec-hash: 71b05d133eb4c82f
import { test, expect } from '../../lib/fixtures';

test('Variant row with qty 0 in the purchase window → in QA Garment → pick QA_Supplier → pick QA_Shirt → Row is not accepted (no zero-qty variant stored); record any message', { tag: ['@TC_GARM_043', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_043', createsData: false });
  await app.useCompany('QA Garment');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-G043-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Enter on Invoice Date (today)
  await app.press('Enter');
  await app.sleep(2);
  // Product: open Select Items
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Product: open Select Items' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  // QA_Shirt found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  // Enter on QA_Shirt opens the variant window
  await app.press('Enter', { target: 'input#searchItems', note: 'Enter on QA_Shirt opens the variant window' });
  await app.sleep(3);
  await app.waitText('Selected Product');
  // Qty 0
  await app.fill('#txt-qty-0', '0', { optional: true, insideModal: true });
  await app.click('role=button:Ok', { optional: true, insideModal: true });
  await app.sleep(2);
  // No QA_Shirt line with qty 0
  await app.assertNotVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and normalize-space()="0.00"]]');
  await app.screenshot('TC_GARM_043');
  await app.cleanup(async () => {
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
