"""
Logic of ui_studio/envs.py (MargBooks environments) and the menu tree, used by Test Studio -- no browser, no MargBooks.

(The old tester UI on port 8777 and its HTTP tests were removed on 2026-12-15; Test Studio replaced it.)
"""
import json

import pytest

# ---------- page ----------

# ---------- meta (dropdown ka data) ----------

# ---------- test library ----------

# ---------- Excel / CSV import ----------

# ---------- UI ki bhasha ----------

HINGLISH = ["chalao", "chuno", "dabao", "karo", "kahan", "naya", "purane",
            "tumhara", "padho", "pehle", "likho", "jaake", "nahi hua",
            "koi nahi", "milta", "dikhega"]


# ---------- saadhi bhasha -> steps ----------

# ---------- environments (UAT / prod switch) ----------

@pytest.fixture
def clean_envs(tmp_path):
    """
    Har environment test apni alag file pe chale.

    Pehle sab ek hi config/environments.json share karte the -- ek test ki
    chhodi hui haalat agle test ko gira deti thi. Akele chalane par pass,
    saath me fail: aisa bug dhoondhna sabse mushkil hota hai.
    """
    from ui_studio import envs
    old = envs.FILE
    envs.FILE = tmp_path / "environments.json"
    envs.save(envs._blank())
    yield
    envs.FILE = old


# ---------- transaction form ke unche star ke kaam ----------

def test_grid_me_seedha_fill_karne_wala_koi_test_nahi_bacha():
    """
    Grid cell tab tak <input> banta hi nahi jab tak focus na ho. 'fill
    sale.qty_cell' isi wajah se hamesha fail hota tha.
    """
    from framework.case_loader import load_all
    bad = []
    for c in load_all():
        for s in c.steps:
            if s.get("action") == "fill" and str(s.get("target", "")).startswith(
                    ("sale.qty", "sale.mrp", "sale.product", "sale.amount")):
                bad.append(f"{c.id}: {s['target']}")
    assert not bad, ("ye tests grid me seedha fill kar rahe hain, jo kaam nahi "
                     f"karta -- add_item use karo: {bad}")


# ---------- menu tree (MargBooks ke sidebar jaisa) ----------

def test_menu_ka_dhaancha_asli_app_jaisa_hai():
    """Master > Inventory Master > Item -- jaisa MargBooks me hai."""
    from framework import menu_tree
    assert menu_tree.label_path("master.inventory.item") == \
        "Master > Inventory Master > Item"
    assert menu_tree.label_path("sale.bill") == "Sale > Bill"
    assert menu_tree.label_path("accounting.payment") == \
        "Accounting Trans. > Payment"


def test_purane_environments_json_ke_khali_khaane_bhar_jate_hain(tmp_path):
    """
    ASLI BUG: environments.json purane version me bana tha jisme user aur
    company likhe hi nahi jate the. UI me hamesha 'user —' dikhta raha,
    jabki .env me dono bhare the -- aur file ek baar ban jaye to us purani
    haalat me atki reh jati.
    """
    from ui_studio import envs
    from config.settings import settings
    old_file = envs.FILE
    envs.FILE = tmp_path / "old.json"
    envs.FILE.write_text(json.dumps({"active": "default", "envs": {"default": {
        "name": "default", "login_url": "https://accounts.margbooks.com",
        "app_url": "https://books5.margbooks.com",
        "user": "", "password": "", "company": ""}}}))
    settings.USER = settings.USER or "ajay@x.com"
    settings.COMPANY = settings.COMPANY or "TEST CO"
    try:
        e = envs.listing()["envs"][0]
        assert e["user"], "user khali reh gaya"
        assert e["company"], "company khali reh gayi"
    finally:
        envs.FILE = old_file


def test_bhari_hui_value_kabhi_nahi_badalti(tmp_path):
    """User ne jaan-boojh kar jo value daali hai, .env usse na dabaye."""
    from ui_studio import envs
    from config.settings import settings
    old_file = envs.FILE
    envs.FILE = tmp_path / "mine.json"
    envs.FILE.write_text(json.dumps({"active": "uat", "envs": {"uat": {
        "name": "uat", "login_url": "https://accounts.margbooks.com",
        "app_url": "https://uat.margbooks.com",
        "user": "mera@uat.com", "password": "p", "company": "UAT CO"}}}))
    settings.USER = "koi.aur@x.com"
    try:
        assert envs.listing()["envs"][0]["user"] == "mera@uat.com"
    finally:
        envs.FILE = old_file


# ---------- test edit / delete ----------

# ---------- allow writes ----------

def test_naya_environment_writes_ON_ke_saath_banta_hai(tmp_path):
    """
    Writes band rakhne se aadhe test SKIP ho jate the aur suite adhoori
    lagti thi. Ye QA ka tool hai aur demo company par chalta hai.
    """
    from ui_studio import envs
    old = envs.FILE
    envs.FILE = tmp_path / "new.json"
    try:
        envs.save(envs._blank())
        assert envs.listing()["envs"][0]["allow_writes"] is True
    finally:
        envs.FILE = old


