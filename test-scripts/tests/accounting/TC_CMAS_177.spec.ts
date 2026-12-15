// TC_CMAS_177: TDS amount in the voucher equals expense x rate
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, calculation, unverified, hand-written, not-run-yet
// Preconditions:
//   - Settings: Enable TDS = Yes; TDS calculate on = Taxable Value; TDS Round Off = Yes
//   - Data: QA_TDS category 2%, party linked; expense 10,050
//   - KB: user-tds-ims-loyalty-scheme.md#3-4 (tdsAmt = expAmt * tdsRate / 100, optional round-off to whole rupee; limitCrossed when the category threshold is reached); onedrive BRD - TDS module fields requirment and business rules (TDS Master Table) (re-checked)
//   - Open question: re-checked KB - the TDS BRD sheet refers to thresholds/rates in its TDS Master Table but the round-off rule was not in the retrieved text.
// Expected:
//   - TDS = 201 (201.00 rounded to whole rupee when TDS Round Off = Yes)
// Sources: backend/knowledge/control_room.yaml (Enable TDS qa computer_hardware Yes, TDS calculate on, TDS Round Off); user-tds-ims-loyalty-scheme.md#3-4
// FIXME: No QA TDS category (2%) and linked party exist, and the voucher TDS fields are not recorded in any spec; the round-off rule is an open question in the case
import { test, expect } from '../../lib/fixtures';

test('TDS amount in the voucher → QA GST Computer Hardware, Enable TDS = Yes, TDS calculate on = Taxable Value, TDS Round Off = Yes → expense 10,050 for a party in a 2% TDS category → TDS 201 (10,050 x 2% = 201.00)', { tag: ['@TC_CMAS_177', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'No QA TDS category (2%) and linked party exist, and the voucher TDS fields are not recorded in any spec; the round-off rule is an open question in the case');
  app.meta({ id: 'TC_CMAS_177', createsData: true });
  await app.useCompany('QA GST Computer Hardware');
  await app.ensureSetting('Enable TDS = Yes');
  await app.ensureSetting('TDS calculate on = Taxable Value');
  await app.ensureSetting('TDS Round Off = Yes');
});
