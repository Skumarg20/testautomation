// TC_PUR_035: GST: return of items at each slab (0, 5, 12, 18, 28), intra- vs inter-state supplier
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, boundary, unverified, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-16 (KB careportal_enriched_v5.csv#60c2f693 (GSTR-3B ITC section exists); expected tax value UNVERIFIED)
//   - Group: J14a Purchase return (Purchase > Return)
// Expected:
//   - Purchase Return against bill QA-P1 (QA_Supplier, intra-state): lines 12% 8,000.00, 5% 2,000.00, exempt 4,000.00; CGST = SGST = 530.00 (480 + 50 + 0), no IGST, value 15,060.00 = the original bill's tax and total
// spec-hash: c95b5be7e219b1b6
import { test, expect } from '../../lib/fixtures';

test('GST: return of items at each slab (0, 5, 12, 18, 28), intra- vs inter-state sup… → in QA GST Computer Hardware → Purchase Return against bill QA-P1 (QA_Supplier, intra-state): lines…', { tag: ['@TC_PUR_035', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_035', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(3);
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Return
  await app.fill('input[placeholder="Type to search"]', 'Return', { insideModal: true });
  await app.sleep(2);
  // Open Purchase / Return
  await app.click('xpath=//p[normalize-space()="Purchase / Return"]', { insideModal: true });
  await app.waitText('Create/F2');
  await app.sleep(2);
  // F2: new Purchase Return Debit Note
  await app.press('F2');
  await app.sleep(3);
  // How would you like to create...? -> Start Manual Entry (shown only sometimes)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.waitText('Select Party');
  await app.sleep(2);
  // QA_Supplier (registered, Uttar Pradesh = company state)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  // Bill Details: Returns of Bills = Single
  await app.waitText('Returns of Bills');
  await app.sleep(1);
  await app.waitText('Bill Details');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.waitText('Loading Bills');
  await app.sleep(2);
  await app.assertText('Bill No. : QA-P1');
  // Tick QA_Item_GST12 (12%) (the window remembers earlier ticks)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//span[@ref="eValue"][normalize-space()="QA_Item_GST12"]]//span[contains(@class,"ag-icon-checkbox-unchecked")][not(contains(@class,"ag-hidden"))]', { optional: true, insideModal: true, timeoutMs: 4000 });
  await app.sleep(0.5);
  // QA_Item_GST12 is ticked
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//span[@ref="eValue"][normalize-space()="QA_Item_GST12"]]//span[contains(@class,"ag-icon-checkbox-checked")][not(contains(@class,"ag-hidden"))]');
  // Tick QA_Item_GST5 (5%) (the window remembers earlier ticks)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//span[@ref="eValue"][normalize-space()="QA_Item_GST5"]]//span[contains(@class,"ag-icon-checkbox-unchecked")][not(contains(@class,"ag-hidden"))]', { optional: true, insideModal: true, timeoutMs: 4000 });
  await app.sleep(0.5);
  // QA_Item_GST5 is ticked
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//span[@ref="eValue"][normalize-space()="QA_Item_GST5"]]//span[contains(@class,"ag-icon-checkbox-checked")][not(contains(@class,"ag-hidden"))]');
  // Tick QA_Item_Exempt (0%) (the window remembers earlier ticks)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//span[@ref="eValue"][normalize-space()="QA_Item_Exempt"]]//span[contains(@class,"ag-icon-checkbox-unchecked")][not(contains(@class,"ag-hidden"))]', { optional: true, insideModal: true, timeoutMs: 4000 });
  await app.sleep(0.5);
  // QA_Item_Exempt is ticked
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//span[@ref="eValue"][normalize-space()="QA_Item_Exempt"]]//span[contains(@class,"ag-icon-checkbox-checked")][not(contains(@class,"ag-hidden"))]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(4);
  // Line QA_Item_GST12 amount 8,000.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID"][contains(.,"QA_Item_GST12")]]//div[@col-id="DisplayAmount"][contains(normalize-space(.),"8,000.00")]');
  // Line QA_Item_GST5 amount 2,000.00
  await app.assertVisible('xpath=//div[@row-index="1"][.//div[@col-id="itemLinkID"][contains(.,"QA_Item_GST5")]]//div[@col-id="DisplayAmount"][contains(normalize-space(.),"2,000.00")]');
  // Line QA_Item_Exempt amount 4,000.00
  await app.assertVisible('xpath=//div[@row-index="2"][.//div[@col-id="itemLinkID"][contains(.,"QA_Item_Exempt")]]//div[@col-id="DisplayAmount"][contains(normalize-space(.),"4,000.00")]');
  // CGST = 6% of 8000 (480) + 2.5% of 2000 (50) + 0 on exempt = 530, as on the original bill
  await app.assertVisible('xpath=//div[normalize-space(text())="CGST"]/following-sibling::div[1][contains(normalize-space(.),"530.000")]');
  // Tax Info SGST 530.000
  await app.assertVisible('xpath=//div[normalize-space(text())="SGST"]/following-sibling::div[1][contains(normalize-space(.),"530.000")]');
  // No IGST for an intra-state supplier
  await app.assertNotVisible('xpath=//div[normalize-space(text())="IGST"]/following-sibling::div[1][not(contains(.,"0.000"))]');
  // Return value 15,060.00 = original bill QA-P1
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(normalize-space(.),"15,060.00")]');
  await app.screenshot('TC_PUR_035');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the unsaved purchase (Escape may already have asked to exit)
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the party list of the next new bill
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the empty bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(2);
  });
});
