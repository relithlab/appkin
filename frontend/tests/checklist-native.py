#!/usr/bin/env python3
"""Opt-in real-device acceptance for the personal checklist case; clears its QA data."""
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
    return subprocess.check_output([ADB, "-s", SERIAL, *args], timeout=30, text=not binary)


def nodes():
    global sequence
    adb("shell", "uiautomator", "dump", "/sdcard/recast-checklist.xml")
    xml = adb("exec-out", "cat", "/sdcard/recast-checklist.xml")
    sequence += 1
    (OUT / f"hierarchy-{sequence}.xml").write_text(xml)
    return list(ET.fromstring(xml).iter("node"))


def tap_node(node):
    if node is None:
        raise AssertionError("Required UI control is absent")
    x1, y1, x2, y2 = map(int, re.findall(r"\d+", node.get("bounds")))
    adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2))
    time.sleep(.4)


def click(label, description=False):
    key = "content-desc" if description else "text"
    tap_node(next((n for n in nodes() if n.get(key) == label), None))


def present(label, expected=True, snapshot=None):
    found = any(n.get("text") == label for n in (nodes() if snapshot is None else snapshot))
    assert found == expected, f"Expected {label!r} presence={expected}"


def restart():
    adb("shell", "am", "force-stop", PACKAGE)
    adb("shell", "am", "start", "-n", PACKAGE + "/generated.MainActivity")
    time.sleep(1)


def screenshot(name):
    (OUT / (name + ".png")).write_bytes(adb("exec-out", "screencap", "-p", binary=True))


def passed(case):
    checks.append({"case": case, "passed": True})
    print(case + ": passed", flush=True)


def add(text):
    click("Add task")
    tap_node(next((n for n in nodes() if n.get("class") == "android.widget.EditText"), None))
    adb("shell", "input", "text", text.replace(" ", "%s"))
    adb("shell", "input", "keyevent", "KEYCODE_BACK")
    click("Save")
    present(text)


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
    present("No tasks yet")
    screenshot("home-ready")
    passed("Hash-verified APK launches with empty local checklist")
    add("E2E write report")
    passed("First task preserves exact typed text")
    add("E2E read chapter")
    passed("Successive task preserves exact typed text without cursor corruption")
    click("Mark E2E write report completed", True)
    click("Unfinished")
    present("E2E write report", False)
    present("E2E read chapter")
    screenshot("tasks-filtered")
    passed("Completion removes task from Unfinished while retaining other task")
    restart()
    snapshot = nodes()
    present("E2E write report", snapshot=snapshot)
    present("E2E read chapter", snapshot=snapshot)
    assert any(n.get("content-desc") == "Mark E2E write report unfinished" for n in snapshot)
    screenshot("tasks-persisted")
    passed("Force-stop preserves exact tasks and completion and resets filter to All")
    click("Delete E2E read chapter", True)
    snapshot = nodes()
    present("E2E read chapter", False, snapshot)
    tap_node(next((n for n in snapshot if n.get("text") == "Undo"), None))
    present("E2E read chapter")
    screenshot("tasks-undo")
    passed("Delete removes task and Undo restores the exact task")
    click("Add task")
    adb("shell", "input", "keyevent", "KEYCODE_BACK")
    click("Save")
    present("What needs to be done?")
    passed("Blank task is rejected without leaving the editor")
    for _ in range(3):
        if any(n.get("content-desc") == "Mark E2E write report unfinished" for n in nodes()):
            break
        adb("shell", "input", "keyevent", "KEYCODE_BACK")
        time.sleep(.3)
    click("Mark E2E write report unfinished", True)
    click("Delete E2E read chapter", True)
    restart()
    snapshot = nodes()
    present("E2E read chapter", False, snapshot)
    assert any(n.get("content-desc") == "Mark E2E write report completed" for n in snapshot)
    passed("Unchecked state and confirmed deletion survive reopening")
    report = {"passed": True, "apkSha256": digest, "packageId": PACKAGE,
              "device": {"serial": SERIAL, "api": adb("shell", "getprop", "ro.build.version.sdk").strip(),
                         "abi": adb("shell", "getprop", "ro.product.cpu.abi").strip(), "display": adb("shell", "wm", "size").strip()},
              "cases": checks, "scope": "Real native checklist workflows and exact text persistence on this APK and emulator."}
    (OUT / "runtime-report.json").write_text(json.dumps(report, indent=2))
except Exception as error:
    screenshot("failed")
    (OUT / "runtime-report.json").write_text(json.dumps({"passed": False, "apkSha256": digest, "packageId": PACKAGE, "cases": checks, "error": str(error)}, indent=2))
    raise
finally:
    adb("shell", "wm", "size", previous_size[1] if previous_size else "reset")
    adb("shell", "wm", "density", previous_density[1] if previous_density else "reset")
