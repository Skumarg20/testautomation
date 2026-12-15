# MargBooks knowledge base: index

Built on 2026-12-03 from code-kb (the three indexed repos: `margbookscoreapi` .NET API + procs + `.claude/docs`, `newmarg-webangular20` Angular app, `margweblogin` sign-in app; plus registry, docs, Jira and careportal). Written in three passes: a first pass (8 area files), a deep pass (new `screens_index`, `messages`, `api_rules`, `login` files; area files extended), a completeness pass (25 more screens, coverage recomputed, this index), and an extra pass (8 files in `knowledge/extra/`, 171 screens for the routes no area file covered, plus 29 routes code-kb had not returned before). **No browser was opened and nothing was checked live in the last two passes**: a UI crawl was running and MargBooks allows one tab per login. Lines ending in `# unverified` were inferred or only partly seen.

All 20 YAML files (12 in `knowledge/`, 8 in `knowledge/extra/`) parse with `yaml.safe_load` and contain no `\x08` characters (checked 2026-12-03, after the extra pass).

## Files

Area files share one layout: `area`, `summary`, `screens[]` (name, route, menu, purpose, fields, grid_columns, buttons, messages, flows, rules), `settings[]` (id, name, values, default, effect), `known_issues`, `test_ideas`, `sources`. Some have extra top-level sections (named below).

| File | Covers | Screens | Fields | Screen messages | Settings | Routes covered* | Known issues | Test ideas | `# unverified` lines |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `sale.yaml` | Sale Bill editor (shared by every sale document), Challan, Order, Quotation, Return CN, Return Challan, Brk/Exp Receive, Stock Issue, Counter Sale, POS, Drafts, Fast Scanning, Rate-Diff CN/DN, MargMart, Mode of Payment, **BOM Material Issue, Sale Analysis, Loyalty Setup**. Extra: `entry_screen_factories`, `tab_captions`, `grid_columns`, `list_columns`, `shortcuts`, `pos_route`, `save_checks` | 22 | 49 | 39 | 45 | 37 | 28 | 22 | 85 |
| `purchase.yaml` | Purchase Bill list/editor, Challan, Order (approval), Return DN, Return Challan, Stock Receive, Quotation, Brk/Exp Issue (+ Challan), Price Diff, Drafts, Import, **Pending Challan/Order/Quotation report, BOM Material Receive**. Same extra sections as sale | 15 | 39 | 13 | 24 | 31 | 15 | 18 | 40 |
| `inventory.yaml` | Item list/create (full createForm), Multi Unit, opening stock, Unit, HSN, Category, Salt, Store, Rack, Agency, Manufacturer, Multi Group, price lists, Store Transfer, Physical Stock, One-to-Many/Many-to-One, Stock Summary (all titles), Barcode Generation / Print Barcode, Rack Management, BOM master, **Batch Master, Tax Category, Combo Pack, Reorder, Narcotic/NDPS, Gross Profit, Shortage, Stock Dump/Parameter/Serial filters** | 36 | 123 | 15 | 43 | 72 | 25 | 21 | 30 |
| `accounts.yaml` | Ledger, Account Group, ledger opening, vouchers (Receipt, Payment, Contra, DN, CN, Journal) with header/grid/keys, Voucher List, Bill Adjustment, PDC, Pay In Slip / Cheque Clearance, Outstanding, Ledger report, Cash/Bank Book, Day Book, Daily Cashbook, Cheque Book, credit limit, **Cost Centre, Sale Type, Purchase Type, TDS, Party Special Rate, Party Agency Discount, Bank Reconciliation, Bank Statement, Cash Transfer, Group Summary, Books of Account** | 33 | 148 | 30 | 28 | 48 | 15 | 24 | 86 |
| `gst_reports.yaml` | GSTR-1/2/3B/4/9/9A, 2A/2B reco, GST Tax Register, E-Invoice flow, E-Way Bill window, GST classification (B2CL/B2CS/HSN/3B), Internal Audit, Day Book, TB, P&L, Balance Sheet, Sale/Purchase Register | 22 | 67 | 6 | 26 | 21 | 21 | 27 | 20 |
| `masters_admin.yaml` | Company list, organisation/branch, menu tree, utilities, dashboard, users/roles, **User Power ids 1-8, 15, 32, 33, 35, 40, 49, 50, 52-54, 94**, profile, financial year (New FY flow), backup, Recycle Bin, transaction locking, merge, import/export, invoice templates, message templates, area/route/station/transport, M.R. | 34 | 61 | 34 | 35 | 45 | 26 | 25 | 49 |
| `login.yaml` | The sign-in app: 11 routes (no guards), two-step Sign In, OTP login, device PIN, MFA, IP restriction modals, company list, forgot password, Sign Up + business-type step, hand-off `/login?c=` | 12 | 26 | 35 | 4 | 17 | 9 | 9 | 16 |
| `control_room.yaml` | Control Room screen and popups, how saving works, business types; **76 detailed settings** and a **catalogue of all 548 dropdowns** (options + current value in each of the 16 QA companies). **460 of 548 rows now have a registry id** (205 bound by a design row/registry card, the rest inferred and marked). ~330 rows have per-trade defaults, ~390 have an effect. Explains the bindCode -> fieldId binding (`ControlRoomDesignData`, `Helper.services getControlSource`). `transaction_sections` = parents 501-517 | 8 | 23 | 4 | 76 + 548 | 2 | 19 | 20 | 539 |
| `trades.yaml` | What a business type changes: `trade_enum` (TradeEnum + helper checks), `code_branches` (50 code branches by trade, file:line), `captions_by_trade`, `control_room_defaults_by_trade` (30 settings), `trade_feature_matrix` (29 features x 8 trades), trade screens (batch picker, parameter/serial windows, chemist masters, Revise MRP) | 21 | 52 | 11 | 47 | 23 | 14 | 24 | 61 |
| `api_rules.yaml` | Server-side rules per transaction (9 sections: common, sale bill, sale return, purchase bill, purchase return, challans, orders/quotations, vouchers, item and ledger master): endpoints, save sequence, server checks with verbatim texts, what the server does NOT check, stock and ledger effect, modify/delete effect, what to verify after save/delete | - | - | - | - | - | 10 | 13 | 16 |
| `messages.yaml` | 84 message entries by area (common CRUD, sale, purchase, stock, vouchers, masters, templates, GST/e-invoice, login, server API): verbatim text + where used. **26 have `text: null`** (constant known, text not in code-kb). The ~140 message rows inside screens are pointed to, not copied | - | - | 84 | - | - | - | - | 22 |
| `screens_index.yaml` | **All 405 routes** (391 web app, 14 sign-in app; the last 29 appended from `extra/routes_more.yaml`): full URL, component, title, area, routing file:line, menu path when known, `covered_by`. Also the 27 lazy-module mount paths, the MenuMaster tree (partial), rights flags, bill-type and voucher dataType numbers | - | - | - | - | 405 listed | - | - | 16 |

### `extra/` files (extra pass, 2026-12-03)

Same screen shape as the area files (`area`, `summary`, `screens[]`, `sources`); no `settings`, `known_issues` or `test_ideas` sections. Written from code-kb only (no browser). `routes_more.yaml` also has `routes` (same shape as the `screens_index.yaml` routes; all 29 are now appended there), `mounts`, `menu_rows` and `not_found`.

| File | Covers | Screens | Fields | Screen messages | Routes covered* | `# unverified` lines |
|---|---|---:|---:|---:|---:|---:|
| `extra/masters_a.yaml` | Dashboard (home), ABHA patient screens, admin support (feedback list, notifications, user activity, menu URLs, email mapping), barcode label designer, Branch Transfer, company registration details, Getting Started, Home Delivery, Item Library import (selection / library / scan barcode), Country master, payment device integration/switch, IMS report (IQVIA) | 25 | 84 | 42 | 25 | 33 |
| `extra/masters_b.yaml` | Membership master, Split Database (/mstr), Approval Process, Tally/Busy migration and Tally export, Company Wise Daily Summary, Online Store (dashboard, create, item lists), Ease Of Gst, MargPay registration, Multi-Editing window, Other Products, Payroll (7 routes), PharmaNxt register / item search | 25 | 100 | 21 | 25 | 53 |
| `extra/masters_c.yaml` | PharmaNxt item details / salt search, print-template designer (3 routes), Data Management under /setup (Rearrange, Cost Reposting, Design Template, Health Checkup, Split Database, Download From Server), Support module (subscriptions, email, feedback, mapping, restore, SMS notification, support ticket, user activity) | 23 | 48 | 15 | 23 | 25 |
| `extra/inventory_more.yaml` | Item Master in report/store mode (Item Ledger, NDPS, T.B., Store Item List), Agency General / Item Wise Discount, purchase Fast Scanning list, challan-order detail, pending challan/order result, batch-wise item stock, branch reorder, Combine Report, Custom Reports Analysis, rate comparison / prestock, stock and sales analysis template designers, E-Way Bill branch address, BOM list | 22 | 61 | 8 | 22 | 25 |
| `extra/login_more.yaml` | App shell, User mapped company list (/user-company, unverified mount), public pages (about, contact, features, downloads, pricing, terms), Data Sync, DB setting, Google/Outlook/Yahoo e-mail callbacks, invoice Preview link, Subscription, Payment Status, Email Verification, New Password | 19 | 23 | 30 | 21 | 21 |
| `extra/accounts_more.yaml` | MargPay merchant / pending upload, stop billing, day closure approval, closing day report, Group master, Multi Currency, agency-wise outstanding (+ detail), M.R. Collection (selection + result), patient outstanding, missing/duplicate/cancelled bill report, loyalty point report, BOM report, sales promotion report (also at /report/ratecomparision/:type), pay-in slip posted, schedule payment | 19 | 52 | 11 | 19 | 26 |
| `extra/sale_purchase_gst_more.yaml` | E-Commerce item mapping, CRM prescription reminder, Mode of Payment month/bill drill-downs, template sales report + designer, bill re-save utility, ERP-to-ERP order/cart, Nepal VAT reports (activity record, sale/purchase registers, VAT summary), GST tax clubbing | 14 | 49 | 11 | 14 | 23 |
| `extra/routes_more.yaml` | The 29 routes found for the old "no search returned" gap: GSTR-3, GSTR-9 / VAT returns / GSTR-4 open, E-Way Bill report, report template wizard, template group summary, Mode Of Payments filter/report, Nepal CBMS, TDS + 26Q, sales promotion selection, scheduler report (3), patient outstanding bill-wise, PDC pay-in slip, ModifyProcessOutComponent (5 routes), Unit master, party multi-address, party item incentive, collaborative item map, Revised MRP On Tax Charge | 24 | 11 | 0 | 29 | 18 |

Extra totals: 171 screens, 428 fields, 138 screen messages, 224 `# unverified` lines. 21 screens have no menu, 51 have no fields and 107 have no messages: many entries are thin (route, purpose, a few fields).

\* Routes covered = routes in `screens_index.yaml` whose URL or component is named in that file's `screens` (`covered_by` uses paths relative to `knowledge/`, e.g. `extra/masters_a.yaml`). A route can be covered by several files. **405 of 405 routes are now covered by at least one file** (228 of 376 before the extra pass; 253 were not covered before the completeness pass). The 148 previously uncovered routes are covered by the extra files; of the 29 new routes, 24 have their own screen in `extra/routes_more.yaml` and 5 (`/report/modeofpay/:type/:urldata` and four ModifyProcessOutComponent routes) are only named in a screen's purpose. Covered does not mean deep: see the gaps below.

## Business type -> trade

`CompanyMaster.bustype`, Lookup 1001. There are **18 ids: 1-17 and 19; there is no 18** (business-type-matrix.md and `MargDBManager.CreateCompanyPawerDataTradewise`, MargDBManager.cs:1790-1808). Company Create offers only the 8 active ids (CompanyStaticData.cs:34).

| id | Trade | Active | QA companies | What the trade switches on (main points) |
|---:|---|:-:|---|---|
| 1 | Accounting | no | - | base values |
| 2 | Automobile | yes | qa_automobile, qa_gst_automobile | Parameters wise Inventory 4202 T, item merge 4341/4342 T, Salt 5 F, Rack 21 F, Default Billing Rate 4113 = 5; seeded GroupMaster + ParameterConfiguration |
| 3 | Billing [General] | yes | qa_billing_general, qa_gst_billing_general | no batch/expiry (116 F), D.L. 91 F, 4028 F, Customer Name 4154 T, back/future date 4200/4201/4513/4514 T, Ask Party 2370 = 0, 160 = 0 then 1 (v5.1) |
| 4 | Book [Author/Publisher] | no | - | base values |
| 5 | Chemist [Pharmacy] | yes | qa_chemist, qa_gst_chemist | batch, 2354 Inclusive, Narco 102 T, Doctor/Patient/Prescription 4041-4043 T, Sale Challan 4012 / Order 4050 / BRK-EXP 4016/4055 F, 180/292 = 3 M.R.P., 4002 = 1, Ask Party 0, Rack F, no automatic free scheme; 'Patient Name' captions; no Station Master (unverified); IMS menu |
| 6 | Excize [Dealers] | no | - | appears in default lines of the catalogue |
| 7 | Fmcg Distributors [Mrp Wise] | no | - | base values |
| 8 | Garment | yes | qa_garment, qa_gst_garment | parameters 4202 T, Barcode Required 103 = 4 Parameter wise, Barcode Mgmt 4065 T, Default Qty 4097 = 1, Pattern 4108 = 1001, Discount parameter wise 4339 T, Sales Promotions 4161 T, negative 151 = 2, Multi Unit 2303 F |
| 9 | Hotel & Resorts | no | - | base values |
| 10 | Jewellery | no | - | appears in default lines of the catalogue |
| 11 | Mandi [Addhat] | no | - | base values |
| 12 | Mobile Trade | yes | qa_mobile_trade, qa_gst_mobile_trade | parameters/serial 4202 T, negative 151 = 2, Multi Unit 2303 F, merge T |
| 13 | Pharma Distribution [Batch] | yes | qa_pharma_distribution, qa_gst_pharma_distribution | batch, Free qty in sale 188 T, Narco 102 T, Party Wise Special Discount 4141 T, Mode of Payment in sale 2368 F, 160 = 0, Multi Unit F; IMS menu |
| 14 | Pharma Manufacturing [Batch] | no | - | base values |
| 15 | Ply/Carpet [Feet/Mtr Wise] | no | - | base values |
| 16 | Restaurant [Table Wise] | no | - | base values |
| 17 | Supermarket/Grocery | yes | qa_grocery, qa_gst_grocery | MRP-wise batch (batchLinkID 99999999999, 'M.R.P' prompt), 2354 Inclusive, 4154 T, Ask Party 0, 116 F, 160 = 0, 4113 = 3 M.R.P. (migrations) |
| 19 | Computer Hardware | yes | qa_computer_hardware, qa_gst_computer_hardware | parameters/serial 4202 T, Enable TDS 4048 T, Manual Return Allow In Sale 4444 T, Multi Unit F |

Client checks (trades.yaml `trade_enum`): `checkIsChemistOrPharmaBusType` is true for 3/5/13/17 (multi-unit qty conversion); report code reads the profile as type 5 or 13 in places (ReportBLL.cs:1100,1454,1475). Batch trades: 5, 13 (17 MRP-wise). Parameter/serial trades: 2, 8, 12, 19.

## How a test writer should use the files

1. **Find the screen**: look up the URL or menu in `screens_index.yaml` (`url`, `menu`, `covered_by`). If `covered_by` names a file, open that file's `screens` entry.
2. **Read the screen entry** in the area file: fields (ids, required, max length, which setting and which trade), buttons/keys, flows, messages, rules. For sale/purchase also read `entry_screen_factories` (page heading, save message constant, bill-no label), `grid_columns` (which Control Room setting shows each column) and `save_checks`.
3. **Get the exact setting** in `control_room.yaml`: the `settings_catalogue` row gives the on-screen label (`element` = `select#ddl<bindCode>`), the options, the registry id and the **current `qa:` value per QA company**. `qa:` is the QA company's value now, not the product default; a case that needs another value must set it (`set_setting` / `ensure_setting`) and restore it.
4. **Check the trade** in `trades.yaml` (`trade_feature_matrix`, `code_branches`, `control_room_defaults_by_trade`) - does the trade hide the field, change the caption or the default?
5. **Expected texts**: use the verbatim text from the screen entry or `messages.yaml`. When it says `text: null` / "text not in code-kb", assert on the presence of a toast/popup only, or capture the text on screen first. Never invent a text.
6. **After save / delete**: `api_rules.yaml` says what changes in stock and ledgers, what the server checks (and does not), and what to verify (list row, stock, outstanding, ledger).
7. Treat any line ending `# unverified` as a hypothesis: confirm it on screen before a case depends on it.

## Contradictions found and fixed (first pass, still valid)

13 conflicts were settled in the first review (116 isExpiaryDate, 103 Barcode Required values, 4124, 4141, 4449, 286, 160, 4028, 4161, trades.yaml routes, out-of-FY date message, 292 vs 180 counter-sale rate, purchase Invoice No. vs Entry No.). Later passes added these corrections:
- POS route is `/transaction/postransfer` (transaction.module.ts:200; CR 4093 'POS?' default F); Counter Sale has no route (TransactionMapper 18).
- Brk/Exp Issue Challan route is `/purchase/brkexpissuechallan`, not `/purchase/brkexpissue/challan`.
- E-way settings 4073/4075 default 50000.00.
- Stock Summary route `/report/stocksummary/:type`; PDC and Cheque Book routes replaced.
- `/sale/matissue` is the **Bill of Material Issue** list (BillofMaterialIssue factory afterUpdatereturnUrl), not a generic "material issue".
- `screens_index.yaml`: the five `/` root rows were wrongly titled "Payment Voucher"; now Dashboard / App shell / User mapped company / Sign In / Sign Up.
- Open conflicts: 4140/4141 labels are the opposite of how code uses them (marked CONFLICTING in control_room.yaml); MBC-4562 (patient/doctor mandatory only with narcotic items and no party DL) vs the code note that validators are cleared when narcotic items exist.

## Remaining gaps (honest list)

**Coverage**
- Every route in `screens_index.yaml` now names a covering file, but the 171 `extra/` screens were written from code-kb only and many are thin: 51 have no fields, 107 no messages, 21 no menu, and 224 lines are `# unverified`. Required flags, on-screen labels, grid columns and save/delete texts of these screens need a live capture. No test case uses the routes in `extra/routes_more.yaml` yet.
- Route lines still not returned by code-kb: transaction.module 192, 202, 208-210, 213-214 (the docs only say lines 185-214 hold the stocklist variants, resave-billlist, readport, Custompreview and billofmaterial); other.masters.module 140, 160, 162-165, 170, 172, 176, 183, 185-186, 188; ledger.module 36-46 (the LedgerListComponent card has no route). So there may be more routes than the 405 listed.
- `/collaborative/item`: the screen card names MultigroupMasterComponent, the docs name CollaborativeItemMapComponent (kept as unverified).
- Mount paths: usermapped.module is `/user-company` per modules-flow.md but not confirmed (Modules.md points to app-routing.module.ts:173, which is `/home` HomeComponent in the index); the composed child URLs of margweblogin's login-routing / registration-routing (e.g. `/login/login`) were not seen.
- MenuMaster tree: only part of 538 rows; most leaf linkids are missing (Accounting Trans., Inventory Trans., Daily Cashbook, CRM, Banking, Data Management, Online Store) and the menu text of linkid 367634512 (`/report/statutory/tds`) was not seen. `extra/routes_more.yaml` `menu_rows` adds 15 linkid -> URL rows.

**Messages**
- The Angular `AlertMsg` block (global.ts ~18900-19900) and the server `StringResource` en-US.xml are **not indexed**. About 30+ constants have no text: deleteConfirmation (only a comment), deleteProhibited, Transactionlock, DrCrMisMatch, Denied, saleBillDateCheck, BomissueSaved/Updated, PrimaryLimit, ValidFromCheque/ToCheque/ChequeCount, validPdc*, FinYearAlter, nolicense, EInvoice*, DrugLiExp, SaveChanges, Finyeardatewarning, saveRecord (cut off), StoreError (cut off), and the ErrBusinessRule* / duplicate bill-no / ledger-delete server texts. No message constants were found for the sign-in app.
- Save/delete toasts for many masters and vouchers come only from careportal and stay unverified.

**Control Room**
- 88 of 548 catalogue rows still have no id; 55 are unnamed `#N` Yes/No rows in purchase/return/BRK-EXP/stock sections. 193 ids are inferred (same option list or 4xxx = fieldId pattern), marked `# unverified`. Live `qa:` values were not re-read in the last two passes.
- Configure sub-window texts, User Power ids 9-14, 16-31, 41-48, 51, 55-93, >94, session-timeout (4004) values, captcha/lockout attempt count are unknown.

**Screens read only shallowly**
- New entries from the completeness pass list fields and APIs but most `required` flags, labels and menus are unverified; grid columns of server-driven reports (Stock Summary, Day Book, Group Summary, Books of Account, Narcotic, Shortage) are sent by the server and need a live capture.
- Sale Bill column list after Rate, list-screen columns after Date/Party, purchase `browserShortCut` beyond the approval block, Sale Quotation / Stock Issue / Brk-Exp Receive Challan / Purchase RateDiff CN factories, garment/mobile grid variants.
- Item Advance Info labels, Edit Outstanding columns, GST expense/TDS popup, Contra/Journal posting rules, Counter Sale / Stock Transfer / Physical Stock server rules, challan-to-bill reversal.
- E-Way Consolidated / Part-B handlers, GSTR-4 buttons, GSTR-3B layout, B2CL limit amount, M.R. master route, Narration master (none found), dashboard tiles, invoice design fields, QR-code login pairing.
- Trades: TradeEnum name for 19, print-template names for garment/mobile/automobile, business-type change branches after supermarket, several backend branches seen only by file:line, Automobile vehicle/job-card screens (none found).

**Open questions needing a live check**
- 4444 Manual Return Allow In Sale (registry T for 19, no row in QA Mobile Trade, TC_CSAL_107); 4584 Calculation type missing on QA GST Grocery; grocery Barcode Required label "mrp wise"; Counter Sale availability does not follow 4103; Party Special Rate direct route `/partymaster/sepical-rate-master` likely breaks (docs static inference).

## Related files
- `knowledge/case_review.md`: the test cases in `test-cases/trades/*.yaml` checked against this knowledge, plus behaviours no case covers yet.
- `config/control_room.json`, `config/qa_baseline/*.json`: where the catalogue's QA values came from.

### `e2e_scenarios/` and `e2e_specs/` (kept 2026-12-15)

Scenario tables (37 files) and test plans (36 files) from the removed Python e2e project (`e2e_scripts/`). Many
test cases cite them as `e2e_scripts/scenarios/<name>.md` or `e2e_scripts <name>.md`: read
`knowledge/e2e_scenarios/<name>.md` / `knowledge/e2e_specs/<name>.md`. See `e2e_scenarios/README.md`.
