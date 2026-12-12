"""Regression checks for the OAS Vietnamese UI. No emulator is required."""
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

import pytest

from module.config.config_menu import ConfigMenu
from module.config.config_model import ConfigModel
from module.server.i18n import I18n

ROOT = Path(__file__).resolve().parents[1]
VI = I18n.load_additions()["vi-VN"]


def test_catalog_keeps_original_locales_and_keys():
    catalogs = I18n.load_additions()
    assert {"zh-CN", "en-US", "vi-VN"} <= catalogs.keys()
    assert catalogs["zh-CN"].keys() <= VI.keys()
    assert all(isinstance(value, str) and value.strip() for value in VI.values())
    assert not any(re.search(r"[\u3400-\u9fff]", value) for value in VI.values())
    assert VI["捌层"] == "Tầng 8"
    assert VI["Overview"] == "Tổng quan"


def test_menu_fields_options_and_help_are_translated():
    model = ConfigModel(config_name="template")
    keys = set()
    for group, tasks in ConfigMenu().menu.items():
        keys.add(group)
        keys.update(tasks)
        if group == "Tools":
            continue
        for task in tasks:
            groups = model.script_task(task)
            assert groups, task
            for name, fields in groups.items():
                keys.add(re.sub(r"_\d+$", "", name))
                for field in fields:
                    keys.add(field["name"])
                    if field.get("description"):
                        keys.add(field["description"])
                    for option in field.get("enumEnum", []):
                        if not str(option).isdecimal():
                            keys.add(str(option))
    assert not keys.difference(VI), keys.difference(VI)


def test_qt_defaults_and_catalog():
    config = ROOT / "module/config"
    settings = json.loads((config / "argument/setting-template.json").read_text(encoding="utf-8"))
    assert settings["language"] == "Tiếng Việt"
    catalog = ET.parse(config / "i18n/vi_VN.xml")
    assert catalog.getroot().attrib["language"] == "vi_VN"
    assert all(m.findtext("translation") for m in catalog.iter("message"))
    assert (config / "i18n/vi_VN.qm").stat().st_size > 0


def test_qt_translation_switch():
    qt = pytest.importorskip("PySide6.QtCore")
    from module.gui.fluent_app import Translator

    app = qt.QCoreApplication.instance() or qt.QCoreApplication([])
    engine = pytest.importorskip("PySide6.QtQml").QQmlApplicationEngine()
    translator = Translator(engine, app)
    try:
        for locale, text in [("Tiếng Việt", "Trang chủ"), ("English", "home"), ("Tiếng Việt", "Trang chủ")]:
            translator.set_language(locale)
            assert app.translate("ItemsOriginal", "home") == text
            assert translator.label("捌层", "8") == ("8" if locale == "English" else "Tầng 8")
    finally:
        if translator.translator is not None:
            app.removeTranslator(translator.translator)
