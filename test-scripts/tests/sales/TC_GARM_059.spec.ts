// TC_GARM_059: Search box in the sale variant window filters variants (e.g. 'Red')
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:garment, sales, search, unverified, passed
// Preconditions:
//   - Manual steps: variant window -> type 'Red' in 'Search here..'
//   - Open question (re-check 2026-11-17): the design only shows the 'Search here..' box; which columns it searches (all parameter values or only the first) is not in KB (UI_Design_Parameter_window.docx#1 and jira results silent)
//   - KB: PWI_Phase1_v1.5.docx#3.1 (Search here.. box at top of the sale popup)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size; item MRP 400, Sale Rate 350) with variants from purchase QA-SH1 (QA_Supplier): 11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330
// Expected:
//   - Only Red variants remain (the search matches any column: Color, Size, Barcode)
// spec-hash: d948c48cf5b09309
import { test, expect } from '../../lib/fixtures';

test('Search box in the sale variant window filters variants (e.g. \'Red\') → in QA Garment → open Sale Bill → pick QA_Shirt → Only Red variants remain (the search matches any column: Color, Size…', { tag: ['@TC_GARM_059', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_059', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Garment');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  // QA_Shirt found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  // Enter on QA_Shirt opens its variant list
  await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  // Type Red in Search here..
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Red', { insideModal: true });
  await app.sleep(2);
  // Red/M row stays
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Red"]]//div[@col-id="BarCode"]');
  // Black row filtered out
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]]//div[@col-id="BarCode"]');
  // Blue row filtered out
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Blue"]]//div[@col-id="BarCode"]');
  // White row filtered out
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="White"]]//div[@col-id="BarCode"]');
  await app.screenshot('TC_GARM_059');
  await app.cleanup(async () => {
    // Close any open popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the bill without saving
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
