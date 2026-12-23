// TC_CMAS_193: Creating a branch creates its ledger under Branch / Divisions
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: CORE
// Tags: trade:all, positive, hand-written, not-run-yet
// Preconditions:
//   - Data: throwaway head-office company only (creating a branch adds a company)
//   - Manual steps: Branch List -> Create -> branch QA_Branch_1 with GSTIN -> save
//   - KB: company-and-platform-masters.md#3-6 (ledger named after the branch in group 'Branch / Divisions', station Others; mirror ledger in the branch); jira:MBC-16194 (Done), jira:MBC-15488 (Done)
//   - Answered from KB: jira:MBC-16194 - when a new branch is created its ledger is created automatically in the Head Office and the Head Office ledger is created in the new branch; MBC-15488 - the ledger takes the branch name.
// Expected:
//   - Ledger QA_Branch_1 appears under Branch / Divisions in the head office
// Sources: company-and-platform-masters.md#3-6; jira:MBC-16194, MBC-15488
// FIXME: Creating a branch adds a company; company creation is not allowed (QA companies only)
import { test, expect } from '../../lib/fixtures';

test('Branch creates its ledger → Branch List → Create → QA_Branch_1 with GSTIN → save → ledger QA_Branch_1 under Branch / Divisions in the head office', { tag: ['@TC_CMAS_193', '@p1', '@company'] }, async ({ app }) => {
  test.fixme(true, 'Creating a branch adds a company; company creation is not allowed (QA companies only)');
  app.meta({ id: 'TC_CMAS_193', createsData: true });
  await app.useCompany('QA GST Billing General');
});
