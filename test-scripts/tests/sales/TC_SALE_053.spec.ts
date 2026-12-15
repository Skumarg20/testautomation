// TC_SALE_053: Delete Sale Return
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-011 (Stock row 12)
//   - Group: Stock effect
//   - Manual steps: Delete return entry
//   - Needs: any trade
//   - Data: none needed; the steps create the return they delete
// Expected:
//   - Stock is reduced again (reversal of return)
// Destructive: yes
// spec-hash: 29a01cfe4bbc7dec
import { test, expect } from '../../lib/fixtures';

test('Delete Sale Return → in QA Pharma Distribution → save → Stock is reduced again (reversal of return)', { tag: ['@TC_SALE_053', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_053', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Pharma Distribution');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Side menu Purchase (resets the open group)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]');
  await app.sleep(1);
  // Side menu Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]');
  await app.sleep(1);
  // Sale > Return + (new return)
  await app.click('xpath=//a[@title="Return" and starts-with(@id,"menu-")]/following-sibling::a[contains(@class,"addLInks")][1]');
  await app.waitText('Sale Return Credit Note');
  await app.sleep(3);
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
  // Stock before the return
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST18"]]//div[@col-id="Opening"]', 'stock0', { note: 'Stock before the return' });
  // Take the item
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  await app.sleep(1.5);
  // Batch QAB18
  await app.press('Enter', { note: 'Batch QAB18' });
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Return 7 (distinct amount 1400.00)
  await app.press('7');
  await app.press('Enter');
  await app.sleep(1);
  // 7 x 200 = 1,400.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"1,400.00")]');
  // Cr. Note number of this return
  await app.readValue('[formcontrolname="entryNo"]', 'crno');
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
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_MH"]', { insideModal: true });
  await app.press('Enter');
  await app.waitText('Returns of Bills');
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
  // Stock after the return is higher by 7
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST18"]]//div[@col-id="Opening"]', '{ctx.stock0+7}', { note: 'Stock after the return is higher by 7' });
  await app.screenshot('TC_SALE_053_after_return');
  // Close the item list
  await app.press('Escape');
  await app.sleep(1.5);
  // Leave the return
  await app.press('Escape');
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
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
  // Our return is listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.crno}"]]');
  // Row is QA_Party_MH
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.crno}"]][.//div[@col-id="tmp_LedgerName" and contains(.,"QA_Party_MH")]]');
  // Focus our return row first (the row menu acts on the focused row)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.crno}"]]//div[@col-id="entryNo"]');
  // Focused row is our return
  await app.assertVisible('xpath=//div[@role="row"][contains(@class,"ag-row-focus") or contains(@class,"ag-row-selected")][.//div[@col-id="entryNo" and normalize-space()="{ctx.crno}"]]');
  // Row menu of our return
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.crno}"]]//div[@col-id="1"]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  // Delete
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.crno}"]]//a[contains(@class,"dropdown-item") and normalize-space()="Delete"]');
  await app.waitText('Do you want to delete this Cr Note No.- {ctx.crno}');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(4);
  // Return gone from the list
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.crno}"]]');
  // New return, only to look at the stock
  await app.press('F2', { note: 'New return, only to look at the stock' });
  await app.sleep(4);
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
  // Stock is reduced again: back to the value before the return
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST18"]]//div[@col-id="Opening"]', '{ctx.stock0}', { note: 'Stock is reduced again: back to the value before the return' });
  await app.screenshot('TC_SALE_053');
  // Close the item list
  await app.press('Escape');
  await app.sleep(1.5);
  // Leave the return
  await app.press('Escape');
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
});
