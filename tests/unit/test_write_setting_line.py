"""Write: a Control Room setting line ("set setting "X" to "Y"") checked against the Control Room's own rows."""
from ui_studio import grammar, script


def _one(line):
    return grammar.check([line])["results"][0]


def test_setting_line_is_understood_and_checked():
    r = _one('set setting "Vat On MRP" to "yes"')
    assert r["status"] == "ok" and r["kind"] == "setting" and r["label"] == "Vat On MRP" and r["value"] == "Yes"
    assert _one('Setting: Vat On MRP = No')["status"] == "ok"


def test_repeated_label_needs_a_number_except_the_known_sale_row():
    assert _one('set setting "Ask Party in Retail Billing" to "Ask"')["label"] == "Ask Party in Retail Billing #1"
    bad = _one('set setting "Calculation Type in Sale" to "Inclusive"')
    assert bad["status"] == "bad" and "#1" in bad["suggest"][0]
    assert _one('set setting "Calculation Type in Sale #3" to "Inclusive"')["status"] == "ok"


def test_unknown_setting_or_option_is_red_with_a_suggestion():
    bad = _one('set setting "Ask Party Retail" to "Ask"')
    assert bad["status"] == "bad" and any("Ask Party in Retail Billing" in s for s in bad["suggest"])
    bad = _one('set setting "Vat On MRP" to "Maybe"')
    assert bad["status"] == "bad" and "No, Yes" in bad["why"]


def test_it_becomes_ensure_setting_in_the_code_and_the_run():
    code = script.generate("t", "Sale", "me", ['set setting "Vat On MRP" to "Yes"', "Open Sale Bill"])["code"]
    assert "await ensureSetting(page, 'Vat On MRP = Yes');" in code
    steps = script.to_steps(code)["steps"]
    assert (steps[0]["action"], steps[0]["value"]) == ("ensure_setting", "Vat On MRP = Yes")
