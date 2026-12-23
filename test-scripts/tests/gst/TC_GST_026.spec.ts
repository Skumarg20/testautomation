// TC_GST_026: Party without GSTIN (B2C) lands in B2C Large/Small, not B2B
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-10 (question)
//   - Data: QA_Party_Debtor (no GSTIN, Uttar Pradesh); QA_Party_Registered (GSTIN 09AAACR1234A1Z1) has a B2B bill today
// Expected:
//   - Bill to a party without GSTIN is listed in GSTR-1 B2C(Small) Invoices - 7 (blank GSTIN/UIN), not in B2B Invoices
// Destructive: yes
// spec-hash: 5c2a113b58d56e81
import { test, expect } from '../../lib/fixtures';

test('Party without GSTIN (B2C) lands in B2C Large/Small, not B2B → in QA GST Pharma Distribution → save → go to /report/gst/gstr1 → Bill to a party without GSTIN is listed in GSTR-1 B2C(Small) Invoices…', { tag: ['@TC_GST_026', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_026', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Pharma Distribution');
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_GST12 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST12 (opens the item list)' });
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
  await app.press('2');
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QAB1"]');
  // Take batch QAB1
  await app.press('Enter', { note: 'Take batch QAB1' });
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Quantity 1
  await app.press('1');
  await app.press('Enter');
  // Go to the next empty line
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Tax Info: CGST 6.00
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.00"]');
  // Invoice Value 112.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 112.00"]');
  // Save
  await app.press('F10');
  // Saved: print window
  await app.waitText('Select Format');
  await app.press('Escape');
  // A new bill opens
  await app.waitText('Select Party');
  // Report > Statutory Report > GSTR-1
  await app.goto('/report/gst/gstr1');
  await app.waitText('B2B Invoices');
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('#toDateFilter', '{today}', { insideModal: true });
  // Period = today
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // Select the B2C(Small) row
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[@col-id="Particulars"][contains(.,"B2C(Small)")]', { note: 'Select the B2C(Small) row' });
  // Enter on B2C(Small): bills of unregistered parties
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Receiver Name');
  // The bill of QA_Party_Debtor (no GSTIN) is under B2C(Small)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Debtor"]]');
  await app.screenshot('TC_GST_026');
  // Back to GSTR-1
  await app.press('Escape');
  await app.waitText('B2B Invoices');
  // Select the Taxable row
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[@col-id="Particulars"][contains(.,"Taxable")]', { note: 'Select the Taxable row' });
  // Enter on B2B Taxable Sales
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Receiver Name');
  // B2B lists the registered party
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Registered"]]');
  // The unregistered party is not in B2B
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Debtor"]]');
});
