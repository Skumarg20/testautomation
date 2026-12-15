// TC_OS_008: Converted bill totals
// Source YAML: test-cases/library/online_store.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: online_store   Priority: p2
// Tags: imported, unverified, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/online-store.md OS-20 (jira_vectordb.csv#MBC-16813, #MBC-17618; jira_vectordb.csv#950bc481, #27d35948)
// Expected:
//   - Bill net amount reconciles with the order Amount at the configured rate, with GST counted once (regression for MBC-16813 / MBC-17618). Exact rounding UNVERIFIED
// spec-hash: 77584211aec6a611
import { test, expect } from '../../lib/fixtures';

test('Converted bill totals → in QA GST Garment → Bill net amount reconciles with the order Amount at the configured ra…', { tag: ['@TC_OS_008', '@p2', '@online_store'] }, async ({ app }) => {
  app.meta({ id: 'TC_OS_008', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA GST Garment');
});
