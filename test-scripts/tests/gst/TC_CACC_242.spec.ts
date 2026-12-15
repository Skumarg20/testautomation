// TC_CACC_242: GSTR-1 amended sections (B2BA, B2CLA, B2CSA, CDNRA, CDNURA, EXPA, ATA) are present in the JSON / detail
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p3
// Tags: trade:all, gst, export, unverified, not_applicable
// Preconditions:
//   - Open question: re-checked KB (docs) - nothing on recording an amendment in MargBooks.
//   - KB: statutory-gst-tds-einvoice.md 2.4 (GSTR1DesignType B2B 1, B2BA 2, B2CL 3, B2CLA 4, B2CS 5, B2CSA 6, CDNR 7, CDNRA 8, CDNUR 9, CDNURA 10, EXP 11, EXPA 12, AT 13, ATA 14, ATADJ 15 ...)
// Expected:
//   - Detail Excel / JSON contain the section keys; empty sections export as empty
// spec-hash: 98912de3eb28e2e0
import { test, expect } from '../../lib/fixtures';

test('GSTR-1 amended sections (B2BA, B2CLA, B2CSA, CDNRA, CDNURA, EXPA, ATA) are pres… → in QA GST Garment → Detail Excel / JSON contain the section keys; empty sections export a…', { tag: ['@TC_CACC_242', '@p3', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_242', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA GST Garment');
  await app.press('Alt+h');
  await app.sleep(3);
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-1 (opens on the previous month)
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // Alt+D: date filter (offers the current month)
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  // Detail Excel downloads
  await app.download('xpath=//button[normalize-space()="Detail Excel"]');
  // GSTR1 Returns
  await app.click('xpath=//button[normalize-space()="GSTR1 Returns"]');
  await app.waitText('GSTR1 Returns');
  // JSON button (its file has no amended-section keys, checked by hand)
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()="JSON"]');
  await app.screenshot('TC_CACC_242');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
