// TC_CHEM_135: Salt-wise item search in the sale bill offers substitutes with stock
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, trade:pharma, salt, substitute, sales, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_PARA_500_A (stock 0), QA_PARA_500_B (stock 20), same salt
//   - Manual steps: Sale > Bill -> item cell -> switch the item list to Salt-wise (index on Salt) -> type QA_SALT_PARA
//   - KB: library case 'Check Agency Wise Billing, Salt Wise Billing, Substitute Wise Billing ...' has no expected result; CR 246 index option 9 = Salt; PosProcessOutComponent GET salt/list
//   - Open question: the key that opens substitute / salt-wise search in the web sale bill
// Expected:
//   - Both items of the salt are listed; QA_PARA_500_B can be picked as a substitute
// Destructive: yes
// spec-hash: 8b2e01c3be0de463
import { test, expect } from '../../lib/fixtures';

test('Salt-wise item search in the sale bill offers substitutes with stock → in QA Chemist → pick QA_PARA → pick QA_SALT_PARA → Both items of the salt are listed; QA_PARA_500_B can be picked as a s…', { tag: ['@TC_CHEM_135', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_135', createsData: false });
  await app.useCompany('QA Chemist');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_PARA', { insideModal: true });
  await app.sleep(2);
  // F8 Salt: salt-wise search
  await app.press('F8');
  await app.sleep(2);
  // Search the salt
  await app.fill('input#searchItems', 'QA_SALT_PARA', { insideModal: true });
  await app.sleep(3);
  // QA_PARA_500_A listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_PARA_500_A"]');
  // QA_PARA_500_B listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_PARA_500_B"]');
  await app.screenshot('TC_CHEM_135_salt');
  // Highlight QA_PARA_500_A
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_PARA_500_A"]', { insideModal: true });
  // F7 Substitute
  await app.press('F7');
  await app.sleep(3);
  // Substitute list offers QA_PARA_500_B
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="QA_PARA_500_B"]');
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="QA_PARA_500_B"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Close a batch window if it opened
  await app.press('Escape', { optional: true, note: 'Close a batch window if it opened' });
  await app.sleep(1.5);
  // QA_PARA_500_B placed in the row
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(normalize-space(),"QA_PARA_500_B")]');
  await app.screenshot('TC_CHEM_135');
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
