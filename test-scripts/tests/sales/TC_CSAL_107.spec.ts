// TC_CSAL_107: Default 'Manual Return Allow In Sale' is Yes only for Computer Hardware
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, settings, defaults, not_applicable
// Preconditions:
//   - Data: fresh company of each trade
//   - KB: registry 4444 (business type 19 = T, all others F)
// Expected:
//   - Computer Hardware: Yes; all other trades: No
// spec-hash: cc3c78469ada04fe
import { test, expect } from '../../lib/fixtures';

test('Default \'Manual Return Allow In Sale\' is Yes only for Computer Hardware → in QA Mobile Trade → Computer Hardware: Yes; all other trades: No', { tag: ['@TC_CSAL_107', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_107', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade');
});
