"""
Export the screen / menu / locator data the Python runner uses into JSON for the TypeScript library (pw/lib).

The TypeScript side never keeps its own copy of these tables: it loads pw/lib/data/*.json at run time, and this
script writes those files straight from the Python sources, so both runners always use the same data.

Run from the repository root after any change to framework/screens.py, pages/form_profile.py or
locators/margbooks.yaml:

    .venv/Scripts/python pw/tools/export_data.py      (the project venv: it has playwright + pyyaml)

Writes:
    pw/lib/data/screens.json      {"screens": SCREENS, "shortcuts": SHORTCUTS}            (framework/screens.py)
    pw/lib/data/locators.json     the registry sections of locators/margbooks.yaml
    pw/lib/data/form_fields.json  HEADER_FIELDS                                           (pages/form_profile.py)
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

import yaml  # noqa: E402  (already a dependency of the Python framework)

from framework.screens import SCREENS, SHORTCUTS  # noqa: E402
from pages.form_profile import HEADER_FIELDS  # noqa: E402

OUT = ROOT / "pw" / "lib" / "data"


def _write(name: str, data) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    p = OUT / name
    p.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {p.relative_to(ROOT)}")


def main() -> None:
    _write("screens.json", {"_source": "framework/screens.py (python pw/tools/export_data.py)",
                            "screens": SCREENS, "shortcuts": SHORTCUTS})
    reg = yaml.safe_load((ROOT / "locators" / "margbooks.yaml").read_text(encoding="utf-8")) or {}
    # only the sections: {section: {element: [selectors]}} (the file may carry other top-level keys)
    sections = {k: v for k, v in reg.items() if isinstance(v, dict)}
    _write("locators.json", {"_source": "locators/margbooks.yaml (python pw/tools/export_data.py)",
                             "sections": sections})
    _write("form_fields.json", {"_source": "pages/form_profile.py HEADER_FIELDS (python pw/tools/export_data.py)",
                                "fields": HEADER_FIELDS})


if __name__ == "__main__":
    main()
