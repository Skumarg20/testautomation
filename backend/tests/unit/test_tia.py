"""Unit tests for the post-deployment TIA scripts (ci/tia). No browser, no network, no app repos."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "backend" / "ci" / "tia"))

import impact  # noqa: E402
import shard  # noqa: E402
from tia_lib import History, glob_match  # noqa: E402

CFG = {
    "repos": {"web": {}, "api": {}},
    "unmapped_policy": "full",
    "kinds": {"db-schema": "global", "dependency": "global"},
    "ignore": ["*:**/*.md"],
    "globals": ["web:src/app/Layout/**"],
    "modules": {
        "masters": {"paths": ["web:src/app/Component/Master/**"]},
        "sales": {"depends_on": ["masters"], "paths": ["web:src/app/Component/Transaction/Sale*/**"],
                  "features": {"pos": {"paths": ["web:src/app/**/POS/**"], "select": {"title_regex": "POS"}}}},
        "reports": {"depends_on": ["sales"], "paths": ["web:src/app/Component/Report/**"]},
    },
    "keyword_rules": [{"words": ["salebill"], "module": "sales"}],
}


def run(files, cfg=CFG):
    imp = impact.Impact(cfg)
    for f in files:
        imp.add_file(f.pop("repo", "web"), {"kinds": ["code"], **f})
    imp.propagate(2)
    return imp


def test_glob_double_star_and_braces():
    assert glob_match("src/app/a/b/c.ts", "src/**/c.ts")
    assert glob_match("src/c.ts", "src/**/c.ts")
    assert glob_match("x/Foo.SPEC.ts", "**/*.{spec,test}.ts")   # case-insensitive
    assert not glob_match("src/app/x.ts", "src/*.ts")


def test_direct_and_transitive_indirect():
    imp = run([{"path": "src/app/Component/Master/item.ts"}])
    assert imp.modules["masters"]["level"] == "DIRECT"
    assert imp.modules["sales"]["level"] == "INDIRECT"
    assert imp.modules["reports"]["level"] == "INDIRECT"      # depth 2


def test_global_path_kind_and_ignore():
    assert run([{"path": "src/app/Layout/menu.ts"}]).global_reasons
    assert run([{"path": "package.json", "kinds": ["dependency"]}]).global_reasons
    imp = run([{"path": "docs/readme.md"}])
    assert not imp.global_reasons and not imp.modules and imp.ignored


def test_unmapped_is_never_silently_ignored():
    imp = run([{"path": "src/app/Nowhere/x.ts"}])
    assert imp.unmapped and imp.global_reasons            # policy full -> full regression


def test_unmapped_falls_back_to_mapped_parent_folder():
    imp = run([{"path": "src/app/Component/Report/new/deep/x.ts"}])
    assert imp.modules["reports"]["level"] == "DIRECT"   # the glob already covers sub-folders
    cfg = {**CFG, "modules": {**CFG["modules"], "reports": {"paths": ["web:src/app/Component/Report/*.ts"]}}}
    imp = run([{"path": "src/app/Component/Report/new/x.ts"}], cfg)
    assert imp.modules["reports"]["level"] == "INDIRECT" and imp.unmapped


def test_feature_level_and_keyword():
    imp = run([{"path": "src/app/x/POS/pos.ts"}])
    assert imp.modules["sales"]["features"] == {"pos"} and not imp.modules["sales"]["all_features"]
    imp = run([{"repo": "api", "path": "db/usp_SaleBill_Save.sql"}])
    assert imp.modules["sales"]["level"] == "DIRECT" and imp.warnings


def _t(i, company, est, writes=True, serial=False):
    return {"id": f"T{i}", "company": company, "est_s": est, "creates_data": writes,
            "changes_settings": False, "serial": serial}


def test_shared_isolation_keeps_each_company_on_one_slot():
    tests = [_t(i, c, 60) for i, c in enumerate(["A"] * 6 + ["B"] * 3 + ["C"] * 3)] + [_t(99, "A", 10, serial=True)]
    plan, serial, owners = shard.shard_wave(tests, ["1", "2", "3"], "shared", False)
    for comp in "ABC":
        assert len({s for s, ts in plan.items() for t in ts if t["company"] == comp}) == 1
    assert [t["id"] for t in serial] == ["T99"]


def test_per_user_isolation_balances_by_duration():
    tests = [_t(i, "A", 60) for i in range(9)]
    plan, _, _ = shard.shard_wave(tests, ["1", "2", "3"], "per_user", False)
    assert sorted(len(v) for v in plan.values()) == [3, 3, 3]


def test_history_flaky_and_ema():
    h = History()
    h.record("X", "passed", 100, "r1")
    h.record("X", "flaky", 50, "r2")
    assert h.data["tests"]["X"]["avg_s"] == 85.0
    assert h.recently_bad("X") and h.flaky_rate("X") == 0.5
