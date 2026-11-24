#!/usr/bin/env python3
"""Real-device acceptance for a generated Mood Journal APK.

The worker supplies the exact APK/package and an isolated emulator. The script
clears only that generated package, creates two dated records through the UI,
edits one, force-stops the process, and proves the exact values persisted.
"""
import datetime as dt
import hashlib
import json
import os
import pathlib
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

ADB = os.environ["MELD_ANDROID_ADB"]
SERIAL = os.environ["MELD_ANDROID_SERIAL"]
APK, PACKAGE = pathlib.Path(sys.argv[1]).resolve(), sys.argv[2]
OUT = pathlib.Path(os.environ["MELD_NATIVE_QA_OUTPUT"])
if not re.fullmatch(r"emulator-\d+", SERIAL) or not re.fullmatch(r"com\.meld\.apps\.p[a-f0-9]+", PACKAGE):
    raise SystemExit("Use an isolated emulator and generated QA package.")
OUT.mkdir(parents=True, exist_ok=True)
checks = []
sequence = 0


def adb(*args, binary=False):
    return subprocess.check_output([ADB, "-s", SERIAL, *args], timeout=45, text=not binary)


def nodes():
    global sequence
    remote = "/sdcard/recast-mood-journal.xml"
    adb("shell", "uiautomator", "dump", remote)
    xml = adb("exec-out", "cat", remote)
    sequence += 1
    (OUT / f"hierarchy-{sequence}.xml").write_text(xml)
    return list(ET.fromstring(xml).iter("node"))


def bounds(node):
    values = list(map(int, re.findall(r"\d+", node.get("bounds", ""))))
    return values if len(values) == 4 else [0, 0, 0, 0]


def visible(node):
    left, top, right, bottom = bounds(node)
    return right > left and bottom > top and bottom > 36 and top < 960


def tap_node(node):
    if node is None or not visible(node):
        raise AssertionError("Required visible UI control is absent")
    left, top, right, bottom = bounds(node)
    adb("shell", "input", "tap", str((left + right) // 2), str((top + bottom) // 2))
    time.sleep(.45)


def matching(label, description=False, prefix=False):
    key = "content-desc" if description else "text"
    return [n for n in nodes() if visible(n) and
            ((n.get(key, "").startswith(label)) if prefix else n.get(key) == label)]


def seek(label, description=False, prefix=False):
    for upward in (True, False):
        seen = set()
        for _ in range(12):
            found = matching(label, description, prefix)
            if found:
                return found[0]
            snapshot = tuple((n.get("text"), n.get("content-desc"), n.get("bounds")) for n in nodes())
            if snapshot in seen:
                break
            seen.add(snapshot)
            adb("shell", "input", "swipe", "240", "820" if upward else "220",
                "240", "220" if upward else "820", "300")
            time.sleep(.35)
    raise AssertionError(f"Control missing: {label!r}")


def click(label, description=False, prefix=False):
    tap_node(seek(label, description, prefix))


def present(label, description=False, prefix=False):
    seek(label, description, prefix)


def screenshot(name):
    (OUT / f"{name}.png").write_bytes(adb("exec-out", "screencap", "-p", binary=True))


def restart():
    adb("shell", "am", "force-stop", PACKAGE)
    adb("shell", "am", "start", "-n", PACKAGE + "/generated.MainActivity")
    time.sleep(1.2)


def passed(case):
    checks.append({"case": case, "passed": True})
    print(case + ": passed", flush=True)


def date_label(value):
    # The generated app and isolated test image use the English Android locale.
    return f"{value:%A}, {value:%B} {value.day}, {value:%Y}"


def select_date(value):
    click(date_label(value), description=True, prefix=True)


def replace_note(text):
    field = next((n for n in nodes() if visible(n) and n.get("class") == "android.widget.EditText"), None)
    tap_node(field)
    adb("shell", "input", "keyevent", "KEYCODE_MOVE_END")
    # The acceptance values are deliberately short. Deleting a fixed bounded
    # prefix is more reliable across Android IMEs than coordinate selection.
    adb("shell", "input", "keyevent", *(["KEYCODE_DEL"] * 80))
    adb("shell", "input", "text", text.replace(" ", "%s"))
    adb("shell", "input", "keyevent", "KEYCODE_BACK")
    time.sleep(.35)


def save_entry(value, mood, note):
    select_date(value)
    click("Add entry")
    click(mood)
    replace_note(note)
    click("Save")
    present(note)


digest = hashlib.sha256(APK.read_bytes()).hexdigest()
size = adb("shell", "wm", "size")
density = adb("shell", "wm", "density")
previous_size = re.search(r"Override size:\s*(\d+x\d+)", size)
previous_density = re.search(r"Override density:\s*(\d+)", density)
try:
    adb("install", "-r", str(APK))
    installed = adb("shell", "pm", "path", PACKAGE).strip().removeprefix("package:")
    assert adb("shell", "sha256sum", installed).split()[0] == digest
    adb("shell", "pm", "clear", PACKAGE)
    adb("shell", "wm", "size", "480x960")
    adb("shell", "wm", "density", "240")
    restart()
    today = dt.date.fromisoformat(adb("shell", "date", "+%Y-%m-%d").strip())
    yesterday = today - dt.timedelta(days=1)
    present("Mood Journal")
    present("No entry for this day")
    screenshot("home-ready")
    passed("Hash-verified APK launches with an empty local journal")

    first = "E2E calm morning"
    second = "E2E focused evening"
    edited = "E2E calm morning edited"
    save_entry(today, "Good", first)
    present("Good")
    passed("First dated mood entry preserves its exact note")

    save_entry(yesterday, "Okay", second)
    present("Okay")
    passed("A successive dated entry preserves independent mood and text")
    screenshot("two-entries.png".removesuffix(".png"))

    select_date(today)
    present(first)
    click("Edit entry")
    replace_note(edited)
    click("Save")
    present(edited)
    passed("Editing replaces the selected record without changing its date")
    screenshot("entry-edited")

    restart()
    select_date(today)
    present(edited)
    present("Good")
    select_date(yesterday)
    present(second)
    present("Okay")
    passed("Force-stop and relaunch preserve both exact records")

    present("Entries in", description=True, prefix=True)
    metric_nodes = [n.get("content-desc", "") for n in nodes()]
    assert any(v.startswith("Entries in ") and v.endswith(": 2") for v in metric_nodes)
    assert any(v.startswith("Days recorded ") and v.endswith(": 2") for v in metric_nodes)
    passed("Monthly and weekly summaries reflect both persisted dates")

    present("Private • Stored on this device")
    screenshot("journal-persisted")
    passed("The local-only privacy footer remains reachable with real records")

    report = {
        "passed": True, "apkSha256": digest, "packageId": PACKAGE,
        "device": {"serial": SERIAL,
                   "api": adb("shell", "getprop", "ro.build.version.sdk").strip(),
                   "abi": adb("shell", "getprop", "ro.product.cpu.abi").strip(),
                   "display": adb("shell", "wm", "size").strip()},
        "cases": checks,
        "scope": "Real native mood-journal create, successive dates, exact text edit, summary, privacy, and force-stop persistence on this APK and emulator."
    }
    (OUT / "runtime-report.json").write_text(json.dumps(report, indent=2))
except Exception as error:
    try:
        screenshot("failed")
    except Exception:
        pass
    (OUT / "runtime-report.json").write_text(json.dumps({
        "passed": False, "apkSha256": digest, "packageId": PACKAGE,
        "cases": checks, "error": str(error)
    }, indent=2))
    raise
finally:
    adb("shell", "wm", "size", previous_size[1] if previous_size else "reset")
    adb("shell", "wm", "density", previous_density[1] if previous_density else "reset")
