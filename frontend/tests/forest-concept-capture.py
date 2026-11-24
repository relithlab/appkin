#!/usr/bin/env python3
"""Capture the actual selected-task state for the approved Focus Grove concept."""
import json
from pathlib import Path
import runpy
import sys
import time
Device = runpy.run_path(str(Path(__file__).with_name('forest-native.py')))['CandidateDevice']
d = Device(sys.argv[1], sys.argv[2])
d.install(clear=True)
end = time.monotonic()+30
while 'Ready to focus?' not in d.texts() and time.monotonic() < end:
    time.sleep(.5)
assert 'Ready to focus?' in d.texts(), 'Load the actual app, not a static screen'
d.tap('Add task')
d.edit('Biology revision', label='Task name')
d.tap('Save')
d.restart()
assert 'Biology revision' in d.texts(), 'The selected task must be durably restored'
assert '25:00' in d.texts(), 'Use the pictured default duration'
d.screenshot('home')
d.assert_installed()
(d.out/'capture.json').write_text(json.dumps({'apkSha256':d.sha,'packageId':d.package,'sceneId':'focus-session-setup','image':'home.png'},indent=2))
print('Captured live native controls and approved illustration at the reference state',flush=True)
