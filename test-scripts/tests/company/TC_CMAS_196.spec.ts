// TC_CMAS_196: Create a branch transfer from head office to a branch
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: CORE
// Tags: trade:all, positive, hand-written, not-run-yet
// Preconditions:
//   - Data: head office with a branch (throwaway)
//   - Manual steps: Branch Transfer -> Create -> Select Branch For Transaction List -> branch -> items -> save
//   - KB: careportal:308290 (Stock Issue for a local branch, Sale Bill for an out-of-state branch); careportal:308290#0 re-checked
//   - Answered from KB: careportal:308290 - Branch Transfer (Master > Branch Master > Branch Transfer) automatically generates Stock Issues for local branches and Sale Bills for out-of-state branches.
// Expected:
//   - A Stock Issue is made for a same-state branch, a Sale Bill for another state
// Sources: careportal:308290
// FIXME: Needs a branch company; creating branches/companies is not allowed (QA companies only)
import { test, expect } from '../../lib/fixtures';

test('Branch transfer → head office with a branch → Branch Transfer → Create → branch → items → save → Stock Issue (same state) / Sale Bill (other state)', { tag: ['@TC_CMAS_196', '@p1', '@company'] }, async ({ app }) => {
  test.fixme(true, 'Needs a branch company; creating branches/companies is not allowed (QA companies only)');
  app.meta({ id: 'TC_CMAS_196', createsData: true });
  await app.useCompany('QA GST Billing General');
});
