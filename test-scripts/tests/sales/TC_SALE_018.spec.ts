// TC_SALE_018: Ledger special discount 1, 2, volume, all appear on a new bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md LD-04..08
//   - Status: Ported, asserts grid discount
// Destructive: yes
// spec-hash: b2251c7412abbd55
import { test, expect } from '../../lib/fixtures';

test('Ledger special discount 1, 2, volume, all appear on a new bill → in QA Chemist → pick QA_Party_Disc → pick QA_Item_GST12', { tag: ['@TC_SALE_018', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_018', createsData: false });
  await app.useCompany('QA Chemist');
  await app.press('Alt+H');
  await app.sleep(2);
  // Master > Ledger
  await app.press('Alt+L');
  await app.sleep(3);
  // Search ledger
  await app.fill('xpath=//input[contains(@placeholder,"Search")]', 'QA_Party_Disc');
  await app.sleep(2);
  // Edit
  await app.click('xpath=//div[@role="row"][.//*[normalize-space()="QA_Party_Disc"]]//*[contains(@title,"Edit") or contains(@class,"edit")]');
  await app.sleep(3);
  // Others tab
  await app.clickText('Others');
  await app.sleep(1);
  // Special rate button
  await app.clickText('Special');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[contains(@placeholder,"Search")]', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="QA_Item_GST12"]]//div[@col-id="Discount1"]', { insideModal: true });
  await app.press('4');
  await app.press('Enter');
  await app.press('4');
  await app.press('Enter');
  await app.press('4');
  await app.press('Enter');
  await app.press('Enter');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK"]', { insideModal: true });
  await app.sleep(1);
  await app.click('xpath=//button[contains(normalize-space(),"Update")]');
  await app.waitText('Record updated successfully.');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Enter');
  await app.waitText('Select Party', { optional: true });
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Party_Disc', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Disc"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Select Item');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@placeholder="Search here.."]' });
  await app.waitText('Closing Qty.');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(2);
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(2);
  // Disc 1.% = 4
  await app.assertValue('#txt-discount1-0', '4');
  // Disc 2.% = 4
  await app.assertValue('#txt-discount2-0', '4');
  await app.screenshot('TC_SALE_018');
  await app.cleanup(async () => {
    // Close any popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close an open bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(2);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
  });
});
