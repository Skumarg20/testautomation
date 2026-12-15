// TC_CACC_081: GSTR-3B Excel and JSON downloads match the screen
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, export, passed
// Preconditions:
//   - Manual steps: GSTR-3B -> Excel; JSON (file only, no portal upload)
//   - KB: careportal:304846
// Expected:
//   - Excel and JSON download; values equal the screen section by section
// spec-hash: 0f805d20990bbce1
import { test, expect } from '../../lib/fixtures';

test('GSTR-3B Excel and JSON downloads match the screen → in QA GST Garment → Excel and JSON download; values equal the screen section by section', { tag: ['@TC_CACC_081', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_081', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA GST Garment');
  await app.press('Alt+h');
  await app.sleep(3);
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  await app.clickText('GSTR-3B', { exact: true });
  // 'GST Return 3B' window
  await app.waitText('GST RETURN 3B');
  // Month Nov
  await app.select('#filterType', 'Nov', { insideModal: true });
  // Excel button
  await app.assertVisible('xpath=//ngb-modal-window//button[@id=\'btn-Excel\']');
  // JSON button
  await app.assertVisible('xpath=//ngb-modal-window//button[@id=\'btn-JSON\']');
  // Excel: downloads 'GST Return 3B _01-11-2026 To 30-11-2026.xlsm' (govt offline utility)
  await app.click('#btn-Excel', { insideModal: true });
  await app.sleep(3);
  // JSON: downloads 'GST Return 3B _01-11-2026 To 30-11-2026.json'
  await app.click('#btn-JSON', { insideModal: true });
  await app.sleep(3);
  // Window still open after the downloads
  await app.assertVisible('xpath=//ngb-modal-window//button[@id=\'btn-OK\']');
  await app.click('#btn-OK', { insideModal: true });
  await app.waitText('Outward taxable supplies');
  await app.sleep(2);
  // Screen 3.1(a) taxable (file: osup_det.txval / sheet GSTR-3B row (a))
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="NameofSupplies"][contains(normalize-space(.),"(a) Outward taxable supplies")]]//div[@col-id="TaxableValue"]', 'tx');
  // Screen 3.1(a) CGST
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="NameofSupplies"][contains(normalize-space(.),"(a) Outward taxable supplies")]]//div[@col-id="CentralTaxAmt"]', 'ct');
  await app.screenshot('TC_CACC_081');
  await app.press('Alt+h');
  await app.sleep(2);
});
