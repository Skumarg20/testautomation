// TC_GRBI_399: Same item added twice in grocery sale bill (Item merge in sale not defined for 17 / 3)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, settings, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Indicate if Item Repeated in Bill at default; Item merge in sale (4342) exists only for business types 2, 8, 12, 19
//   - Manual steps: Sale > Bill -> add item X qty 1 -> add item X qty 1 again (by name and by barcode scan)
//   - KB: registry setting 4342 (byBusinessType 2,8,12,19 = T, base none); business-type-matrix.md (39 ids vary)
//   - Open question: for 17/3 does a repeated scan add a second line or increase quantity (barcode scan path merges qty: CALC-INV-01 'Sale merge: quantity = existing + DefaultQty x conversion')? Re-check 2026-11-17: the live Billing crawl does show 'Item merge in sale' (select#ddl4342) = No and 'Indicate if Item Repeated in Bill' = No for a Billing company, so 4342 is offered for type 3; careportal:296690 defines the repeat options (Indicate = indication only, Follow Strictly = no further billing); see TC_GRBI_112 (merge per jira:MBC-17850).
// Expected:
//   - Typed entry adds a second line (with the repeat indication when that setting is on); a repeated barcode scan increases quantity on the existing line
// Destructive: yes
// spec-hash: 3592243ee73f398f
import { test, expect } from '../../lib/fixtures';

test('Same item added twice in grocery sale bill (Item merge in sale not defined for… → in QA Grocery → pick QA_Party_Debtor → Typed entry adds a second line (with the repeat indication when that…', { tag: ['@TC_GRBI_399', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_399', createsData: false });
  await app.useCompany('QA Grocery');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2);
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST5"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-1', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST5"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-1' });
  await app.press('1', { target: '#txt-quantity-1' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-1', '1');
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-1' });
  await app.sleep(2);
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")])[1]');
  // Second line for the same item
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")])[1]');
  await app.assertNoText('Error');
  await app.screenshot('TC_GRBI_399');
  await app.cleanup(async () => {
    // Leave the bill (Esc)
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    // Close the party list of the next bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
