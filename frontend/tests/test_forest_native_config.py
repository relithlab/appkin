import hashlib
import json
from pathlib import Path
import runpy
import tempfile
import types
import unittest

MODULE = runpy.run_path(str(Path(__file__).with_name('forest-native.py')))


class AcceptanceConfigurationTest(unittest.TestCase):
    def test_default_and_pinned_delivery_suite(self):
        with tempfile.TemporaryDirectory() as root:
            base = Path(root)
            device = types.SimpleNamespace(out=base / 'job' / 'round-0', package='com.meld.apps.p123')
            self.assertEqual(MODULE['acceptance_file'](device).name, 'forest-skills-cases.py')
            script = base / 'acceptance.py'
            script.write_text('def run_cases(device): pass\n')
            config = {'packageId': device.package, 'script': script.name, 'sha256': hashlib.sha256(script.read_bytes()).hexdigest()}
            (base / 'acceptance-config.json').write_text(json.dumps(config))
            self.assertEqual(MODULE['acceptance_file'](device), script)
            script.write_text('changed')
            with self.assertRaises(MODULE['HarnessSelectorError']):
                MODULE['acceptance_file'](device)

    def test_rejects_cross_package_and_foreign_paths(self):
        with tempfile.TemporaryDirectory() as root:
            base = Path(root)
            device = types.SimpleNamespace(out=base / 'job' / 'round-0', package='com.meld.apps.p123')
            file = base / 'acceptance-config.json'
            for config in [{'packageId': 'another', 'script': 'acceptance.py'}, {'packageId': device.package, 'script': '../foreign.py'}]:
                file.write_text(json.dumps(config))
                with self.assertRaises(MODULE['HarnessSelectorError']):
                    MODULE['acceptance_file'](device)


if __name__ == '__main__':
    unittest.main()
