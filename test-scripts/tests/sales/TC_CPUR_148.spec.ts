// TC_CPUR_148: Brk/Exp Receive default differs by trade (No for Chemist)
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, settings, passed
// Preconditions:
//   - Data: new company of each trade
//   - Manual steps: Control Room -> read the BRK/EXP receive related setting (registry 4055)
//   - Answered from KB: registry setting 4055 is 'BRK/EXP Receive' (design name); live default F for business type 5 (Chemist) and T for the others.
//   - KB: registry setting 4055 live default ^^^^^^T for all business types except 5 (Chemist) ^^^^^^F; registry setting 4055 name 'BRK/EXP Receive' (subgroup 86)
//   - Company: QA Billing General (Billing/General trade, not Chemist); only this trade's half of the expectation is checked here
// Expected:
//   - Chemist shows No; the other trades show Yes
// spec-hash: efa0b4eb0775193e
import { test, expect } from '../../lib/fixtures';

test('Brk/Exp Receive default differs by trade (No for Chemist) → in QA Billing General → Chemist shows No; the other trades show Yes', { tag: ['@TC_CPUR_148', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_148', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Billing (General) trade: BRK/EXP Receive defaults to Yes (Chemist: No)
  await app.assertSetting('BRK/EXP Receive = Yes');
});
