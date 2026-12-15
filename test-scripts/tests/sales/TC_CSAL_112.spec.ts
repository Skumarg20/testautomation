// TC_CSAL_112: Print a Sale Return Credit Note with a chosen format
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, sale-return, print, blocked
// Preconditions:
//   - Manual steps: Sale > Return list -> CN -> Enter -> Print -> Select Format -> Print (cancel at the browser dialog)
//   - KB: careportal:307450
// Expected:
//   - Print window offers the formats (Full-Page, Pharma Full Page, Landscape Full Page, Parameter-Page) with Preview and Print
//   - Preview shows the credit note (not checkable here: opens a PDF tab)
// Destructive: yes
// spec-hash: 5d598332962a2e06
import { test, expect } from '../../lib/fixtures';

test('Print a Sale Return Credit Note with a chosen format → in QA Pharma Distribution → open Sale Return → save → Print window offers the formats (Full-Page, Pharma Full Page, Landsca…', { tag: ['@TC_CSAL_112', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_112', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Pharma Distribution');
  // Sale > Return +
  await app.openScreen('sale_return');
  await app.sleep(2);
  // Date -> Party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_MH
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_MH"]', { insideModal: true });
  await app.press('Enter');
  // Bill Details popup
  await app.waitText('Returns of Bills');
  // Close it: return without a bill reference
  await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { insideModal: true });
  await app.sleep(3);
  // Type the item: the list shows its stock
  await app.press('Q', { note: 'Type the item: the list shows its stock' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('8');
  await app.sleep(2.5);
  // Item row QA_Item_GST18
  await app.click('xpath=//ngb-modal-window//div[@col-id="Product"][normalize-space()="QA_Item_GST18"]', { insideModal: true });
  // Take the item
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  // Batch QAB18
  await app.press('Enter', { note: 'Batch QAB18' });
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Return 3
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1);
  // 3 x 200 = 600.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"600.00")]');
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved: print popup
  await app.waitText('Format');
  // Close print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
  // Next return opens
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.press('Escape');
  await app.sleep(3);
  // Menu search icon (expands the side menu when it is collapsed)
  await app.click('xpath=//div[contains(@class,"searchType")]/span[contains(@class,"searchIcon")]');
  await app.sleep(1);
  // Menu search box opens Search All
  await app.click('xpath=//div[contains(@class,"searchType")]/input');
  await app.waitText('Search All');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Type to search"]', 'Return', { insideModal: true });
  // Sale / Return list
  await app.click('xpath=//ngb-modal-window//p[normalize-space()="Sale / Return"]', { insideModal: true });
  await app.waitText('Sale Return Credit Note List');
  await app.sleep(4);
  // Today's credit note (QA_Party_MH, 600.00) is listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and contains(.,"QA_Party_MH")]][.//div[@col-id="totaliteminvoice" and contains(.,"600.00")]]');
  // Select that credit note
  await app.click('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and contains(.,"QA_Party_MH")]][.//div[@col-id="totaliteminvoice" and contains(.,"600.00")]]//div[@col-id="tmp_LedgerName"]', { note: 'Select that credit note' });
  // Enter opens it
  await app.press('Enter');
  await app.waitText('Sale Return Credit Note');
  await app.sleep(3);
  // The credit note is shown
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST18")]');
  // P = Print
  await app.press('p');
  // Print window
  await app.waitText('Select Format');
  // Formats offered
  await app.assertOptions('#format', 'Full-Page | Pharma Full Page | Landscape Full Page | Parameter-Page');
  // Choose a format
  await app.select('#format', 'Pharma Full Page', { note: 'Choose a format' });
  // F Preview
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(normalize-space(),"Preview")]');
  // P Print
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(normalize-space(),"Print")]');
  await app.screenshot('TC_CSAL_112');
  // Esc Close (no printing here)
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Back to the dashboard
  await app.press('Alt+H');
  await app.sleep(4);
});
