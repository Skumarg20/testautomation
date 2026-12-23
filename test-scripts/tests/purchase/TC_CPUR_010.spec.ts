// TC_CPUR_010: Purchase BackDate BIlling default is No for every trade except Billing [General]
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, settings, passed
// Preconditions:
//   - Data: a freshly created company of each trade (Control Room untouched)
//   - Manual steps: Control Room > search 'Back' -> read 'Purchase BackDate BIlling'
//   - KB: registry setting 4201 live default: business type 3 (Billing) ^^^^^^T, all others ^^^^^^F; jira:MBC-376
//   - Crawl: CHEMIST AUTOMATION (AGENT) currently shows Yes (changed from default)
//   - Checked here for the Computer trade only (QA Computer Hardware)
// Expected:
//   - Billing [General] shows Yes; Chemist, Pharma, Grocery, Garment, Mobile, Computer, Automobile show No
// spec-hash: ef9cc6488ae166cb
import { test, expect } from '../../lib/fixtures';

test('Purchase BackDate BIlling default is No for every trade except Billing [General] → in QA Computer Hardware → Billing [General] shows Yes; Chemist, Pharma, Grocery, Garment, Mobil…', { tag: ['@TC_CPUR_010', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_010', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.sleep(3);
  // Computer trade: default No (registry 4201: only Billing [General] is T)
  await app.assertSetting('Purchase BackDate BIlling = No');
  await app.screenshot('TC_CPUR_010');
});
