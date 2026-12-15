// TC_CHEM_200: Sale Return configuration: Batch or Item wise Last Deal in Return & BRK/EXP and its Expiry & MFG block
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:chemist, trade:pharma, returns, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Settings > Control Room > Sale Return configuration
//   - KB: onedrive CONTROL_ROOM_CATEGORIZATION_1.0.8.xlsx 10.3 (Sale Return configuration rows incl. 'Expiry & MFG', 'Free Quantity calculate in Sale Return & BRK/EXP', 'Batch or Item wise Last Deal in Return & BRK/EXP' = Batchwise, 'Batch Window Index on' = FIFO Date)
// Expected:
//   - These rows are present in the Sale Return configuration with the listed defaults
// Destructive: yes
// spec-hash: b7985300ebea29f9
import { test, expect } from '../../lib/fixtures';

test('Sale Return configuration: Batch or Item wise Last Deal in Return & BRK/EXP and… → in QA Chemist → These rows are present in the Sale Return configuration with the list…', { tag: ['@TC_CHEM_200', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_200', createsData: false });
  await app.useCompany('QA Chemist');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.assertSetting('Batch or Item wise Last Deal in Return & BRK/EXP = Batchwise');
  await app.assertSetting('Batch Window Index on #1 = FIFO Date');
  // Row present (value read only)
  await app.assertSetting('Free Quantity calculate in Sale Return & BRK/EXP', { optional: true });
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
  });
});
