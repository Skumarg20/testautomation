// TC_MCAU_052: Purchase Bill: the same serial typed twice in one serial window is refused
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:mobile, trade:computer, purchase, negative, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: serial window Qty 2 -> row 1 'IMEI-7777', row 2 'IMEI-7777' -> OK
//   - Open question: message text for an in-window duplicate. Re-check 2026-11-17: code only ('Duplicate Serial' path in shared-child-components.md section 3, CheckDplicateParaMultiSerialNumberItemwise); no docs source
//   - KB: shared-child-components.md section 3 (purchase.serialnowise.component.ts:455 computes duplicates inside nodedata; multi check via CheckDplicateParaMultiSerialNumberItemwise)
// Expected:
//   - Second identical serial is flagged and the window does not close
// Destructive: yes
// spec-hash: d6f1deb68725c88f
import { test, expect } from '../../lib/fixtures';

test('Purchase Bill: the same serial typed twice in one serial window is refused → in QA Computer Hardware → pick QA_Item_Serial → save → Second identical serial is flagged and the window does not close', { tag: ['@TC_MCAU_052', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_052', createsData: true });
  await app.useCompany('QA Computer Hardware');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QAS52-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Store: Main Store
  await app.press('Enter', { target: 'input[id^="txtStore"]', optional: true });
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_Serial', { insideModal: true });
  await app.waitText('QA_Item_Serial');
  await app.sleep(2);
  // Pick QA_Item_Serial (serial item)
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_Serial (serial item)' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Serial entry window opens
  await app.waitText('Generate Auto Items Serial Numbers');
  await app.sleep(1.5);
  // Serial 1: E{now}
  await app.fill('#paramPredefineConfigLinkid1text-0', 'E{now}', { insideModal: true });
  await app.sleep(0.4);
  await app.press('Enter');
  await app.sleep(0.8);
  // Serial cell of row 2
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="1"]//div[@col-id="paramPredefineConfigLinkid1text"])[1]', { insideModal: true });
  await app.sleep(0.8);
  // Serial 2: E{now}
  await app.fill('#paramPredefineConfigLinkid1text-1', 'E{now}', { insideModal: true });
  await app.sleep(0.4);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.sleep(1);
  // Save the serials
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(2);
  // Second identical serial flagged
  await app.waitText('Duplicate');
  await app.screenshot('TC_MCAU_052');
  // Close alert
  await app.press('Enter', { optional: true });
  await app.sleep(1);
  // Serial window still open
  await app.assertText('Generate Auto Items Serial Numbers');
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
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
