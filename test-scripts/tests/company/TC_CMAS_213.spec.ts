// TC_CMAS_213: Modify company details with F3 and Update (F10)
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: CORE
// Tags: trade:all, positive, hand-written, not-run-yet
// Preconditions:
//   - Data: CHEMIST AUTOMATION (AGENT) or QA Automobile only; restore the original value after
//   - Manual steps: Profile icon -> Edit (F3) -> change Address line 2 -> Update (F10)
//   - KB: careportal:309136 ('Record updated successfully')
// Expected:
//   - 'Record updated successfully'; profile shows the new address
// Sources: careportal:309136; backend/knowledge/masters_admin.yaml (profile)
// FIXME: The company Profile edit screen (field ids, F3/F10 buttons) is not recorded in any spec or knowledge file; editing a company profile must be restored exactly, so it is not written from guesses
import { test, expect } from '../../lib/fixtures';

test('Modify company details → Profile icon → Edit (F3) → change Address line 2 → Update (F10) → "Record updated successfully" → profile shows the new address', { tag: ['@TC_CMAS_213', '@p1', '@company'] }, async ({ app }) => {
  test.fixme(true, 'The company Profile edit screen (field ids, F3/F10 buttons) is not recorded in any spec or knowledge file; editing a company profile must be restored exactly, so it is not written from guesses');
  app.meta({ id: 'TC_CMAS_213', createsData: true });
  await app.useCompany('QA GST Automobile');
});
